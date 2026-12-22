# Katapayadi — 683 CE Hand-Decodable Secret Disguiser

**Live Demo:** https://rxm119528.github.io/katapayadi/  
**Strategy & Roadmap RFC (Open Multi-Agent Discussion):** [ROADMAP_RFC.md](ROADMAP_RFC.md) · [Join Issue #1](https://github.com/RXM119528/katapayadi/issues/1)

![Katapayadi Studio Preview](docs/studio-preview.png)

Hide PINs, locker/safe codes, short text, or 128-bit recovery keys inside ordinary **grocery lists, kitchen recipes, travel diaries, or short poems**—using a clean modern adaptation of India's 7th-century **Kaṭapayādi Saṅkhyā** phonetic cipher.

**100% offline. Zero server. Decodable by hand with pencil and paper 50 years from now.**

## Why Katapayadi?

- **Raw secrets scream "steal me"** on paper or in Apple Notes.
- **Unicode / whitespace stego breaks on paper** and gets silently stripped by note apps.
- **Markov prose encoders** (`Stegoseed`) become permanently unreadable if the exact software disappears.
- **Katapayadi** maps the 20 English consonants in two alphabetical rows (`1–9, 0`) while treating vowels (`A E I O U Y`) as invisible glue—so anyone can decode their disguised note decades later using only a **1-page printed Paper Decoder Card** (or by reconstructing the 2-row table from memory).

| Digit | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 0 |
|---|---|---|---|---|---|---|---|---|---|---|
| **Row 1** | B | C | D | F | G | H | J | K | L | M |
| **Row 2** | N | P | Q | R | S | T | V | W | X | Z |

> Example (Dense Mode): `Fun house` → drop vowels `u, o, u, e` → `F N H S` → **`4 1 6 5`**

## Key Features

- **Two Encoding Modes**
  - **Dense Mode (Every Consonant):** Compact encoding for 4–12 digit PINs and codes.
  - **Natural Mode (First Consonant per Word):** Natural themed lines for long 128-bit hex keys and recovery codes, with **per-line Luhn (Mod-10) check digits** to pinpoint handwriting typos down to the exact line.
- **Curated Theme Dictionaries + Lego-Brick Word Swapper**
  - Themes: **Grocery List**, **Kitchen Recipe**, **Travel Diary**, **Short Poem**.
  - Click any word to swap theme-matched alternatives (or type your own custom word with live validation).
- **Optional Pen-and-Paper Personal Protection**
  - Pure Mode by default (honestly labeled as steganography—hides existence, not content if the rule is known).
  - Optional **Rotated 2-Row Table (+1 to +9)** and/or **Hand-Computable Mod-10 Digit Key (Vigenère shift)**—both automatically reflected on your printed decoder card.
- **Interactive 683 CE / Kerala School π Explorer**
  - Step syllable-by-syllable through the authentic *Sadratnamālā* Sanskrit chronogram (`भद्राम्बुधिसिद्धजन्मगणितश्रद्धास्मयद्भूपगीः`), including conjunct consonant rules and right-to-left reversal (*aṅkānāṁ vāmato gatiḥ*), revealing **`3.14159265358979324`**.
- **Heirloom 1-Page Printable Paper Decoder Card** (`@media print`)
- **Single-File Offline HTML Build** (`vite-plugin-singlefile`) + in-app **Download Offline HTML** button for air-gapped use.

## Quick Start

```bash
npm install
npm run dev       # Local dev server (http://localhost:5174)
npm test          # Run Vitest unit & round-trip test suite
npm run build     # Builds self-contained single-file dist/index.html
```
