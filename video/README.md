# MOTIVE: UNKNOWN, the video

Source for the 48-second edit planned in [the storyboard](../storyboard/README.md).
1080x1920, 30 fps, with an original soundtrack made in code.

**The finished video, his photo and his CV are not in this repo**, because the
repo is public and nobody has agreed to that yet. `setup.sh` downloads the photo
and CV from their public pages.

## Build it

Needs Node, Python 3, ffmpeg, poppler (`pdftoppm`) and Playwright with Chromium
installed globally.

```sh
./setup.sh
python3 audio.py
node render.mjs
```

The video lands in `out/motive-unknown.mp4`.

## Change it

| To change | Edit |
|---|---|
| Words, layout, animation | `scenes.js`, one block per bar |
| Camera shakes and flashes | `HITS` near the end of `scenes.js` |
| Music | `audio.py`, or swap in your own track (below) |
| Photo contrast and cutout | `prep.py` |

`node render.mjs --still 480-539` redraws only those frames, and
`node render.mjs --encode` joins existing frames and sound.

## Use your own track

Warp it to 120 BPM, with the first drop at 0:16 and the second at 0:32. Leave
silence at 0:15.5 and 0:27.5. Save it as `out/track.wav`, then run
`node render.mjs --encode`.

## Before posting

- Ask him first, and check you may use the photo.
- Recheck the citation count and the "Prof." title.
- Use the laugh as the cover image, not the opening line.
