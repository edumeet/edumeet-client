import { readFileSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';
import { createIntl } from 'react-intl';
import { localeList } from './intlManager';

// Messages with an ICU plural or a placeholder, written by hand in every
// language: a syntax slip would only show in that language at run time.
const load = (file: string): Record<string, string | null> =>
	JSON.parse(readFileSync(join(__dirname, '..', 'translations', `${file}.json`), 'utf8'));

describe.each(localeList.map((entry) => [ entry.file, entry.locale[0] ]))('translations %s', (file, locale) => {
	const messages = load(file);
	const intl = createIntl({
		locale,
		messages: Object.fromEntries(Object.entries(messages).filter(([ , v ]) => v !== null)) as Record<string, string>,
		onError: (error) => { throw error; },
	});

	it.each([ 1, 2, 5, 22 ])('counts %i participants without video', (count) => {
		if (!messages['room.participantsWithoutVideo']) return;

		expect(intl.formatMessage({ id: 'room.participantsWithoutVideo' }, { count })).toContain(intl.formatNumber(count));
	});

	it('names the speaker', () => {
		if (!messages['room.isSpeaking']) return;

		expect(intl.formatMessage({ id: 'room.isSpeaking' }, { displayName: 'Ada' })).toContain('Ada');
	});
});

describe('plural forms', () => {
	const format = (file: string, locale: string, count: number) =>
		createIntl({ locale, messages: { m: load(file)['room.participantsWithoutVideo'] as string } })
			.formatMessage({ id: 'm' }, { count });

	it.each([
		[ 'en', 'en', 1, '1 participant without video' ],
		[ 'en', 'en', 3, '3 participants without video' ],
		[ 'pl', 'pl', 3, '3 uczestnicy bez wideo' ],
		[ 'pl', 'pl', 5, '5 uczestników bez wideo' ],
		[ 'cs', 'cs', 3, '3 účastníci bez videa' ],
		[ 'cs', 'cs', 5, '5 účastníků bez videa' ],
		[ 'ru', 'ru', 21, '21 участник без видео' ],
		[ 'ru', 'ru', 3, '3 участника без видео' ],
		[ 'ru', 'ru', 5, '5 участников без видео' ],
	])('%s (%s) %i', (file, locale, count, text) => {
		expect(format(file, locale, count)).toBe(text);
	});
});
