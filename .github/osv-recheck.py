#!/usr/bin/env python3
"""Would an update of yarn.lock within our ranges let an OSV ignore go?

The OSV scan reads yarn.lock as it is, so it cannot tell when an ignore is
no longer needed: the fix may already be allowed by the ranges we declare,
for us or for the packages in between. This check finds that out:

1. Copy package.json, yarn.lock and .yarnrc.yml to a scratch directory and
   scan it with OSV-Scanner, without the ignore file.
2. Update every npm package there to the newest version its ranges allow
   (`yarn up -R`, lockfile only, no install scripts) and scan again.
3. Report each ignore whose advisory is gone after the update (the ignore
   can go), and each advisory that is gone although it is not ignored.
   For an ignore that is still there, try narrower updates: the affected
   packages, then also the packages that depend on them, one ring further
   each time (read from yarn.lock), until the advisory is gone. Updating
   everything can bring an advisory back through another path, as jest 30.5
   brings glob 13 back while node-gyp 13 drops it.
4. For each resolution written as "name@npm:range" (it overrides one range
   only, like ws for engine.io-client), remove it in another scratch copy,
   update and scan. If no advisory comes back for that package, the
   resolution can go.

The repository itself is never changed. Exit status: 0 nothing to do,
1 something to do, 2 the check itself failed.

It tries every npm package at its newest allowed version, and for each
remaining ignore the rings of dependents around the affected versions.
Other combinations are not tried. Only resolutions written as
"name@npm:range" are checked; other resolutions (a security pin such as
"request-oauth/uuid") are left alone. Write a compatibility pin in another
form, or this check reports it every week.

Run it from the repository root, with Node, corepack and Docker:
  python3 .github/osv-recheck.py
Keep this file the same in edumeet-client, edumeet-room-server,
edumeet-media-node, edumeet-management-server and edumeet-common.
"""

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import tomllib
from pathlib import Path

# Same version as .github/workflows/osv-scanner.yml.
IMAGE = 'ghcr.io/google/osv-scanner-action:v2.3.8'
FILES = ['package.json', 'yarn.lock', '.yarnrc.yml']
SINGLE_RANGE = re.compile(r'^((?:@[^/@]+/)?[^@]+)@npm:(.+)$')
ENV = dict(
    os.environ,
    CI='true',
    YARN_ENABLE_IMMUTABLE_INSTALLS='false',
    YARN_ENABLE_SCRIPTS='0',
    YARN_ENABLE_TELEMETRY='0',
    COREPACK_ENABLE_DOWNLOAD_PROMPT='0',
)


class CheckFailed(Exception):
    pass


def run(cmd, cwd, ok=(0,)):
    p = subprocess.run(cmd, cwd=cwd, env=ENV, capture_output=True, text=True)
    if p.returncode not in ok:
        raise CheckFailed(
            f'{" ".join(cmd)} exited with {p.returncode}\n'
            f'{p.stdout[-3000:]}\n{p.stderr[-3000:]}')
    return p


def scratch(root, tmp, name, drop_resolution=None):
    d = Path(tmp) / name
    d.mkdir()
    for f in FILES:
        if (root / f).exists():
            shutil.copy2(root / f, d / f)
    if (root / '.yarn').is_dir():
        shutil.copytree(root / '.yarn', d / '.yarn', ignore=shutil.ignore_patterns(
            'cache', 'unplugged', 'install-state.gz', 'build-state.yml'))
    if drop_resolution:
        pkg = json.loads((d / 'package.json').read_text())
        del pkg['resolutions'][drop_resolution]
        if not pkg['resolutions']:
            del pkg['resolutions']
        (d / 'package.json').write_text(json.dumps(pkg, indent='\t', ensure_ascii=False) + '\n')
    (d / 'no-ignores.toml').write_text('')
    return d


def npm_names(lockfile):
    """Names of the packages that yarn.lock resolves from the npm registry."""
    names = set()
    for line in lockfile.read_text().splitlines():
        if line.startswith((' ', '#', '__metadata')) or not line.endswith(':'):
            continue
        for desc in line[:-1].strip('"').split(', '):
            m = re.match(r'^((?:@[^/@]+/)?[^@]+)@npm:', desc)
            if m:
                names.add(m.group(1))
    return sorted(names)


