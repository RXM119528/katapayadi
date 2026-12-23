# Katapayadi v2.0 — 10-Family Paper Recovery Pilot Plan (Decision D9)

> **Decision D9:** After trustworthy recovery and the Digit Book ship, run a pilot with about 10 families before expanding beyond the v2.0 scope. Success is measured by asking them, not by tracking: at least half complete the paper recovery drill, and at 90 days they can still find their printed Digit Book and decode it from paper.

---

## 1. Zero-Tracking Commitment

Katapayadi ships **zero analytics, zero telemetry, zero beacons, and zero network calls**. Pilot outcomes are measured strictly by asking participants directly (in person, by call, or by message)—never by logging their usage or secrets.

---

## 2. Participant Recruitment (~10 Families)

Aim for a realistic mix—not only software engineers:
- **4–5 non-technical family members** (parents, spouses, siblings)
- **3–4 moderately technical households** (use Apple/Google/1Password, have 2FA backup codes)
- **2–3 technical builders** (to test 36-symbol alphanumeric keys and 2-of-3 holder splits)

**Rule:** Never ask participants to share real secrets with the pilot organizer. Ask them to test with either a real low-stakes code they keep private (e.g., an 8-digit backup code or spare PIN) or a realistic synthetic code (e.g., `4829-1037` or `A3K9X-M2P7Q`).

---

## 3. Day-0 Session Protocol (~15 Minutes per Family)

1. Hand them the live URL (`https://rxm119528.github.io/katapayadi/`) or the offline single-file HTML (`katapayadi-offline.html`).
2. **Observe silently first** (no coaching for the first 3 minutes):
   - Can they get through **Save a code on paper** without confusion?
   - Do they understand the **in-app glance-obscurity warning** (D8) for unsplit notes?
3. **Print & Separate:**
   - Have them print. The **sheet** (or **three split cards**) and the **decoder card** come out together, on separate pages.
   - Ask them to store the sheet and the decoder card in **two separate physical places** (or hand split cards to two family members).
4. **Paper-Only Recovery Drill (D7):**
   - **Check my paper** opens after printing. Have them type the words back using *only* their printed pages and record whether they passed without help.
   - The app no longer asks for pencil decoding here, so also ask them to work out one code by hand with the decoder card.
5. **Log Day-0 Outcomes (No Secrets Recorded):**
   - Completed setup? (`Y/N`)
   - Completed Paper Recovery Drill unassisted? (`Y/N`)
   - Tested only numbers, letters and numbers, or split cards?
   - Top friction point or confusing word/instruction on the Paper Card.

---

## 4. Day-90 Check-In Protocol (~10 Minutes)

At **Day 90**, reach out and ask each family **four questions**:
1. **Retrieval:** Can you physically locate both your printed sheet (or two of the three cards) and your decoder card within 5 minutes? (`Y/N`)
2. **Zero-App Paper Decode:** Without opening the website, pick one entry and decode it with a pencil using only the printed decoder card (including the check digits). Did you recover the exact original code? (`Y/N`)
3. **Mental Model:** Do you still understand what this protects against (and what it does *not* protect against)? (`Y/N`)
4. **Keep or Drop:** Would you actually keep this updated for real family recovery keys? (`Y/N` + why)

---

## 5. Gate Criteria Before Expanding Beyond v2.0

| Metric | Pass Threshold | Result (Fill After Pilot) |
|---|---|---|
| Day-0 Paper Recovery Drill completion | **≥ 50%** (≥ 5 of 10 families) | *Pending* |
| Day-90 locate + paper-decode success | **≥ 50%** (≥ 5 of 10 families) | *Pending* |
| 36-Symbol Alphanumeric hand-decode pass rate | Track separately — if most fail, narrow v2.1 defaults to Digits-only | *Pending* |
| 2-of-3 Split pair-matching clarity | Zero silent wrong recoveries | *Pending* |

**Decision Rule:**
- If **both** pass thresholds are met → proceed to evaluate v3.0 candidates informed by [SECURITY_EVALUATION.md](SECURITY_EVALUATION.md) (D10).
- If **either** fails → fix paper ergonomics/card layout first; do **not** add new product scope on top of an unproven recovery loop.
