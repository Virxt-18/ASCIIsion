<div align="center">

<img src="./public/favicon.svg" alt="ASCIIsion logo" width="68" height="68" />

# ASCIIsion

**Turn any video or photo into crisp, real-time ASCII art — right inside your browser.**

Everything runs locally on your GPU using WebGL. Your files are never uploaded anywhere.

<p>
  <a href="https://github.com/Virxt-18/ASCIIsion"><img alt="Repository" src="https://img.shields.io/badge/GitHub-ASCIIsion-0b0b0f?style=flat-square&logo=github&logoColor=white" /></a>
  <img alt="React 18" src="https://img.shields.io/badge/React-18.3-111116?style=flat-square&logo=react&logoColor=f5f5f7" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.6-111116?style=flat-square&logo=typescript&logoColor=f5f5f7" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-6.0-111116?style=flat-square&logo=vite&logoColor=f5f5f7" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind-3.4-111116?style=flat-square&logo=tailwindcss&logoColor=f5f5f7" />
  <img alt="WebGL" src="https://img.shields.io/badge/Renderer-WebGL%20GLSL-111116?style=flat-square" />
</p>

<p>
  <a href="#features">Features</a> ·
  <a href="#how-it-works">How It Works</a> ·
  <a href="#how-to-use">How to Use</a> ·
  <a href="#presets--character-sets">Presets</a> ·
  <a href="#getting-started">Install</a> ·
  <a href="#project-structure">Structure</a>
</p>

</div>

---

## What is ASCIIsion?

**ASCIIsion** is a minimal, dark-aesthetic web app that transforms videos and photos into smooth, animated ASCII art (images drawn purely out of text characters like `.`, `:`, `+`, `*`, `#`, `@`).

Instead of converting pixels slowly in JavaScript one letter at a time, ASCIIsion sends every frame straight to your device's graphics chip (GPU) with a custom **WebGL fragment shader**. That keeps motion silky smooth even at high character density (`240–300` columns), and lets you tweak contrast, brightness, edges, colors, and zoom live with instant feedback.

> **100% private & on-device:** No backend, no servers, no uploads, no accounts. Your clips stay inside your browser tab from start to finish.

---

## Features

- **Real-time WebGL ASCII engine** — Renders every character in parallel on the GPU with zero lag.
- **Built-in animated demo** — Opens immediately with a pulsing, lit 3D-style heart so you can explore presets before picking a file.
- **Video & photo support** — Click **Choose a video or photo** or drag and drop any `video/*` or `image/*` file anywhere on the page.
- **5 curated look presets** — One-click switching between *True color*, *White*, *Terminal*, *Newsprint*, and *Mono HD*.
- **5 character ramps** — *Detailed*, *Classic*, *Dotty*, *Blocks*, and *Binary*, automatically sorted by actual measured ink coverage.
- **Live fine-tune controls** — Smooth, stutter-free accordion with sliders for detail, contrast, brightness, edges, and motion smoothing, plus custom text and background color pickers.
- **Smooth zoom, pan & pinch** — Zoom from `100%` to `800%` using mouse wheel, two-finger pinch, drag-to-pan, or the `−` / `100%` / `+` buttons.
- **Fullscreen Clean View** — Distraction-free viewing mode tailored for screen recording, with tap-to-toggle controls on mobile and `Escape` to exit.
- **One-click exports** — Download crisp **PNG snapshots** or record **MP4 / WebM videos** (30 fps, 12 Mbps, with audio capture where supported by your browser).
- **Minimal dark studio UI** — Obsidian aesthetic with custom SVG favicon, `animejs` scramble & scroll reveals, distinct desktop hover and mobile tap feedback, and full `prefers-reduced-motion` support.

---

## How It Works

Here is the exact journey every frame takes — in plain English:

