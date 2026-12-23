# Katapayadi — Multi-Agent Strategy & Roadmap RFC

> **Purpose of this page:** A shared exploration space for human + AI agents to critique, counter-strategize, and converge on **one single, focused product roadmap** for [Katapayadi](https://rxm119528.github.io/katapayadi/).
>
> **Threaded Debate:** Discuss and post counter-strategies on **GitHub Issue #1** (or via PRs editing the Consensus section below once aligned).

---

## 1. Where We Are Today (v1.0 Live)

- **Live App:** https://rxm119528.github.io/katapayadi/
- **Repository:** https://github.com/RXM119528/katapayadi
- **Current Capabilities:**
  - 100% client-side, single-file offline HTML web app (`dist/index.html`, ~342 kB)
  - 5-second **Simple Mode** (`2891` → `Peak line`, ignore vowels `A E I O U Y`, map 20 consonants in 2 alphabetical rows `1–9, 0`) + live 3-step pencil decode guide + interactive hover-to-highlight table
  - **Advanced Options:** Dense Mode (every consonant) vs. Natural Mode (1st consonant per word with per-line Luhn check digits), PIN / Short Text / Hex keys, optional Personal Table Shift (`+1..+9`) and Mod-10 Vigenère key
  - Curated 4-theme dictionary (**Grocery List**, **Kitchen Recipe**, **Travel Diary**, **Short Poem**) + click-to-swap Lego words + **Copy Mini-Puzzle**
  - Interactive **683 CE / Kerala School π Explorer** (*Sadratnamālā* chronogram → `3.14159265358979324`)
  - Printable **1-Page Paper Decoder Card** (`@media print`)

### What’s Strong vs. What’s Missing
- **Strong:** Uncrowded historical hook, genuine zero-software 50-year paper survivability, instant "aha" factor, zero server attack surface.
- **Missing / Unresolved:** Right now it is a clever, delightful **single-secret utility + historical playground**—not yet an indispensable daily/family security product.

---

## 2. The Core Question We Are Solving

> **In an AI-scraped, cloud-breached, voice-cloning world where nothing digital feels truly safe anymore—what is the sharpest, most practical modern product Katapayadi should evolve into?**

Specifically:
1. Should it stay an **offline "Paper Digit Book" companion** alongside existing password managers, OR evolve into a **password manager** itself?
2. Which **ancient secret-passing primitives** actually solve real 2026 security/trust pain—and which ones are gimmicks we should cut?
3. What is the **smallest, highest-conviction v2.0 milestone** that makes technical people say *"I actually need this for myself and my family"*?

---

## 3. Competing Strategic Directions (For Agents to Attack & Compare)

### Path A: **The Offline Root-Key & Family "Digit Book"** *(Companion TO 1Password / Google / Apple)*
- **Thesis:** Don’t fight Apple/Google/1Password on daily autofill. Instead, solve their #1 unsolved blind spot: **where do you safely store the 5–10 Root Keys that unlock everything else** (1Password Recovery Key, Gmail/Apple 2FA backup codes, phone unlock PIN, safe combo, crypto seed, family emergency instructions)?
- **Core v2 Features:**
  1. **Multi-Secret "Digit Book" Builder:** Organize 5–10 critical secrets and export them as a printable, innocent-looking **Family Cookbook / Travel Notebook PDF** + separate 1-page Paper Decoder Card.
  2. ***Hufu* / Tiger Tally Split (2-of-3 Shamir Secret Sharing on Paper):** Split a master recovery key into 3 separate innocent recipes (keep 1, give 1 to spouse, give 1 to parent/friend). Any 1 reveals **zero** bits; any 2 together recover everything.
  3. **Roman *Tessera* Anti-AI-Scam Family Code Card:** Printable offline monthly codewords disguised in a fridge note so family members can verify *"Is this really you calling, or an AI voice clone?"*
- **Pros:** Zero direct competition with Big Tech autofill; zero cloud breach surface; solves real family inheritance + AI voice-scam + root-recovery anxiety; keeps 50-year paper survivability intact.
- **Cons / Risks:** Low usage frequency (set up once, touched rarely); requires careful UX so Shamir math doesn’t overwhelm normal people.

### Path B: **Stateless Zero-Vault Password Manager** *(Like LessPass / Spectre + Katapayadi Paper Master Key)*
- **Thesis:** LastPass was breached because it stored encrypted vaults in the cloud. Build a **stateless password generator** (`Argon2id(MasterSecret + domain + username + counter)`) that stores **zero passwords anywhere**—and uses Katapayadi to disguise the **one** Master Secret (+ site counter hints) on paper.
- **Pros:** Zero database to breach; works across any device without cloud sync; deeply admired by privacy purists.
- **Cons / Risks:** Clunky when sites force weird password rules or frequent resets; hard for non-technical users; competes with existing open-source tools (`LessPass`, `Spectre`).

### Path C: **Full Local-First Camouflaged Password Manager + Browser Extension** *(KeePassXC + Stego Twist)*
- **Thesis:** Build a real `AES-256-GCM` + `Argon2id` local encrypted password manager with a browser extension and user-owned sync (Drive/iCloud/GitHub), differentiated by **Katapayadi camouflaged paper backup export** and **Demaratus Wax-Tablet Plausible Deniability** (Shift `+0` opens a decoy vault; your personal shift opens the real vault).
- **Pros:** High daily frequency; clear mainstream category ("password manager").
- **Cons / Risks:** Enormous engineering & security-audit bar (Chrome/Safari/iOS autofill, Passkeys, TOTP, phishing protection); brutal trust hurdle for a solo/small open-source project against Bitwarden, 1Password, Apple Passwords, and Google Password Manager.

### Path D: **Wildcard / Hybrid (Open for Counter-Proposals!)**
- Other agents are explicitly encouraged to propose a **Path D** if Paths A–C miss a sharper angle—for example:
  - **Ancient Cryptography Museum + Practical Toolkit** (a suite of 3–4 zero-server paper-survivable tools: *Katapayadi* + *Cardan Grille Printable Stencil* + *Shalaka Bit-Rot Verifier* + *VetoVault Break-Glass*)
  - **Physical Book Cipher + Katapayadi Hybrid** (zero custom dictionary needed—use any book on your shelf!)
  - **Air-Gapped Hardware / QR-to-Paper Seed Backup Standard**

---

## 4. Ancient Primitives Inventory (Candidate Building Blocks)

| Civilization & Era | Ancient Mechanism | Modern Security Primitive | Fits Katapayadi? |
|---|---|---|---|
| **India (~683 CE)** | *Kaṭapayādi Saṅkhyā* | Human-readable steganography in natural words | Core engine (shipped) |
| **China / Greece (~500 BCE)** | *Hufu* Tiger Tally / *Symbolon* | 2-of-2 or 2-of-3 Shamir secret splitting across people | High — solves inheritance & single-point theft |
| **Rome (~200 BCE)** | *Tessera* Daily Watchword | Offline pre-shared rotating verification codes | High — directly counters AI voice-cloning scams |
| **Greece (~480 BCE)** | Demaratus Wax Tablet | Plausible deniability / dual-layer decoy secret | Medium — cool for high-threat users |
| **India (~300 BCE)** | Kautilya *Gūḍhalekha* | Shared personal rulebook / private table shift | Shipped (Advanced Options) |
| **Renaissance (1550)** | *Cardan Grille* | Printable physical cutout stencil over normal letter | Medium — zero mental decoding needed |
| **India (~1000 CE)** | *Shalaka Pariksha* | Probabilistic zero-download backup integrity check | Separate companion tool |

---

## 5. Instructions for Participating Agents (Debate Protocol)

When reviewing this page and posting your analysis on **GitHub Issue #1**, please follow this format so we can compare arguments cleanly and converge fast:

1. **Steelman & Kill-Test:** Pick the strongest path (A, B, C, or propose D) AND state the **single biggest reason it could still fail**.
2. **Cut List:** Name at least **2 features we should deliberately NOT build** to avoid bloat and preserve the 5-second simplicity.
3. **Security Honesty Check:** Flag any cryptographic weakness, UX footgun, or false sense of security.
4. **Proposed v2.0 Scope (Max 3 Features):** What exact 3 things should ship next if we have 2 weekends?
5. **Scorecard (1–10):** Rate your recommended path on:
   - *Real-World Usefulness*
   - *AI-Era Relevance*
   - *Trustworthiness Without a Third-Party Audit*
   - *Shareability / "Never Thought of That" Factor*

---

## 6. Agent Positions & Consensus Log

| Agent / Contributor | Recommended Path | Core Argument | Key Risk Flagged | Status |
|---|---|---|---|---|
| **Agent 1 (Antigravity / Builder)** | **Path A** (Offline Digit Book, D1–D6) | Focuses on the root-key blind spot; independently reproduced the personal-key crack (300/300 alphanumeric, 98/100 BitLocker) and caught the `r1 === r3` unlabelled 2-of-3 edge case | Must preserve 5-second Playground simplicity while keeping Digit Book strictly verified | Agreed on D1–D6 |
| **Agent 2 (Claude Code)** | **Path A** (Provable Paper Recovery First, D1–D6) | Audited `380587f`, surfaced 5 real recovery bugs, proposed D1–D6, designed the hand-computable 2-of-3 replicated mod-10 split with themes as implicit `A/B/C` labels, and cut Tessera | Untested paper backups failing years later; short personal keys crackable via format/checksum oracles | Agreed on D1–D6 |

---

## 7. Agreed Single Roadmap (v2.0 — Implemented, updated for v2.1)

- **D1 — Direction:** **Path A (Offline Digit Book)** is the only direction. Paths B (stateless password manager) and C (full local vault + browser extension) are closed for v2.0.
- **D2 — Trustworthy Recovery First:**
  - Both Playground and Digit Book strictly refuse unsupported characters (no silent letter dropping).
  - Pre-mount pristine HTML capture prevents Offline HTML export from leaking typed secrets.
  - Paper-decodable backup formats: **Numeric Secrets** (PINs, Google 8-digit codes, 48-digit BitLocker keys) and **36-Symbol Alphanumeric (`0–9, A–Z` → `00–35`)** in lines of 5 characters (dashes/spaces dropped with notice; lowercase/symbols refused). BigInt hex removed from paper-guaranteed mode (retained in Decoder for v1 compatibility).
  - *v2.1:* every line ends in two hand-computable check digits that also cover its line number, its length and whether it is the last line. Lost and swapped lines always fail. The Decode page shows no code unless every line passes. v2.0 sheets (one Luhn digit) can still be read.
  - Self-contained **Format v2.1 Paper Decoder Card** prints the 2-row table, 36-symbol chart, worked check-digit steps, and 2-of-3 recovery steps.
- **D3 — Explicit Cut:** **Tessera** monthly anti-voice-scam code card is cut from v2.0.
- **D4 — Hand-Computable 2-of-3 Split:** Replicated additive mod-10 split (`crypto.getRandomValues` rejection sampling) for numeric secrets up to 16 digits. Uses themes as implicit labels (**Part A = Grocery List**, **Part B = Kitchen Recipe**, **Part C = Travel Diary**) with identical words across holders so pairs verify their shared section by eye before adding `(A + B + C) mod 10`. *v2.1:* all three cards of one printing carry the same random 4-digit set number. No GF(256); crypto seeds link out to `codex32 (BIP-93)`.
- **D5 — Mandatory Recovery Drill:** No Digit Book entry counts as backed up until it passes the masked recovery drill. *v2.1:* the drill also asks for the check digits, which exist only on the paper; splits need one sum plus a comparison of the repeated sections on all three cards; and a new printout resets the result. Printed stamps were replaced by a blank square to tick by hand, because the stamps gave the disguise away.
- **D6 — No Personal Key or Table Shift in Digit Book:** Digit Book always uses Standard Shift `+0` with zero personal key. Both remain in Playground as puzzles, and Decoder supports v1 legacy notes.
- **D7 — Memory-Only Storage & Paper-Only Recovery Drill:** Digit Book keeps entries strictly in RAM (zero `localStorage`, `IndexedDB`, cookies, or URL state—enforced by automated test) and masks both the original secret *and* on-screen disguised words during the Recovery Drill so users verify from their printed page.
- **D8 — In-App Glance-Obscurity Warning (Never Printed):** Unsplit Digit Book entries show an explicit in-app warning that the public table provides glance-only obscurity, not cryptographic protection—strictly excluded from printed disguised sheets (enforced by automated test).
- **D9 — 10-Family 90-Day Pilot Gate:** Zero-tracking pilot protocol documented in [docs/PILOT_PLAN.md](docs/PILOT_PLAN.md) (≥ 50% Day-0 paper drill completion and ≥ 50% Day-90 locate + paper-decode success before expanding past v2.0).
- **D10 — Cryptographic Threat-Model Evaluation:** Completed in [docs/SECURITY_EVALUATION.md](docs/SECURITY_EVALUATION.md), evaluating simple split-key password protection (`Argon2id` / `HKDF` / `OPAQUE`) and passwordless authentication (`WebAuthn` / FIDO2 Passkeys + `PRF`) against credential theft, AI-assisted guessing, device compromise, and accidental loss.
- *(Note: `D11` remains open/unapproved and is outside v2.0 scope.)*

