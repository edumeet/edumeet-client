# Native app interface

A native app can show the eduMEET page in a web view, for example an Android app built on the
system WebView. Such an app can keep the meeting running in the background, register it as a call
with the phone, and show a popup window. This document is for whoever writes such an app. It lists
the messages between the page and the app.

In a normal browser this interface does nothing. The page changes its behaviour only when the app
gives the `window.edumeetNative` object.

## The object

The app injects `window.edumeetNative` into the page. On Android, use AndroidX
`WebViewCompat.addWebMessageListener`. The object has two functions:

- `postMessage(text)`: the page sends a message to the app.
- `addEventListener('message', listener)`: the page receives messages from the app in `event.data`.

Each message is a JSON string with a `type` field. The page ignores messages it does not know and
fields with the wrong type.

The app must give the object only to the origins that it trusts, and only to the main frame. The
page listens only on this object, not on `window.postMessage`. Thus other frames, other origins
and other participants cannot send messages to the page in the name of the app.

## Page to app

| Type | Fields | Meaning |
| --- | --- | --- |
| `hello` | none | The page is ready. The app answers with `appInfo` and `audioRoutes`. |
| `callState` | `state`: `idle`, `lobby` or `joined`; `mic`, `cam`: booleans | Sent at each change. Use it to keep the meeting alive in the background, also for participants without microphone and camera, and to show the state of the microphone and camera in the notification and the popup. |
| `theme` | `background`: `#rrggbb` | The colour of the page background, for the system bars. |
| `openAudioRoutes` | none | The user wants to change the audio output. Show the audio routes. |
| `share` | `url`, `title` | The user wants to invite someone. Open the system share sheet. The URL is the room address. When the user joined with a meeting token, the URL contains this token, because a meetings-only room needs it. The URL contains nothing else from the address of the page. |
| `minimize` | none | The user wants to continue in the popup window. |

## App to page

| Type | Fields | What the page does |
| --- | --- | --- |
| `appInfo` | `platform`, `version`, `features` | Starts the app mode, see below. |
| `audioRoutes` | `current`, `available`: route objects with a numeric `type` | With more than one route, the arrow of the microphone button sends `openAudioRoutes`. The page does not show the route types. |
| `action` | `action`: `toggleMic`, `toggleCam` or `leave` | The same as the buttons of the page. For `leave`, the page leaves the room. |
| `pip` | `active`: boolean | While `true`, the page shows only the popup view: the video of the active speaker other than the user, or the name of the speaker when the camera of the speaker is off. |
| `hold` | `held`: boolean | A phone call holds the meeting. On `true` the page closes the microphone, also a muted one, because the phone call needs it. While `true` the page does not play the meeting audio and does not open the microphone from `toggleMic` or the keyboard. After the call the microphone stays off; if it was on before the call, a note says so and has a button to turn it on. A user who is in the lobby when the call starts joins with the microphone off. |
| `systemMute` | `muted`: boolean | A headset, car or watch muted or unmuted the call. `true` mutes the microphone. `false` unmutes it only if a `systemMute` muted it, and never during a hold. |

## App mode

After `appInfo`, the page changes:

- With the feature `audioRoutes`, the app routes the audio: the microphone and speaker choosers are
  hidden, and the arrow of the microphone button opens the audio routes of the app (only with more
  than one route). Without it, the page keeps its own choosers.
- The More menu of the bottom bar shows Invite (`share`) and Minimize (`minimize`).
- The page sends `callState` at each change.

## Screen sharing

On phones and tablets the bottom bar shows the screen share button only when
`navigator.mediaDevices.getDisplayMedia` exists. Mobile browsers have none; an app that provides one
(for example with the system's screen capture) gets the normal button, which also stops the sharing.
The page checks this once, when it enters the room, so the app must add `getDisplayMedia` before the
page starts (a document start script). The track it returns must fire `ended` when the sharing stops
outside the page. Local recording stays on computers only, even with `getDisplayMedia`.