```mermaid
flowchart LR
    A["Input<br/>(Video / Photo / Demo)"] --> B["Downsample Canvas<br/>(1 pixel = 1 character)"]
    B --> C["WebGL Texture 0<br/>(Smoothed Frame)"]
    D["Font Atlas Canvas<br/>(Ink-Sorted Glyphs)"] --> E["WebGL Texture 1<br/>(Character Sheet)"]
    C --> F["GLSL Fragment Shader<br/>(Sharpen, Contrast, Reveal, Color)"]
    E --> F
    F --> G["Output Canvas<br/>(Screen / Zoom / Export)"]
```

### 1. Shrink — One pixel becomes one character
In `src/lib/engine.ts`, each frame is drawn onto a tiny hidden 2D canvas sized to `(cols × rows)`.
- Cell width is chosen automatically to fit neatly within a high-res canvas: `Math.max(5, Math.min(12, Math.round(1440 / cols)))`.
- Cell height is calculated as `2 * Math.round(w / 1.2)` — keeping dimensions **even** so browser video encoders (MP4 / WebM) record cleanly without glitches.
- Row count automatically matches the source's aspect ratio so faces and shapes are never stretched.

### 2. Smooth flicker — Frame blending
Before each new frame replaces the old one, the engine blends it using `globalAlpha = 1 - smooth`.
- At `0`, every frame snaps cleanly with zero trail.
- Higher values gently soften tiny brightness flicker between frames (great for grainy phone videos).

### 3. Measure characters automatically — True ink-ordered atlas
Most basic ASCII converters *guess* which characters look darker or brighter, which causes ugly bands on skin tones because different fonts draw glyphs differently.

ASCIIsion fixes that directly in `buildAtlas()`:
1. Once `JetBrains Mono` finishes loading, it renders every character in your chosen set onto a small test canvas.
2. It counts the actual **alpha (ink) pixels** used by each character.
3. It sorts the characters from lightest (`space`) to heaviest (densest ink) and packs them side-by-side into a single texture strip (`sheet`).

That guarantees smooth, accurate gradients for every font and every character set.

### 4. Auto-levels (for `Mono HD`)
When using **Mono HD** (`mode === 2`), the engine builds a 256-bin brightness histogram on the downsampled frame every 12 frames (or immediately on a preset/grid change). It finds the **1st percentile** (`lo`) and **99th percentile** (`hi`) brightness values and stretches the image dynamically between them — rescuing dark or flat footage so eyes, hair, and contours pop clearly.

### 5. Paint everything at once on the GPU
The custom GLSL fragment shader (`src/lib/shaders.ts`) runs simultaneously for every pixel on the output canvas:
- **Luminance:** Converts each cell's RGB to perceived brightness using standard Rec. 709 weights (`0.2126 R + 0.7152 G + 0.0722 B`).
- **Edge sharpening:** Boosts local contrast by comparing a cell against its 4 neighbors (`sharp * (l - around(p, d))`). In **Mono HD**, it also adds a wider 4-cell local-contrast pass (`+0.6 * (l - around(p, 4 * d))`) for ultra-crisp portraits.
- **Tone shaping & invert:** Applies auto-levels (`lo`–`hi`), contrast, brightness, and optional invert (for light themes like *Newsprint*).
- **Reveal wave animation:** Over `1.8 seconds`, each cell smoothly sweeps down from top to bottom with randomized character scrambling before locking into the real character.
- **Color modes:**
  - `mode 0` — Solid custom `ink` color (used by *White*, *Terminal*, *Newsprint*, and custom text color).
  - `mode 1` — Vivid **True color**, blending original RGB with channel-normalized color so colored letters shine cleanly on pure black.
  - `mode 2` — **Mono HD** grayscale intensity (`min(l * 1.3 + 0.1, 1.0)`).
- **Clean background blending:** `mix(bg, fg, a)` keeps the background behind every character pure and crisp with zero muddy boxes.

