---
title: Handling Interruptions with the OpenAI Realtime API
excerpt: When someone talks over your voice assistant, stopping the model isn't enough. How to stop playback, drop late audio, and avoid false cancel errors.
tags: OpenAI, Voice AI, WebSockets
---
Momo is a voice companion I'm building on OpenAI's Realtime API. The API takes in speech and streams speech back over one connection, which makes a first demo quick to build.

![Momo, a voice companion](/images/projects/momo.webp)

Then someone talks over it. If the assistant keeps going for even a few seconds, it stops feeling like a conversation. Here's what it took to make interruptions work when a server sits between the browser and OpenAI.

## Why the assistant keeps talking

The model can produce audio faster than it plays. By the time the user interrupts, several seconds of speech may already be waiting in the browser.

So cancelling the response on the server doesn't silence anything. There are three things to stop:

1. The model, which is still generating
2. Audio that is on its way to the browser
3. Audio the browser has already scheduled

## Let the server detect speech

With server-side voice detection turned on, OpenAI tells you when the user starts talking and can stop its own response:

```ts
turn_detection: {
  type: "server_vad",
  threshold: 0.8,
  prefix_padding_ms: 300,
  silence_duration_ms: 800,
  create_response: true,
  interrupt_response: true,
}
```

Two of these are worth tuning. A higher `threshold` ignores more background noise but can miss quiet speakers. A longer `silence_duration_ms` lets people pause to think, but adds that much delay to every reply.

## Stop the audio that's already scheduled

Gapless playback in the browser means scheduling each chunk to start when the last one ends. To interrupt it, keep a reference to every scheduled chunk:

```ts
const active = new Set<AudioBufferSourceNode>();
let nextTime = 0;

function enqueue(ctx: AudioContext, buffer: AudioBuffer) {
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(ctx.destination);
  src.onended = () => active.delete(src);
  active.add(src);

  if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.04;
  src.start(nextTime);
  nextTime += buffer.duration;
}

function stopPlayback() {
  for (const src of active) src.stop();
  active.clear();
  nextTime = 0;
}
```

Resetting `nextTime` is easy to forget. Without it, the next reply waits until the interrupted one would have finished.

## Drop audio that arrives late

Chunks from the old reply can still arrive after you stop playback. If you play them, the user hears a stray syllable from an answer they cut off.

Momo marks the turn as cancelled and ignores its audio until that response is finished:

```ts
if (event.type === "input_audio_buffer.speech_started") {
  if (responseActive || responsePending) cancelled = true;
  notifyBrowser("speech_started"); // the browser calls stopPlayback()
}

if (event.type === "response.output_audio.delta") {
  if (cancelled) return;
  forwardToBrowser(event.delta);
}
```

The flag resets when the next turn begins.

## Track "waiting" and "speaking" separately

With push-to-talk, you send `response.cancel` yourself. If no response is active yet, the API returns an error saying there's nothing to cancel. That's common when someone interrupts while the assistant is still thinking.

Two flags sort this out:

- `responsePending`: we asked for a reply
- `responseActive`: the reply has started

Send the cancel only when `responseActive` is true. A response can still finish just as you cancel it, so treat that particular error as harmless and don't show it to the user.

## Remember what the user actually heard

One problem is left, and Momo doesn't handle it yet. The model may have generated a full paragraph when the user only heard the first sentence. Unless you correct it, the conversation history says the whole paragraph was spoken.

Over a WebSocket, the API provides `conversation.item.truncate` for this. You send it how many milliseconds were played, and it trims the rest from the history. That means tracking playback position in the browser and reporting it to your server.

## A quick test

Ask for a long story, then interrupt it in three places: before it starts speaking, in the first second, and near the end. Those hit the three different states, and each one can fail by itself.

Getting microphone audio into the right format is a separate job. I covered that in [capturing 24 kHz PCM audio with an AudioWorklet](/blog/audioworklet-24khz-pcm16-microphone).