def lock_graph(lockfile):
    """Packages in yarn.lock: ({resolution: (name, version)}, {resolution: parents})."""
    desc_to_res, deps, nodes = {}, {}, {}
    for block in lockfile.read_text().split('\n\n'):
        lines = block.strip('\n').split('\n')
        if not lines[0].endswith(':') or lines[0].startswith((' ', '#', '__metadata')):
            continue
        res, version, section, wanted = None, None, None, []
        for line in lines[1:]:
            if line.startswith('    '):
                if section == 'dependencies':
                    k, v = line.strip().split(': ', 1)
                    wanted.append(f'{k.strip(chr(34))}@{v.strip(chr(34))}')
            elif line.startswith('  '):
                section, _, value = line.strip().partition(':')
                value = value.strip().strip('"')
                if section == 'version':
                    version = value
                elif section == 'resolution':
                    res = value
        if not res:
            continue
        for desc in lines[0][:-1].strip('"').split(', '):
            desc_to_res[desc] = res
        m = re.match(r'^((?:@[^/@]+/)?[^@]+)@', res)
        nodes[res] = (m.group(1) if m else res, version)
        deps[res] = wanted
    parents = {}
    for res, wanted in deps.items():
        for desc in wanted:
            child = desc_to_res.get(desc)
            if child:
                parents.setdefault(child, set()).add(res)
    return nodes, parents


def rings(lockfile, affected, depth=8):
    """npm package names to update, one ring of dependents further each time:
    the affected packages, then also their dependents, and so on."""
    nodes, parents = lock_graph(lockfile)
    seen = {r for r, (n, v) in nodes.items() if f'{n} {v}' in affected}
    ring, last = set(seen), None
    for _ in range(depth):
        names = sorted({nodes[r][0] for r in seen if '@npm:' in r})
        if names and names != last:
            yield names
        last = names
        ring = {p for r in ring for p in parents.get(r, ())} - seen
        if not ring:
            return
        seen |= ring


def versions(lockfile, names):
    nodes, _ = lock_graph(lockfile)
    found = {}
    for n, v in nodes.values():
        if n in names:
            found.setdefault(n, set()).add(v)
    return found


def update(d, names=None):
    # Only npm packages: re-resolving a git dependency (edumeet-common) is not
    # needed here, and newer Yarn refuses it unless the repository is approved.
    run(['yarn', 'up', '-R', *(names or npm_names(d / 'yarn.lock')), '--mode=update-lockfile'], d)


def scan(d):
    """{advisory ids: {"name version", ...}} for d/yarn.lock, nothing ignored."""
    out = d / 'osv.json'
    out.unlink(missing_ok=True)
    run(['docker', 'run', '--rm', '-v', f'{d}:/w', '-w', '/w', IMAGE,
         '--config=/w/no-ignores.toml', '--format=json', '--output=/w/osv.json',
         './yarn.lock'], d, ok=(0, 1))
    try:
        data = json.loads(out.read_text())
    except (OSError, ValueError) as e:
        raise CheckFailed(f'no scan result in {out}: {e}')
    found, names = {}, {}
    for result in data.get('results') or []:
        for p in result.get('packages') or []:
            pkg = f"{p['package']['name']} {p['package']['version']}"
            for g in p.get('groups') or []:
                key = tuple(sorted(g['ids']))
                found.setdefault(key, set()).add(pkg)
                names.setdefault(key, set()).update(g['ids'], g.get('aliases') or [])
    return found, names


def ignored_ids(root):
    path = root / 'osv-scanner.toml'
    if not path.exists():
        return []
    return [v['id'] for v in tomllib.loads(path.read_text()).get('IgnoredVulns', [])]


def label(key):
    return ', '.join(key)


