---
title: Perceptual Hashing vs. Image Embeddings for a Card Scanner
excerpt: I built a trading card scanner and measured both approaches. A 32-byte hash is fast enough for live video, but embeddings cope with crooked photos. Here are the numbers.
tags: Computer vision, Embeddings, TypeScript
---
CardDojo is a trading card marketplace I'm building. Its scanner has to look at a phone photo and work out which of tens of thousands of cards it shows.

![CardDojo, a marketplace for trading cards](/images/projects/carddojo.webp)

There are two common ways to match images like this: perceptual hashes and learned embeddings. I measured both and ended up using both, for different jobs.

## What a perceptual hash does

A difference hash, or dHash, shrinks an image to a small grayscale grid. For each cell, it records one bit: is this cell brighter than the one to its right?

Similar images get similar bits, so you compare two hashes by counting the bits that differ. Making the whole photo brighter changes very little, because each cell is only compared with its neighbor.

It's also tiny. At 256 bits, a card takes 32 bytes, so the entire Pokémon index is about 2.3 MB. The browser can download it once and match cards without sending a photo anywhere.

## More bits isn't always better

The usual dHash is 64 bits. I tested three sizes by taking real card images, degrading them the way a phone photo would, and checking whether the right card came back first:

| Hash size | Per card | Correct first match |
|---|---|---|
| 64 bits | 8 bytes | 23 of 30 |
| **256 bits** | **32 bytes** | **30 of 30** |
| 512 bits | 64 bytes | 28 of 30 |

At 64 bits, cards that are mostly text look alike. At 512 bits, the hash starts to pick up JPEG noise. Thirty cards is a small sample, but it was enough to rule out the default.

## Where hashing breaks

A hash compares positions in a grid, so the card has to fill the frame the same way every time. I ran harsher tests on 12 cards, against an embedding from DINOv2-small, a general-purpose vision model:

| Damage to the photo | Hash | Embedding |
|---|---|---|
| Recompressed, brighter, 3% shift | 12 of 12 | 12 of 12 |
| **Rotated 4°, 8% shift, dimmed** | **7 of 12** | **12 of 12** |
| Glare over a third of the card | 12 of 12 | 12 of 12 |
| Skewed, dark, heavily compressed | 12 of 12 | 12 of 12 |

I expected glare to be the problem. It was a four-degree tilt, which is how people really hold a card.

The wrong answers also looked right. They fell inside the distance I had been treating as a safe match, so nothing told the user that the scan had failed.

A bigger name didn't guarantee a better result, either. I tried CLIP ViT-B/32 as well, and on this task it did worse than the hash.

## Fix the photo before changing the model

The next improvement came before any matching. The scanner now finds the card's four edges and flattens the card to a straight-on rectangle first. On 224 synthetic phone scenes:

| | Original scene | Flattened card |
|---|---|---|
| Hash, correct first match | 99 of 224 | **173 of 224** |
| Embedding, correct first match | 184 of 224 | **194 of 224** |
| Embedding time | 416 ms | **128 ms** |

The hash gained the most, because flattening fixes its main weakness. The embedding got faster because a clean image needs three crops instead of seven.

## Use each one where it's strong

- **The hash runs on live video.** It's cheap enough to check several frames a second on the phone.
- **The embedding identifies the captured photo.** It runs on the server and handles imperfect framing.
- **The user decides when the scan can't.** Some reprints share the same artwork, so no image match can separate them. Showing a short list beats guessing.

You may not need a vector database for this. At roughly 76,000 cards and 384 numbers per card, a plain loop over 8-bit vectors takes about 30 ms.

## Which should you choose?

Start with a hash if you control the framing: finding duplicate uploads, matching screenshots, or comparing scans. Use embeddings when people take the photos.

Whichever you choose, build the test first. Take images you already have, damage them the way your users will, and count how many come back right. That small test is what settled the design here.

You can see CardDojo at [carddojo.app](https://carddojo.app), or browse [my other apps](/portfolio/applications).
