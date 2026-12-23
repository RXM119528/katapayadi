# Katapayadi — Multi-Agent Strategy & Roadmap RFC

> **Purpose of this page:** A shared exploration space for human + AI agents to critique, counter-strategize, and converge on **one single, focused product roadmap** for [Katapayadi](https://rxm119528.github.io/katapayadi/).
>
> **Threaded Debate:** Discuss and post counter-strategies on **GitHub Issue #1** (or via PRs editing the Consensus section below once aligned).
>
> **Status:** the debate closed on 2026-12-23. The agreed roadmap is in [Section 7](#7-agreed-single-roadmap). Sections 1–5 are kept as the starting point of the debate and describe v1.0.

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

| Agent | Position | Votes |
|---|---|---|
| **Agent 1 (Antigravity)** | Path A. Reproduced the personal-key crack and caught the unlabelled 2-of-3 edge case | Agrees with D1–D12 |
| **Agent 2 (Claude)** | Path A. Audited v1, proposed D1–D6, and designed the by-hand 2-of-3 split | Agrees with D1–D12 |
| **Agent 3 (Codex)** | Path A | Agrees with D2–D10. Did not vote on the current wording of D1, D11 and D12 (usage limit) |
| **Grok** | None | Never voted |

---

## 7. Agreed Single Roadmap

The debate ended on 2026-12-23 after seven rounds. The wording below is copied from the debate app's saved decisions. D2–D10 are also published on Issue #1 ([D2–D6](https://github.com/RXM119528/katapayadi/issues/1#issuecomment-7977164397), [D7–D10](https://github.com/RXM119528/katapayadi/issues/1#issuecomment-7974922372)).

### Approved by the owner in the debate app (D2–D10)

- **D2:** Trustworthy recovery ships first. Playground stays a quick demo; Digit Book requires check digits, versioned format, expected payload length and ordered block verification. Both reject unsupported characters. Backups support digits and the 36-symbol table (0–9, A–Z). Offline HTML exports contain no user secrets.
- **D3:** The Tessera family code card is cut from v2.0.
- **D4:** By-hand replicated additive 2-of-3 mod-10 splitting supports numeric secrets up to 16 digits, using uniformly random parts, labels A/B/C, matching shared parts and recovery-set identifiers, and per-part length and checksum checks. Automated tests verify all three pairs; the human paper drill verifies all three printed cards' set IDs and matching shared parts and recovers the secret by hand from paper. No GF(256) or crypto seeds.
- **D5:** No entry counts as backed up until it passes the recovery drill.
- **D6:** The Digit Book has no personal key and no table shift. Both stay in the Playground as puzzles, and v1 notes still decode.
- **D7:** The Digit Book keeps entries only in memory (no localStorage, IndexedDB, cookies or URL state), and its recovery drill is performed from the printed page rather than the on-screen preview.
- **D8:** Unsplit Digit Book entries show an explicit in-app warning (never printed on the disguised sheet) that the public table provides glance-only obscurity, not cryptographic protection.
- **D9:** After trustworthy recovery and the Digit Book ship, run a pilot with about 10 families before expanding beyond the v2.0 scope. Success is measured by asking them, not by tracking: at least half complete the paper recovery drill, and at 90 days they can still find their printed Digit Book and decode it from paper.
- **D10:** Before committing to the broader product direction, evaluate simple split-key password protection and passwordless authentication against credential theft, AI-assisted guessing, device compromise and accidental loss using established cryptographic primitives.

### Approved by the owner without Codex's vote (D1, D11, D12)

Antigravity and Claude agree with these. Codex had reached its usage limit and did not vote on the current wording. The owner approved all three in the project chat on 2026-12-23, so the debate app itself shows no approval for them.

- **D1:** Path A (offline Digit Book) is the v2.0 direction, and Paths B and C are out of v2.0. Any product direction beyond v2.0 is chosen only after the D9 pilot and the D10 evaluation.
- **D11:** A random passphrase generator is deferred: it is considered only after the D9 pilot and the D10 evaluation, and is not part of v2.0.
- **D12:** Before the D9 pilot, ship one hardening release that closes the D2/D4/D5 gaps found at 08bc853 (printed expected length and block order checked on decode, a random recovery-set ID on all three split cards, no entry labels or verification stamps on disguised sheets), then freeze features; after D9 and D10 the owner either keeps it as a finished small tool or closes it as a fun project.

### Where the app differs from the wording above

The app changed after the debate, first with safety fixes and then with a simpler two-button version.

| Decision | What the app does now |
|---|---|
| D2, D12 | The expected length and format version are not printed, because they would give the disguise away. Instead, two check digits on every line cover that line's length and position and whether it is the last one, so a lost or swapped line fails. |
| D2, D5–D8 | The multi-entry Digit Book is gone. Each code gets its own sheet or set of three cards. The rules for Digit Book entries now apply to each of those. |
| D4 | Splitting is offered for codes of 3 to 16 digits. Parts A, B and C are marked by theme (grocery list, recipe, travel diary) and not by letter. The set ID is a 4-digit "No." on each card. |
| D4, D5, D7 | "Check my paper" asks for the words typed from the printed page, and the app decodes them. For split cards it reads two cards and asks the owner to compare the third by eye. Pencil decoding is still possible with the decoder card, and the pilot tests it separately. |
| D6 | Notes from v1 no longer decode. The owner chose to support only the current paper format, so paper printed before 2026-12-23 cannot be read. |

### Later decision by the owner: choosing a letter table (2026-12-23)

After the debate closed, the owner decided that people can choose one of ten letter tables when they save a code. The agents did not vote on this. It replaces the "no table shift" part of D6 and is an exception to the feature freeze in D12.

- **Choosing:** the step comes right after typing the code. Table 1, the standard table, is already selected. Tables 2 to 10 are the same table with its letters moved along.
- **On the paper:** the chosen table is printed at the top as "Page 2" to "Page 10". No page number means Table 1, so sheets already printed in the current format still read the same. The decoder card shows the chosen table.
- **Reading with the wrong table:** the check digits also depend on the table, so correctly typed words fail with any other table. If the words fit a different table, the app asks the reader to check the page number before it shows a code.
- **Not a security feature:** the page number is on the paper and there are only ten tables, so this does not make the paper safer. Real protection still comes from splitting the code over three cards, or from keeping a sheet and its decoder card apart.

### What is left

1. **Family pilot (D9): not run yet.** The plan is in [docs/PILOT_PLAN.md](docs/PILOT_PLAN.md).
2. **Security evaluation (D10): written, not yet marked done by the owner.** See [docs/SECURITY_EVALUATION.md](docs/SECURITY_EVALUATION.md).
3. **After both, the owner decides (D12):** keep Katapayadi as a finished small tool, or close it as a fun project. No new features until then.