def check(root):
    notes, info = [], []
    ignores = ignored_ids(root)
    resolutions = json.loads((root / 'package.json').read_text()).get('resolutions') or {}

    with tempfile.TemporaryDirectory(prefix='osv-recheck-') as tmp:
        d = scratch(root, tmp, 'updated')
        before, names = scan(d)
        update(d)
        after, after_names = scan(d)
        names = {**after_names, **names}

        narrow = {}
        for ig in ignores:
            keys = [k for k, n in names.items() if ig in n]
            if not any(k in before for k in keys):
                notes.append(f'- **{ig}** is ignored but does not affect `yarn.lock` any more. Remove the ignore.')
                continue
            was = frozenset().union(*(before[k] for k in keys if k in before))
            if not any(k in after for k in keys):
                notes.append(f'- **{ig}** is ignored, but an update within our ranges removes it '
                             f'(now {", ".join(sorted(was))}). Run `yarn up -R` on the package, or on the one '
                             f'that pulls it in (`yarn why`), and remove the ignore.')
                continue
            if was not in narrow:
                lock = root / 'yarn.lock'
                narrow[was] = (after, [])
                for i, path in enumerate(rings(lock, was)):
                    n = scratch(root, tmp, f'narrow-{len(narrow)}-{i}')
                    update(n, path)
                    found, _ = scan(n)
                    if not any(k in found for k in keys):
                        old, new = versions(lock, path), versions(n / 'yarn.lock', path)
                        moved = [f'{p} {"/".join(sorted(old[p]))} → {"/".join(sorted(new.get(p, {"gone"})))}'
                                 for p in path if old.get(p) != new.get(p)]
                        narrow[was] = (found, moved)
                        break
            found, moved = narrow[was]
            if moved and not any(k in found for k in keys):
                notes.append(f'- **{ig}** is ignored, but updating only what leads to '
                             f'{", ".join(sorted(was))} removes it: {", ".join(moved)}. '
                             f'Run `yarn up -R` on those and remove the ignore.')

        for key, was in sorted(before.items()):
            now = after.get(key, set())
            if any(ig in names[key] for ig in ignores):
                pass
            elif not now:
                notes.append(f'- **{label(key)}** is not ignored, and an update within our ranges '
                             f'removes it (now {", ".join(sorted(was))}). Run `yarn up -R` on the '
                             f'package, or on the one that pulls it in (`yarn why`).')
            if now and len(now) < len(was):
                # Two affected versions merging into one also counts here, so
                # this alone does not fail the check.
                info.append(f'- **{label(key)}** affects fewer versions after an update: '
                            f'{", ".join(sorted(was))} → {", ".join(sorted(now))}.')

        for i, spec in enumerate(sorted(resolutions)):
            m = SINGLE_RANGE.match(spec)
            if not m:
                continue
            name = m.group(1)
            r = scratch(root, tmp, f'without-resolution-{i}', drop_resolution=spec)
            update(r)
            without, _ = scan(r)
            back = sorted(label(k) for k, pkgs in without.items()
                          if any(p.rsplit(' ', 1)[0] == name for p in pkgs - after.get(k, set())))
            if not back:
                notes.append(f'- The resolution **`"{spec}"`** is not needed any more: without it, '
                             f'an update brings no advisory back for {name}. Remove it from '
                             f'package.json and run `yarn install`.')
    return notes, info


def report(text):
    print(text)
    summary = os.environ.get('GITHUB_STEP_SUMMARY')
    if summary:
        with open(summary, 'a') as f:
            f.write(text + '\n')


def main():
    root = Path.cwd()
    try:
        notes, info = check(root)
    except CheckFailed as e:
        report(f'## OSV recheck could not run\n\n```\n{e}\n```')
        return 2
    except Exception as e:  # a missing tool, an unexpected file: not a reminder
        report(f'## OSV recheck could not run\n\n```\n{type(e).__name__}: {e}\n```')
        return 2
    extra = ('\n\nFor information, not failing the check:\n\n' + '\n'.join(info)) if info else ''
    if not notes:
        report('## OSV recheck\n\nNothing to do: no ignore, no advisory and no single-range '
               'resolution can go after an update within our ranges.' + extra)
        return 0
    report('## OSV recheck: something to do\n\n' + '\n'.join(notes) + extra)
    return 1


if __name__ == '__main__':
    sys.exit(main())
