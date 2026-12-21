# Automating the eduMEET page

Some programs control the eduMEET page in a browser, for example a room connector that joins a
meeting for a hardware room system. This document is for whoever writes such a program. It lists
the attributes that the page gives for this purpose.

The labels and texts of the page change between releases and are translated into many languages.
Do not use them to find a control. Use the attributes in this document. They do not change with the
language, and eduMEET keeps them when a control is redesigned.

## Controls

The page marks each control that a program can use with a `data-edumeet-control` attribute:

| Value | Element | Where |
| --- | --- | --- |
| `room-name` | Text input for the room name | Start page |
| `name` | Text input for the display name | Join dialog |
| `meeting-token` | Text input for the meeting token | Join dialog, when the room requires a meeting token |
| `meeting-closed` | Text saying when the meeting starts, or that it is over | Join dialog, when a valid meeting token is outside its meeting window |
| `join` | Join button | Join dialog |
| `mic` | Microphone button | Join dialog and control bar |
| `webcam` | Camera button | Join dialog and control bar |
| `screenshare` | Screen sharing button | Control bar |
| `raisehand` | Raise hand button | Control bar |
| `reactions` | Button that opens the reactions menu | Control bar, when reactions are enabled in the room |
| `participants` | Button that shows or hides the participant list | Control bar |
| `chat` | Button that shows or hides the chat | Control bar |
| `leave` | Leave button | Top bar |
| `leave-confirm` | Button that confirms the leave | Leave dialog |
| `leave-cancel` | Button that closes the leave dialog and stays in the meeting | Leave dialog |
| `chat-input` | Text input for a chat message | Chat |
| `chat-send` | Button that sends the chat message | Chat |
| `fullscreen` | Button that shows a video of another participant in full screen, or leaves it | On the video |
| `new-window` | Button that opens a video of another participant in its own window | On the video |

A control can be on the page more than once, or not at all. For example, `chat` is not there when
the chat is disabled in the room. `meeting-token` is there only when the room asks for a token.
Always check that the control exists before you use it.

In the upcoming release, a meeting token normally works from one hour before
the meeting until one hour after its end. If the meeting runs over, the hour
starts when the room empties. When a valid token is outside this window, the
join dialog shows `meeting-closed` instead of `meeting-token`. The control has:

- `data-edumeet-reason`: `early` or `over`.
- `data-edumeet-starts-at` and `data-edumeet-ends-at`: meeting times in
  milliseconds since the Unix epoch. When the reason is `over` and the room
  emptied after the scheduled end, `ends-at` reflects the later time. For a
  series, these describe the relevant occurrence.

The join dialog and the control bar use the same values: `mic` is the microphone button before and
after the join.

## State

The buttons `mic`, `webcam`, `screenshare`, `raisehand`, `participants`, `chat`, `fullscreen` and
`new-window` also have `data-edumeet-on`:

| Value | Meaning |
| --- | --- |
| `true` | The microphone or the camera sends, the screen is shared, the hand is raised, the list or the chat is open, or the video is in full screen or in its own window. |
| `false` | It is not. |

These buttons toggle. Read `data-edumeet-on` before you click, and click only when the state must
change.

The `participants` button also has `data-edumeet-count`, the number of participants in the meeting,
including the person on the page.

## Reactions

To send a reaction, click `reactions`, and then click the item of the reaction in the menu. Each item
has `data-edumeet-reaction` with one of these values: `thumbup`, `clap`, `party`, `laugh`. The menu
closes after the click.

## Videos

Each video element of a participant has `data-edumeet-video` with the source of the video:

| Value | Video |
| --- | --- |
| `webcam` | Camera |
| `screen` | Shared screen |
| `extravideo` | Additional video |

The video of the camera preview in the join dialog has no `data-edumeet-video`.

A video of another participant also has `data-edumeet-video-id`, a value of its own for each
video. The `fullscreen` and `new-window` buttons of that video have the same value, so that a
program can tell which button belongs to which video. A video in its own window has it too.
A video of the person on the page has no `data-edumeet-video-id`.

On a phone or a tablet, the person's own shared screen keeps its `screen` video, but the video is
hidden (`visibility: hidden`) under a notice, because it would show itself again and again. The
`screenshare` button's `data-edumeet-on` says whether the person shares.

## State of the page

The page writes its state on the `<html>` element: `data-edumeet-state`, `data-edumeet-connection`
and `data-edumeet-reason`. The project-level
[bot guide](https://github.com/edumeet/edumeet/blob/main/BOTS.md) describes them. Use
`data-edumeet-state` to know when the page is in the meeting (`joined`) and when it has left
(`left`).

## Language

The upcoming release supports changing the page language with a document event:

```js
document.dispatchEvent(new CustomEvent('edumeet:set-locale', { detail: { locale: 'pl' } }));
```

The page ignores unsupported languages. Rapid requests are processed one at a
time, with the last requested language taking precedence. Once loaded, the
language is shown in the `<html>` element's `lang` attribute.

## Sign-in and moderation

The page has a `window.edumeetAutomation` object. A script that drives the page, for example the
browser of a SIP room system, uses it to sign in and to do the moderator actions without the dialogs.

| Function | What it does |
| --- | --- |
| `state()` | Returns `roomState`, the sign-in state (`signIn.available`, `signIn.signedIn`, and `signIn.gateway`, the origin of the SIP gateway from `sipGatewayUrl`, or `null`) and the moderator state: `moderator.canPromote`, `canLock`, `canModerate`, `locked`, and `lobby`, the people in the lobby (`id`, and `name`, which is `null` until the page knows it). `lobby` is empty when the participant may not admit people. `moderator.encrypted` says whether the room is end-to-end encrypted. `moderator.botJobs` lists the server recording, live stream and transcription that the participant can start or stop: `type` (`recorder`, `streamer` or `transcriber`), `provider` (its name), `state` (`null` when it does not run, else `starting`, `joined`, `running` or `interrupted`) and `botPresent` (the bot of the provider is already in the room). It is empty when the participant is not signed in or not a moderator, or when the room has no provider. |
| `signIn(token)` | Signs in with a token of the management server, as the sign-in of the page does. The rights change at once. |
| `signOut()` | Signs out on this page only. It opens no sign-out page. |
| `admit(peerId)` | Admits one person from the lobby. |
| `admitAll()` | Admits everyone in the lobby. |
| `lock()`, `unlock()` | Locks or unlocks the room. As with the button, unlocking admits everyone in the lobby. |
| `closeMeeting()` | Closes the meeting for everyone. |
| `muteAll()`, `stopAllVideo()`, `stopAllScreenshare()` | The moderator actions of the participant list. |
| `startBotJob(type)`, `stopBotJob(type)` | Starts or stops the server recording, live stream or transcription, without the question of the dialog. With more than one provider for a type, the first one is used. |

All functions except `state()` return a promise of `true` when the page sent the action to the room
server, as the button does; `state()` then shows the result. They return `false` when the participant
may not do it or is not in the meeting, and `signIn` also when sign-in is off or the management server
refuses the token. `signIn.available` is `true` only when the page also has a SIP gateway in
`sipGatewayUrl`. Any script that runs in the page can call these functions as well.

## Text inputs

To enter text in `name`, `meeting-token` or `chat-input`, set the value as a user does. Use the
native value setter of the element, and then send an `input` event. The page does not see a value
that is only assigned to the `value` property.
