# OLED Lyric Player

A browser music player inspired by the pixel display on an Arduino project. A moonlit river animates on an HTML canvas, while a spectrum display responds to local audio. A pixel heart follows timed captions in Tamil or Tanglish.

## Try it

Open index.html in a modern browser, pick **+ Audio**, and choose an audio file from your device. Press Play. Files stay in your browser. No accounts, packages or build tools are required.

- Drag the timeline or jump ten seconds with the buttons. Use left and right arrows outside sliders and menus.
- Try Slowed + reverb (0.80× and 42% reverb), Sped up (1.25×), or Original to reset. Speed also changes pitch on supporting browsers.
- Choose **+ Lyrics** and select sample.json to see the animated labels over the first six seconds. Use the Tanglish button to switch scripts. Select Visuals only to hide text.
- When changing tracks, choose matching captions or switch to Visuals only.

## Timed text

Each JSON row contains an array of word start times in seconds, a Latin-script string and a Tamil string. Both strings need one space-separated word per timestamp. Use strictly increasing times. A row with two empty strings clears the display. The sample contains interface labels for testing. The player does not transcribe audio.

## Implementation

The HTML audio element supplies the playback clock. JavaScript looks up the most recent cue on each animation frame so the words follow seeking and speed changes. During dragging, the slider previews a position and commits it on release. The Web Audio API routes the recording through a dry path and eight damped delay loops for adjustable reverb.

## Publish

Place index.html, style.css, player.js, README.md and sample.json in the repository root. In GitHub Pages settings deploy the root of the main branch. Keep personal tracks and lyric files outside the repository.

## Quick check

With a track longer than 30 seconds, jump forward twice while paused and then back once. The clock should show 0:10. Drag to the start, load sample.json and press Play. Change speed and check that the captions clear at 0:06 on the track clock.
