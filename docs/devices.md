# Phones, tablets and computers

The client reads the device type from the browser's user agent (bowser, stored in
`state.me.browser.platform`). Two selectors in `src/store/selectors.tsx` answer the two questions that
the code asks:

| Selector | True for | Use it for |
|---|---|---|
| `isPhoneSelector` | Phones (`mobile`) | The layout for a narrow screen |
| `isComputerSelector` | Everything that is not a phone or a tablet: `desktop`, platforms that bowser does not know (ChromeOS), TVs and bots | Features that only computers have |

Tablets are between the two: they get the computer layout (`!isPhone`), but not the features that
only computers have (`!isComputer`).

| Device | Platform | `isPhone` | `isComputer` |
|---|---|---|---|
| Android phone (browser or app) | `mobile` | yes | no |
| iPhone | `mobile` | yes | no |
| Android tablet in the app | `tablet` | no | no |
| Android tablet in Chrome | `tablet`; large tablets ask for the desktop site by default and send `desktop` | no | no; yes with the desktop site |
| iPad, Safari | `desktop` (Safari sends a Mac user agent) | no | yes |
| iPad, Firefox | `tablet` | no | no |
| Chromebook | unknown | no | yes |
| Windows, Mac, Linux | `desktop` | no | yes |

The selectors use only the user agent, so Safari on an iPad counts as a computer.
`src/components/devicechooser/AudioInputChooser.tsx` tells it apart from a Mac with
`navigator.maxTouchPoints > 1`; the selectors do not use that check.

## Layout: `isPhoneSelector`

| What | On phones | Elsewhere |
|---|---|---|
| Participants and chat | Popups from the bottom bar | Side panels |
| Raise hand | In the participant list (when raise hand is on) | In the bottom bar (when raise hand or reactions are on) |
| Help | In the More menu | A button at the bottom left |
| "You are muted" warning when you speak while muted | Not shown | Shown |
| Statistics overlays | Not shown | Shown when turned on |
| Label of the countdown timer field | `timer (HH:mm)` | `timer (HH:mm:ss)` |
| Drawing | View only, not in the More menu | Can draw |
| Dragging participants (moves them into breakout rooms) | Off | On; tablets keep it, because it is the only way to move participants |

## Features that only computers have: `isComputerSelector`

| What | Why only on computers |
|---|---|
| Local recording | It records a browser tab |
| New window button of a video | Phones and tablets open a tab, not a window |
| Switch camera (with more than one camera) | The other way round: shown only where `isComputer` is false, because phones and tablets have a front and a back camera |

## Browser features: capability flags, not the device type

| Flag | Meaning | Where |
|---|---|---|
| `state.me.canShareScreen` | `navigator.mediaDevices.getDisplayMedia` exists | Computers always show the screen share button (disabled when the browser cannot share). Phones and tablets show it only when the browser can share, for example in an app that provides `getDisplayMedia` ([native app](native-app.md)). |
| `state.me.canRecord` | `MediaRecorder` and `getDisplayMedia` exist | Local recording also needs `isComputer`, `localRecordingEnabled` for the room and the recording permission |

Both flags are set when the client enters a room.

## Screen width

The settings dialog, the background picker and the top bar change with the width of the window, on any
device, through MUI breakpoints (`useMediaQuery` with `theme.breakpoints`).

## Which one to use

- The check is about space on the screen: `isPhoneSelector`, or a breakpoint when a narrow window
  on a computer must change too.
- The feature needs a computer (tabs, separate windows): `isComputerSelector`.
- The feature needs a browser function: a capability flag, so that a browser or an app that has the
  function gets it on any device.
