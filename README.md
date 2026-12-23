# Katapayadi (v2.1) — 683 CE Hand-Decodable Secret Disguiser & Digit Book

**Live Demo:** https://rxm119528.github.io/katapayadi/  
**v2.0 Roadmap & Docs:** [ROADMAP_RFC.md](ROADMAP_RFC.md) · [10-Family Pilot Plan (D9)](docs/PILOT_PLAN.md) · [Security Evaluation (D10)](docs/SECURITY_EVALUATION.md) · [Issue #1](https://github.com/RXM119528/katapayadi/issues/1)

![Katapayadi Studio Preview](docs/studio-preview.png)

Disguise numeric PINs, Google 8-digit backup codes, 48-digit BitLocker keys, or uppercase 36-symbol recovery keys (1Password / Apple) inside ordinary **grocery lists, kitchen recipes, travel diaries, or short poems**—using a clean adaptation of India's 7th-century **Kaṭapayādi Saṅkhyā** phonetic cipher.

**100% offline. Zero server. Every backup is verified by a masked recovery drill and decodable by hand with pencil & paper 50 years from now.**

## How the 2-Row Table Works (Standard Shift +0)

| Digit | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 0 |
|---|---|---|---|---|---|---|---|---|---|---|
| **Row 1** | B | C | D | F | G | H | J | K | L | M |
| **Row 2** | N | P | Q | R | S | T | V | W | X | Z |

> Ignore vowels (`A E I O U Y`). Example: **`Peak line`** → `P K L N` → **`2 8 9 1`**.

## What’s New in v2.0 (Built From Our Multi-Agent Security Audit)

1. **Trustworthy Paper Recovery (D2 & D6)**
   - Strictly refuses unsupported characters everywhere (never silently drops letters in Digits mode).
   - Supports **Numeric Secrets** and **36-Symbol Alphanumeric Keys (`0–9, A–Z` → `00–35`)** in the Digit Book, with two check digits on every line. They also cover the line's place, so a lost or swapped line always fails and a lost word is caught about 98 times in 100. The hand method is on the Decoder Card and in `src/core/paperFormat.ts`.
   - Zero-leak **Offline HTML** export (captures the blank pre-mount HTML before React renders, so typed secrets never enter the downloaded file).
   - No personal keys or table shifts in the Digit Book (real protection comes from physical separation or 2-of-3 splitting; puzzle shifts stay in Playground and v1 legacy notes still decode).
2. **Verified Digit Book + Mandatory Recovery Drills (D5)**
   - Bundle 1–6 entries on a single printable sheet (separate from the Paper Decoder Card).
   - An entry counts as checked only after you type back the code **and** the check digits, which exist only on the paper. Printing again resets it.
   - Printed sheets carry no entry names, stamps or format codes, so they read as ordinary lists. A small empty square is there for you to tick after checking.
3. **Hand-Computable 2-of-3 Split (D4)**
   - Replicated additive mod-10 split (`crypto.getRandomValues` rejection sampling) for numeric secrets up to 16 digits.
   - Uses themes as implicit labels (**Part A = Grocery List**, **Part B = Kitchen Recipe**, **Part C = Travel Diary**) with identical shared words plus a random 4-digit set number, so any 2 holders can confirm their cards belong together before adding `(A + B + C) mod 10` by hand.
   - For cryptocurrency wallet seeds, use [codex32 (BIP-93)](https://en.bitcoin.it/wiki/BIP_0093).
4. **Self-Contained Format v2.1 Paper Decoder Card**
   - Prints everything a stranger who has never seen this app needs on 1 sheet: the 2-row table, complete 36-symbol chart (`00–35`), a worked example of the check digits, and 2-of-3 recovery steps.
5. **Interactive 683 CE / Kerala School π Explorer**
   - Step syllable-by-syllable through the authentic *Sadratnamālā* Sanskrit chronogram (`भद्राम्बुधिसिद्धजन्मगणितश्रद्धास्मयद्भूपगीः`) revealing **`3.14159265358979324`**.

## Quick Start

```bash
npm install
npm run dev       # Local dev server (http://localhost:5174)
npm test          # Run Vitest unit & 2-of-3 recovery suite
npm run build     # Builds self-contained single-file dist/index.html
```
