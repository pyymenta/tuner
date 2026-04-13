# Guitar Tuner — Project Prompt

## What we're building

A chromatic guitar tuner web app built with React + Vite. The tuner listens to the microphone, automatically detects the note being played, and shows how in tune it is. No string selection needed — fully automatic.

Reference: https://www.musicca.com/tuner (similar concept, but with a modern and much better UI)

## Visual style

- Dark background, glowing neon accents
- Inspired by high-end hardware tuner aesthetics
- Smooth, physical-feeling animations

## Core UI elements

- **Note name** — large, centered, prominent (e.g. "A", "E", "G#")
- **Glowing arc/semicircle** — shows cents deviation; arc fills left (flat) or right (sharp) from center
- **Frequency in Hz** — displayed below the note name (e.g. "442 Hz")
- **In-tune feedback** — when within ~5 cents of center, arc and note name shift to green and pulse/glow briefly

## Tuning standard

- A4 = 440 Hz

## Tech stack

- React + Vite
- `pitchy` for pitch detection (McLeod Pitch Method — more accurate than autocorrelation for guitar)
- Web Audio API for microphone input
- SVG for the arc indicator
- Framer Motion for spring animations and the in-tune glow pulse