### 6. Zoom, Clean View & Exports
- **Zoom & Pan (`src/hooks/useZoom.ts`):** Handles mouse wheel zooming around the cursor, two-finger touch pinch, pointer drag panning (clamped cleanly so you never lose the canvas off-screen), and tap-without-movement detection for toggling Clean View controls on phones.
- **PNG snapshot (`src/hooks/useAsciiPlayer.ts`):** Uses `canvas.toBlob()` (enabled reliably by `preserveDrawingBuffer: true` on the WebGL context) and downloads `asciision.png`.
- **Video recording (`src/lib/exporter.ts`):** Captures the live canvas with `canvas.captureStream(30)` at **12 Mbps**, picks the best supported browser format in order (`video/mp4` → `video/webm;codecs=vp9` → `video/webm`), and attaches the `<video>` element's audio tracks when supported by the browser.
  - For **videos**, export rewinds to `0:00`, turns looping off, plays the replay reveal, and automatically stops and saves when the clip ends.
  - For **photos or the demo heart**, export records a **4-second** animation (or until you click **Stop and save**).

---

## How to Use

1. **Open the app** — You will immediately see the live animated ASCII heart running on the stage.
2. **Load your own file** — Click **Choose a video or photo**, or drag and drop any MP4/WebM video or JPG/PNG photo anywhere onto the page (you can also try `public/demo_heart.mp4`).
3. **Pick a look preset** — Switch between *True color*, *White*, *Terminal*, *Newsprint*, and *Mono HD* to instantly match the vibe you want.
4. **Fine-tune (optional)** — Open the **Fine tune** drawer to adjust **Detail**, **Contrast**, **Brightness**, **Edges**, **Motion smoothing**, **Characters**, **Text color**, or **Background** live.
5. **Zoom or go fullscreen** — Scroll/pinch (or use `−` / `100%` / `+`) to inspect details closely, or hit **Clean view** for a distraction-free fullscreen screen recording (press `Escape` or tap the canvas then **✕ Close** to exit).
6. **Save or export** — Click **Save picture** to download `asciision.png`, or **Export video** to record `asciision.mp4` (or `.webm`) straight to your device.

---

## Presets & Character Sets

### Look Presets (`src/lib/looks.ts`)

| Preset | Color Mode | Character Set | Detail (`cols`) | Sharpness | Ink / Background |
| --- | --- | --- | :---: | :---: | --- |
| **True color** *(default)* | Vivid RGB (`mode 1`) | Detailed | `150` | `0.4` | source color / `#000000` |
| **White** | Custom Ink (`mode 0`) | Detailed | `150` | `0.4` | `#ffffff` / `#000000` |
| **Terminal** | Custom Ink (`mode 0`) | Detailed | `150` | `0.4` | `#5dff8a` / `#02150b` |
| **Newsprint** | Inverted Ink (`mode 0`) | Detailed | `150` | `0.4` | `#17181c` / `#f1f1ec` |
| **Mono HD** | Auto-level Grayscale (`mode 2`) | Detailed | `240` | `1.1` | dynamic / `#000000` |

### Character Sets

| Name | Characters | Best For |
| --- | --- | --- |
| **Detailed** | `` .'`,:;i!l+_-?][1)(|tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$ `` | Portraits, faces, smooth gradients |
| **Classic** | ` .:-=+*#%@` | Iconic bold viral-reel look |
| **Dotty** | ` .·:oO08@` | Soft rounded halftone vibe |
| **Blocks** | ` ░▒▓█` | Chunky retro pixel shading |
| **Binary** | ` 01` | Minimal matrix / glitch aesthetic |

*(Regardless of the string order above, the engine measures and sorts each set by real font ink coverage automatically.)*

---

## Fine-Tune Controls

Click **Fine tune** to open the smooth control drawer:

