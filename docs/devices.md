# Phones, tablets and computers

The client reads the device type from the browser's user agent (bowser), for iPads also from the touch
screen, and stores it in `state.me.browser.platform`. One selector in `src/store/selectors.tsx` turns
it into a yes or no for a feature:

```ts
const phoneLayout = useAppSelector(makeDeviceTypeSelector({ phone: true, tablet: false, computer: false }));
```

It is true on the device types set to `true`. All three must be given, so every check also decides
what tablets do.

| Device type | Platform | Devices |
|---|---|---|
| `phone` | `mobile` | Android phones (browser or app), iPhones |
| `tablet` | `tablet` | Android tablets in the app or in Chrome, iPads (any browser, see below) |
| `computer` | Everything else: `desktop`, platforms that bowser does not know (ChromeOS), TVs, bots | Windows, Mac, Linux, Chromebooks |

Large Android tablets in Chrome ask for the desktop site by default. They then send `desktop` and are
computers.

Browsers on an iPad that send a Mac user agent (Safari by default, other browsers in their desktop
mode) look like a Mac. `isIpadWithMacUserAgent()` in `src/utils/deviceInfo.tsx` tells them apart by the
touch screen (`navigator.maxTouchPoints > 1`; a Mac has none) and reports such an iPad as a `tablet`.
Its operating system stays `macos`.

Apps are not a device type: an app runs on a phone or a tablet and gets the checks of that device
type. Whether the page runs in an app is `state.nativeApp.inApp`; what the app can do comes from the
app itself (see [native app](native-app.md)). Check what the app provides, not which app it is, so
that another app (for example on iOS) works without client changes.

## Layout for a narrow screen

`{ phone: true, tablet: false, computer: false }`: tablets have room for the computer layout.

| What | On phones | On tablets and computers |
|---|---|---|
| Participants and chat | Popups from the bottom bar | Side panels |
| Raise hand | In the participant list (when raise hand is on) | In the bottom bar (when raise hand or reactions are on) |
| Help | In the More menu | A button at the bottom left |
| Gaps between the bottom bar buttons | Smaller when the buttons would not fit the screen (down to 4 px, for 7 buttons on a 320 px wide screen) | 16 px |
| "You are muted" warning when you speak while muted | Not shown | Shown |
| Statistics overlays | Not shown | Shown when turned on |
| Label of the countdown timer field | `timer (HH:mm)` | `timer (HH:mm:ss)` |
| Drawing | View only, not in the More menu | Can draw |
| Dragging participants (moves them into breakout rooms) | Off | On; tablets keep it, because it is the only way to move participants |

## Features that depend on the device

| What | phone | tablet | computer | Why |
|---|---|---|---|---|
| Local recording | no | no | yes | It records a browser tab |
| New window button of a video | no | no | yes | Phones and tablets open a tab, not a window |
| Switch camera (with more than one camera) | yes | yes | no | Phones and tablets have a front and a back camera |
| Back camera mirrored in your own view (with "mirrored self view" on) | no | no | yes | The back camera shows the room, so text in front of it would read backwards. The browser tells which way a camera faces (`facingMode`, as for switch camera); where it does not, the camera's English label does. Computers mirror every camera as before, because their camera names do not reliably say which way a camera faces |
| Microphone stays on when the headset in use is removed | yes | yes | no | Phones and tablets go on with their own microphone, as in a phone call. A muted microphone is not opened, and nothing is opened while the page is in the background. On computers the microphone turns off |
| Video of your own shared screen in your tile | no | no | yes | Phones and tablets share the whole screen (or, on newer Android, one app), so the video would capture itself again and again; they show "You are sharing your screen" instead. The video stays in the tile, hidden, so tools that look for it still find it. Computers keep the video: a whole screen with the meeting on it shows itself there too, but a computer cannot tell which screen is shared, and a second screen (as the SIP gateway shares) does not. Phones and large tablets that ask for the desktop site count as computers and keep the video; their browsers cannot share today |
| Focus on the room name (start page) and your name (join screen) when they open | no | no | yes | On phones and tablets the focus opens the on-screen keyboard, which pushes the camera preview and the top of the dialog out of view. The meeting code field still gets the focus everywhere: it appears only when the code must be typed |
| Screen share button, always | no | no | yes | Disabled when the browser cannot share; elsewhere the button shows only when the browser can share (see below) |

## Browser features: capability flags, not the device type

| Flag | Meaning | Where |
|---|---|---|
| `state.me.canShareScreen` | `navigator.mediaDevices.getDisplayMedia` exists | Computers always show the screen share button (disabled when the browser cannot share). Phones and tablets show it only when the browser can share, for example in an app that provides `getDisplayMedia` ([native app](native-app.md)). |
| `state.me.canRecord` | `MediaRecorder` and `getDisplayMedia` exist | Local recording also needs a computer, `localRecordingEnabled` for the room and the recording permission |

Both flags are set when the client enters a room.

## Screen width

The settings dialog, the background picker and the top bar change with the width of the window, on any
device, through MUI breakpoints (`useMediaQuery` with `theme.breakpoints`).

## A new check

Decide for each of the three device types:

- The check is about space on the screen: phones only, or a breakpoint when a narrow window on a
  computer must change too.
- The feature needs a computer (tabs, separate windows): computers only.
- The feature needs a browser function: a capability flag instead of the device type, so that a
  browser or an app that has the function gets it on any device.
