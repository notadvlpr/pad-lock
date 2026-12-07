# Pad Lock

An 8-voice polyphonic **Spectral Pad & Sample-Freeze Synthesizer** built in [Cmajor](https://cmajor.dev/).

This plugin started from trying to recreate my FL Studio workflow of dragging and dropping samples onto Ogun to generate instant lush pads. After an initial attempt at cloning Ogun's architecture didn't pan out, the project pivoted into a completely different engine: an offline FFT spectral analyzer with automatic fundamental detection paired with a real-time, phase-randomized Paulstretch-style resynthesis and spectral scale-quantization engine. The UI and logo grew out of a rough AI sketch expanded into a cleaner interface. Generated with **Gemini 4 Hydrogen**.

## Features

* **Drag-and-Drop Spectral Analysis:** Drop any audio file (`WAV`, `MP3`, `OGG`, `FLAC`) onto the UI to extract a 128-frame × 2049-bin spectral magnitude table and auto-detect the sample's fundamental frequency (`F0`), complete with a waveform and spectrogram display.
* **Paulstretch-Style Resynthesis:** Scrub across the frozen spectrum with **Marker Pos** and **Marker Width**, shape high frequencies with **Tilt / Damp**, and widen the sound using phase-decorrelated **Stereo Width**.
* **Scale Lock (Spectral Autotune):** Quantize harmonic bins in real time with **Off**, **Snap** (3-bin energy reassignment), or **Delete** (out-of-scale attenuation) modes across 8 scales, featuring **Retune**, **HF Protect**, and **Sub Clean** controls.
* **Playability:** 8-voice polyphony with ADSR envelope, soft-clipped master output, and a built-in `C3–C5` audition keyboard.

## How to Use

1. **Download Cmajor:** Install the Cmajor tools/plugin from [cmajor.dev](https://cmajor.dev/) (or the Cmajor extension in VS Code).
2. **Download the code:** Clone this repository or download and unzip the release files (keep `Pad Lock.cmajorpatch`, `Pad Lock.cmajor`, and `index.js` in the same folder).
3. **Load the patch:** Open `Pad Lock.cmajorpatch` in Cmajor or drop `Pad Lock.cmajorpatch` into the Cmajor plugin in your host/DAW, then drag any audio sample onto the top-right drop zone.

## Known Limitations & Notes

* **Cmajor wrapper format:** Shipped as a raw Cmajor patch rather than a compiled native plugin binary, so standard VST3/CLAP host integration features depend on the Cmajor wrapper.
* **UI quirks:** Like my other quick Cmajor releases, the UI still needs a bit of final polish (including shared wrapper window/drag quirks) that is left as-is for now.
* The code is full of typical for AI weird terms, technobabble or general verbosity.
* **WARNING: Loaded samples are dropped after plugin window is closed!**

## Roadmap

* Export and ship native **VST3** and **CLAP** builds in a future release.
* Add ability to change bin count.
* Transform it into a Serum/Vital style synth with this architecture for oscilator engine.

## License

MIT