| Control | Range | Step | Default | What It Does |
| --- | :---: | :---: | :---: | --- |
| **Detail** (`cols`) | `60` – `300` | `2` | `150` | Number of characters across each row. Higher = sharper faces; lower = chunkier retro look. |
| **Contrast** (`con`) | `0.50` – `2.50` | `0.05` | `1.00` | Separates bright highlights from dark shadows. Raise slightly (`1.15–1.35`) to make features pop. |
| **Brightness** (`bri`) | `-0.40` – `0.40` | `0.02` | `0.00` | Shifts overall brightness darker or brighter after contrast. |
| **Edges** (`sharp`) | `0.00` – `3.00` | `0.10` | `0.40` | Enhances outlines (eyes, jawline, hair, text) using neighbor sharpening. |
| **Motion smoothing** (`smooth`) | `0.00` – `0.80` | `0.05` | `0.20` | Blends frames slightly to reduce flicker on noisy video. Lower for crisper fast motion. |
| **Characters** | 5 sets | — | `Detailed` | Switches the glyph ramp used by the WebGL atlas. |
| **Text color** | Color picker | — | `#ffffff` | Switches to single-color ink mode with your chosen hex color. |
| **Background** | Color picker | — | `#000000` | Changes both the WebGL background and the stage container backdrop. |

> **Tip:** Loading a new video or photo keeps `Mono HD` if you were already on it, or switches back to `True color`, and resets contrast/brightness to clean starting points (`1` / `0`).

---

## Gestures, Clean View & Keyboard

| Action | Desktop | Phone / Touch |
| --- | --- | --- |
| **Load file** | Click upload button or drag & drop anywhere | Tap upload button |
| **Zoom in / out** | Scroll wheel over canvas, or `−` / `+` buttons | Two-finger pinch, or `−` / `+` buttons |
| **Pan zoomed view** | Click & drag canvas | Drag with one finger |
| **Reset zoom (`100%`)** | Click the `%` button | Tap the `%` button |
| **Clean View** | Click **Clean view**; press `Escape` or click `✕ Close` | Tap **Clean view**; tap canvas to hide/show controls, tap `✕ Close` to exit |
| **Replay reveal** | Click **Replay animation** | Tap **Replay animation** |
| **Save PNG** | Click **Save picture** (`asciision.png`) | Tap **Save picture** |
| **Record video** | Click **Export video** / **Stop and save** | Tap **Export video** / **Stop and save** |

*(When recording a video, Play/Pause and the Seek bar lock temporarily so the exported clip plays cleanly from start to finish.)*

---

## Tech Stack

| Tool | Version | Role |
| --- | :---: | --- |
| **React** | `18.3.1` | UI structure & state |
| **TypeScript** | `^5.6.3` | Strict type safety |
| **Vite** | `^6.0.0` | Fast dev server & production bundler |
| **Tailwind CSS** | `3.4.17` | Styling, responsive grid & dark theme tokens |
| **Anime.js** | `3.2.1` | Title scramble, mount choreography, preset spring & scroll reveals |
| **WebGL (GLSL)** | Native | GPU-accelerated real-time ASCII rendering |
| **MediaRecorder API** | Native | In-browser PNG & MP4/WebM export |

---

## Project Structure

```text
ASCIIsion/
├── public/
│   ├── demo_heart.mp4            # Sample animated heart video for quick testing
│   └── favicon.svg               # Custom dark dot-grid ASCII heart favicon
├── src/
│   ├── components/
│   │   ├── Title.tsx             # Anime.js glyph-scramble hero headline + caret
│   │   ├── Controls.tsx          # Preset pills + smooth GPU-animated Fine tune drawer
│   │   ├── Stage.tsx             # Framed WebGL stage, zoom pill, Clean view & export bar
│   │   └── Socials.tsx           # Scroll-revealed socials grid + reusable GitHub icon
│   ├── config/
│   │   └── site.ts               # Site name, author, repo URL & social links
│   ├── hooks/
│   │   ├── useAsciiPlayer.ts     # Core playback loop, file loading, replay & export orchestration
│   │   └── useZoom.ts            # Wheel, pinch, drag-pan & tap detection hook
│   ├── lib/
│   │   ├── engine.ts             # WebGL setup, ink-sorted font atlas & auto-level histogram
│   │   ├── shaders.ts            # Vertex & fragment GLSL shaders for ASCII conversion
│   │   ├── looks.ts              # Default settings, 5 look presets & 5 character ramps
│   │   ├── exporter.ts           # Blob downloader & MediaRecorder capture helper
│   │   └── heart.ts              # Built-in animated beating heart demo source
│   ├── App.tsx                   # Page layout, navbar, drag overlay, #how steps & footer
│   ├── index.css                 # Obsidian theme tokens, sliders & hover/tap micro-effects
│   ├── main.tsx                  # React root entry point
│   └── vite-env.d.ts             # Vite TypeScript types
├── index.html                    # Fonts (Bricolage Grotesque, JetBrains Mono), meta & favicon
├── package.json                  # Scripts & dependencies
├── postcss.config.js             # PostCSS config
├── tailwind.config.js            # Tailwind content config
├── tsconfig.json                 # Strict TypeScript config
└── vite.config.ts                # Vite React plugin config
```

