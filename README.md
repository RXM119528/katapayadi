# Katapayadi — hide a code inside an ordinary list

**Live Demo:** https://rxm119528.github.io/katapayadi/  
**Roadmap & Docs:** [ROADMAP_RFC.md](ROADMAP_RFC.md) · [10-Family Pilot Plan (D9)](docs/PILOT_PLAN.md) · [Security Evaluation (D10)](docs/SECURITY_EVALUATION.md) · [Issue #1](https://github.com/RXM119528/katapayadi/issues/1)

![Katapayadi start page](docs/start-page.png)

Disguise numeric PINs, Google 8-digit backup codes, 48-digit BitLocker keys, or uppercase 36-symbol recovery keys (1Password / Apple) inside ordinary **grocery lists, kitchen recipes, travel diaries, or short poems**—using a clean adaptation of India's 7th-century **Kaṭapayādi Saṅkhyā** phonetic cipher.

**100% offline. Zero server. Every sheet is checked from paper right after printing, and decodable by hand with pencil & paper 50 years from now.**

## How the 2-Row Table Works (Standard Shift +0)

| Digit | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 0 |
|---|---|---|---|---|---|---|---|---|---|---|
| **Row 1** | B | C | D | F | G | H | J | K | L | M |
| **Row 2** | N | P | Q | R | S | T | V | W | X | Z |

> Ignore vowels (`A E I O U Y`). Example: **`Peak line`** → `P K L N` → **`2 8 9 1`**.

## The two things it does

**Save a code on paper.** Type a code. The app works out by itself whether it is only numbers or has letters too (0–9, A–Z), and refuses anything it cannot keep exactly.

- If finding the paper would be serious, a code of 3 to 16 numbers is split over **three cards**. Any two give it back. One alone shows only its length.
- Otherwise it goes on **one sheet** that looks like an ordinary list. Someone who knows the method can read it.
- The app uses the standard letter table unless you choose one of nine others. The paper then says “Page 2” to “Page 10” at the top, and the decoder card shows that table. This is a matter of taste: it adds no protection.
- A **decoder card** always prints on its own page, so the paper can be read with a pencil, even without this app.
- Right after printing, you type the words back from the paper to prove that it works.

**Read a code from paper.** Type the words. Sheets, codes with letters and split cards are recognized without any settings. A line that looks wrong is pointed out, and a doubtful code is never shown.

The playground, the decoder card and the history of the method are under **Learn how it works**.

## How it stays safe

- Nothing you type is sent or stored. It is gone when you leave the page.
- Two check digits on every line also cover the line's place, so a lost or swapped line always fails and a lost word is caught about 98 times in 100. See `src/core/paperFormat.ts`.
- Printed lists carry no code names, stamps or version numbers. They show the date and time of printing, and an empty “Checked on” line to fill in by hand.
- Splitting uses `crypto.getRandomValues`, and any two cards can be added up by hand. See `src/core/split2of3.ts`.
- For cryptocurrency wallet seeds, use [codex32 (BIP-93)](https://en.bitcoin.it/wiki/BIP_0093).

Only the current paper format is supported. Paper printed before 23 December 2026 cannot be read by this version.

## Quick Start

```bash
npm install
npm run dev       # Local dev server (http://localhost:5174)
npm test          # Run the tests
npm run build     # Builds self-contained single-file dist/index.html
```

The app uses the [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/) typefaces (SIL Open Font License 1.1).
