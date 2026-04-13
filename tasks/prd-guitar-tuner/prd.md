# Product Requirements Document (PRD)

## Overview

A chromatic guitar tuner web application that listens to the device microphone, automatically identifies the nearest musical note being played, and provides real-time visual feedback on how in-tune the note is. No string selection or manual configuration is required — the tuner detects pitch fully automatically and works for guitarists of all skill levels, from beginners to professionals. The app runs entirely in the browser with no backend, and must function on both desktop and mobile devices.

## Objectives

- Deliver accurate chromatic pitch detection across the full range of standard guitar frequencies (approximately E2 to E6).
- Display the nearest note name and its deviation in cents with a latency that feels real-time (perceptibly instant on a modern device).
- Provide a clear in-tune signal when the detected pitch is within ±5 cents of the target note.
- Support all modern desktop and mobile browsers without installation.
- Meet WCAG 2.1 Level AA accessibility requirements.

## User Stories

- As a guitarist of any skill level, I want the tuner to automatically identify the note I am playing so that I do not have to manually select which string I am tuning.
- As a guitarist, I want to see how far off my note is (flat or sharp) so that I know which direction to adjust my tuning peg.
- As a guitarist, I want a clear visual signal when I am in tune so that I can confidently stop adjusting.
- As a mobile user, I want the tuner to work on my phone browser so that I can tune anywhere without a separate app or device.
- As a guitarist with accessibility needs, I want sufficient contrast and labeled UI elements so that the interface is usable regardless of visual ability.

## Core Features

### 1. Microphone-Based Pitch Detection

The app requests access to the device microphone and continuously analyzes audio input to detect the fundamental frequency of the sound being played.

**Functional requirements:**
1.1. The app must request microphone permission from the user on load or on first interaction.
1.2. If microphone permission is denied, the app must display a clear error message explaining why the tuner cannot function.
1.3. Pitch detection must run continuously while the microphone is active, without requiring manual triggering.
1.4. The tuner must detect pitches in the range covering standard guitar tuning (approximately 80 Hz – 1200 Hz).

### 2. Note Name Display

The app identifies the nearest chromatic note and displays it prominently as the primary piece of information.

**Functional requirements:**
2.1. The detected note must be displayed as a large, centered label (e.g., "A", "E", "G#").
2.2. All 12 chromatic notes must be supported (naturals and sharps; e.g., C, C#, D, D#, E, F, F#, G, G#, A, A#, B).
2.3. The note name must update in real time as the pitch changes.
2.4. When no pitch is detected (silence or noise), the display must show a neutral/empty state rather than a spurious note.

### 3. Cents Deviation Indicator

A visual arc or semicircle shows how many cents the detected pitch deviates from the center (target note), with left indicating flat and right indicating sharp.

**Functional requirements:**
3.1. The arc must visually represent deviation in the range of −50 to +50 cents.
3.2. The arc must fill from center toward the left for flat pitches and toward the right for sharp pitches.
3.3. The arc position must update smoothly and in real time as the pitch changes.
3.4. Center (0 cents) must be visually distinct as the target position.

### 4. Frequency Display

The raw detected frequency is shown numerically below the note name to give musicians additional precision.

**Functional requirements:**
4.1. The detected frequency must be displayed in Hz, rounded to the nearest whole number (e.g., "442 Hz").
4.2. The frequency display must update in real time alongside the note name.

### 5. In-Tune Feedback

When the detected pitch is close enough to the target note, the UI provides a distinct visual confirmation.

**Functional requirements:**
5.1. When the pitch is within ±5 cents of the target note, the arc and note name must transition to green.
5.2. A brief glow or pulse animation must play when the in-tune threshold is first reached.
5.3. The feedback must revert to its default state as soon as the pitch moves outside the ±5-cent threshold.

## User Experience

**Visual design:** The interface uses a dark background with glowing neon accents, inspired by high-end hardware tuner aesthetics. The overall look should feel premium and modern, distinct from basic web utilities.

**Animations:** All transitions — arc movement, note changes, in-tune glow — must feel smooth and physical, not abrupt. Spring-style easing is preferred for the arc indicator.

**Layout:** The layout is single-screen with no navigation. The note name, arc indicator, and frequency display are vertically stacked at the center of the viewport. The layout must be fully responsive and usable on smartphone screen sizes without horizontal scrolling or zooming.

**Microphone state:** The app must clearly indicate when the microphone is active (listening) versus inactive or awaiting permission.

**Accessibility (WCAG 2.1 AA):**
- All non-decorative visual elements must meet a minimum contrast ratio of 4.5:1.
- All interactive controls (e.g., a microphone start/stop button, if present) must be keyboard-navigable and have visible focus indicators.
- Meaningful UI elements must have appropriate ARIA labels for screen reader compatibility.
- Animation must respect the `prefers-reduced-motion` media query — when set, transitions should be instant or minimal rather than decorative.

**Tuning standard:** A4 = 440 Hz. This is fixed and not user-configurable in this release.

## High-Level Technical Constraints

- The app runs entirely in the browser with no server-side components; pitch detection and audio processing happen client-side.
- Microphone access requires the Web Audio API, which mandates a secure context (HTTPS or localhost) in all modern browsers.
- The app must function on the latest two major versions of Chrome, Firefox, and Safari (desktop and mobile).
- No user data (audio, frequency readings, or session data) may be transmitted to any external server.
- No authentication or account system is required.

## Out of Scope

- Support for instruments other than guitar (bass guitar, ukulele, violin, piano, etc.).
- Alternate or custom tuning profiles (Drop D, Open G, DADGAD, etc.) — only standard equal-temperament A4 = 440 Hz is supported.
- User-selectable tuning standard (e.g., A4 = 432 Hz or 443 Hz).
- Tuning history, session logging, or statistics.
- User accounts, profiles, or any cloud sync.
- Native mobile applications (iOS/Android).
- Offline/PWA installation support.
- Backend services of any kind.