---

## Getting Started

**Requirements:** Node.js **20+** and a modern browser with WebGL enabled (Chrome, Edge, Safari, or Firefox).

```bash
# 1. Clone the repository
git clone https://github.com/Virxt-18/ASCIIsion.git
cd ASCIIsion

# 2. Install dependencies
npm install

# 3. Start the local dev server
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

### Other Commands

```bash
npm run build     # Type-check with TypeScript and build production bundle to dist/
npm run preview   # Preview the built dist/ site locally
```

---

## Customizing Links & Branding

Everything personal lives in one file — **`src/config/site.ts`**:

```ts
export const SITE = {
  name: 'ASCIIsion',
  author: 'Virxt',
  sourceUrl: 'https://github.com/Virxt-18/ASCIIsion',
  socials: [
    { id: 'github', name: 'GitHub', handle: '@Virxt-18', url: 'https://github.com/Virxt-18', accent: '255, 255, 255' },
    // ...
  ],
};
```

- Supported `SocialId` icons built right into `Socials.tsx`: `github`, `instagram`, `x`, `youtube`, `linkedin`, `email`.
- Leaving any `url` as `''` displays a clean monospace toast notice instead of opening a broken link.
- To swap the icon, edit `public/favicon.svg` (and update `AsciiHeartGlyph` in `src/App.tsx` if you want the footer heart to match).

---

## Troubleshooting & FAQ

- **“WebGL is turned off in this browser.”**
  Enable hardware acceleration in your browser settings and reload the page.
- **“That file didn’t open. Try an MP4 (H.264), JPG or PNG.”**
  Some video codecs (such as HEVC/H.265 or certain `.mkv` containers) cannot be decoded natively in every browser. Re-exporting the clip as standard **MP4 (H.264)** fixes it.
- **Exported video saved as `.webm` instead of `.mp4`.**
  ASCIIsion prefers `video/mp4` first, then automatically falls back to `video/webm;codecs=vp9` or `video/webm` depending on what your browser's `MediaRecorder` supports (Chrome/Edge versions vary).
- **No sound in my exported video.**
  Audio capture relies on `video.captureStream()`, which is only supported on some browsers (mainly desktop Chromium). Unmuting works during playback in all browsers.
- **Exporting feels slow or drops frames.**
  Lower **Detail** slightly (e.g. `120–150` instead of `240–300`) when recording high-resolution clips on laptops or phones.
- **Respecting motion preferences:**
  If your OS has *Reduce Motion* enabled, the app automatically skips scramble/reveal animations and displays the final state immediately.

---

## Privacy

ASCIIsion has **no servers, no analytics, and no tracking**. Videos and photos are opened locally via browser object URLs (`URL.createObjectURL`) and `createImageBitmap`, rendered inside your own GPU, and downloaded directly to your device.

---

<div align="center">

Made by **Virxt**

[GitHub](https://github.com/Virxt-18) · [Instagram](https://www.instagram.com/vir_x_t/) · [LinkedIn](https://www.linkedin.com/in/virat-m-62a710390/) · [Email](mailto:demonvirat1980@gmail.com)

</div>
