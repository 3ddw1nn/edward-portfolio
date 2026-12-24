---
title: Capture 24 kHz PCM16 Microphone Audio with an AudioWorklet
excerpt: Voice APIs often want raw 24 kHz PCM16, but browsers record at other rates. A small AudioWorklet that resamples, converts and streams microphone audio.
tags: Web Audio, JavaScript, Voice AI
---
Many voice APIs, including OpenAI's Realtime API, accept raw audio as 24 kHz mono PCM16. Browsers don't give you that. The Web Audio API works in 32-bit floats, usually at 44.1 or 48 kHz.

I needed to bridge that gap for Momo, a voice companion I'm building. It takes one small file and no libraries.

## Why not MediaRecorder?

`MediaRecorder` is simpler, but it produces compressed audio in a container such as WebM or MP4. That's good for saving a recording. For a live conversation, you'd have to decode it again before sending it on.

An `AudioWorklet` gives you the raw samples as they arrive, on a separate audio thread, so a busy page is less likely to cause gaps.

## The worklet

Save this as `public/pcm-capture-worklet.js`:

```js
class PCMCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buf = [];
    this.outRate = 24000;
    this.target = Math.round(sampleRate * 0.08); // about 80 ms
  }

  resample(samples) {
    if (sampleRate === this.outRate) return samples;
    const ratio = this.outRate / sampleRate;
    const out = new Float32Array(Math.round(samples.length * ratio));
    for (let i = 0; i < out.length; i++) {
      const pos = i / ratio;
      const left = Math.floor(pos);
      const right = Math.min(left + 1, samples.length - 1);
      const mix = pos - left;
      out[i] = samples[left] * (1 - mix) + samples[right] * mix;
    }
    return out;
  }

  process(inputs) {
    const channel = inputs[0]?.[0];
    if (!channel) return true;
    for (const sample of channel) this.buf.push(sample);

    if (this.buf.length >= this.target) {
      const floats = this.resample(Float32Array.from(this.buf));
      const pcm = new Int16Array(floats.length);
      for (let i = 0; i < floats.length; i++) {
        const s = Math.max(-1, Math.min(1, floats[i]));
        pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
      }
      this.port.postMessage(pcm.buffer, [pcm.buffer]);
      this.buf = [];
    }
    return true;
  }
}

registerProcessor("pcm-capture", PCMCaptureProcessor);
```

A few details matter here:

- **`sampleRate` is a global inside a worklet.** It holds the real rate, so the code doesn't assume 48 kHz.
- **Samples are clamped before conversion.** Anything beyond ±1 would wrap around and turn into a loud click.
- **The two halves scale differently.** A 16-bit integer runs from -32768 to 32767, so negative and positive values need different multipliers.
- **The buffer is transferred, not copied.** That's what the second argument to `postMessage` does.

## Connect the microphone

Call this from a click, because browsers can keep an `AudioContext` suspended until the user interacts with the page:

```ts
async function startMic(onChunk: (pcm: ArrayBuffer) => void) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
  });
  const ctx = new AudioContext();
  await ctx.audioWorklet.addModule("/pcm-capture-worklet.js");

  const source = ctx.createMediaStreamSource(stream);
  const worklet = new AudioWorkletNode(ctx, "pcm-capture");
  worklet.port.onmessage = (e) => onChunk(e.data);

  source.connect(worklet);
  worklet.connect(ctx.destination); // keeps the worklet running; it outputs silence

  return () => {
    stream.getTracks().forEach((t) => t.stop());
    void ctx.close();
  };
}
```

Echo cancellation is important if your app talks back. Without it, the microphone hears the assistant, and the assistant can end up interrupting itself.

Microphone access also needs a secure page, meaning HTTPS or `localhost`.

## Choosing a chunk size

Web Audio normally hands you 128 samples at a time, which is under 3 ms at 48 kHz. Sending each one would mean hundreds of messages a second.

Batching to about 80 ms brings that down to around 12 a second. At 24 kHz, each chunk is 1,920 samples, or 3,840 bytes. Larger chunks mean fewer messages, but each one adds delay before the server hears anything.

If your protocol is JSON, you'll need to base64-encode each chunk, which makes it about a third bigger. Binary WebSocket messages avoid that if you control both ends.

## Where this falls short

The resampler uses linear interpolation with no low-pass filter. Sounds above 12 kHz can fold back into the audio as faint distortion. That's a reasonable trade for speech, but use a proper resampler for music.

It also resamples each chunk separately. At 48 kHz the numbers divide evenly. At 44.1 kHz, rounding makes each chunk very slightly off, which a speech model is unlikely to notice but a long recording might.

Once audio is flowing in, the next problem is what happens when people talk over the reply. I wrote about that in [handling interruptions with the OpenAI Realtime API](/blog/openai-realtime-api-interruptions).
