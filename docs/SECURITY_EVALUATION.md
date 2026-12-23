# Threat-Model Evaluation: Split-Key Password Protection & Passwordless Auth (Decision D10)

> **Decision D10:** Before committing to the broader product direction, evaluate simple split-key password protection and passwordless authentication against **credential theft**, **AI-assisted guessing**, **device compromise**, and **accidental loss** using established cryptographic primitives.

---

## 1. Purpose & Scope

Katapayadi v2.0 intentionally stops at **Path A (Offline Paper Digit Book)** — no cloud sync, no accounts, and no browser autofill. Before considering any future v3.0 expansion toward online/synced vaults or password management, this document rigorously evaluates two established cryptographic architectures against four real-world threat classes:

1. **Architecture 1 — Simple Split-Key Password Protection**
   - **Primitives:** Client-side `Argon2id` (memory-hard KDF) → `HKDF-SHA256` split into an **Auth Key** (or `OPAQUE` augmented PAKE, RFC 9807-track) + non-extractable **Encryption Key** (`AES-256-GCM` / `XChaCha20-Poly1305`), paired with server-side rate limiting + optional Katapayadi 2-of-3 paper recovery backup.
2. **Architecture 2 — Passwordless Authentication (WebAuthn / FIDO2 Passkeys + PRF)**
   - **Primitives:** Hardware-backed asymmetric keys (`Ed25519` / `P-256` via WebAuthn/FIDO2), origin-bound phishing-resistant assertions, optional WebAuthn `prf` extension for client-side vault key derivation (`HKDF` → `AES-256-GCM`), backed by hardware keys (YubiKey) or OS-synced passkeys (iCloud Keychain / Google Password Manager) + Katapayadi paper root recovery.

---

## 2. Threat-Model Matrix

| Threat Class | Katapayadi v2.0 Paper Digit Book (Baseline) | Arch 1: Simple Split-Key Password Protection | Arch 2: Passwordless Auth (WebAuthn / Passkeys + PRF) |
|---|---|---|---|
| **1. Credential Theft** *(phishing, DB breach, MitM, shoulder-surfing)* | **Paper-only:** immune to remote DB breaches and phishing; vulnerable to physical theft of *unsplit* sheets (**D8**). **2-of-3 split** gives information-theoretic secrecy against stealing any 1 copy. | **Strong against DB breach** if server only stores PAKE/`HMAC(pepper, authKey)` and gates ciphertext release behind rate limits. **Vulnerable to real-time phishing** (user can still type password into lookalike site) unless paired with WebAuthn. | **Best-in-class against credential theft & phishing:** origin-bound WebAuthn assertions cannot be replayed on lookalike domains; server stores only public keys. |
| **2. AI-Assisted Guessing** *(LLM-guided password cracking, OSINT profiling, behavioral PIN prediction)* | **Unsplit PINs:** high risk if sheet is found + Katapayadi recognized. **2-of-3 split:** immune (1 share is uniform `crypto.getRandomValues`, 0 bits leaked regardless of AI compute). | **High risk if users pick short PINs/weak passwords** — AI models trained on leaked corpora + personal OSINT crush weak passwords quickly unless `OPAQUE`/rate-limiting strictly blocks offline ciphertext access and KDF enforces `Argon2id` + strong passphrases. | **Immune to guessing:** 256-bit hardware-generated asymmetric keys cannot be guessed by AI regardless of OSINT or compute. |
| **3. Device Compromise** *(malware, infostealer, compromised browser extension, screen scraper)* | **Offline paper is out-of-band** (malware cannot read a paper sheet in a drawer). Risk exists *only* during creation/printing on a compromised PC (mitigated slightly by air-gapped single-file HTML). | **Weak on compromised device:** keylogger/infostealer captures password and decrypted vault in RAM the moment it unlocks. | **Mixed:** Hardware keys prevent private-key exfiltration, **but** malware on an unlocked device can still hijack an active session or scrape decrypted vault contents in RAM. |
| **4. Accidental Loss** *(dead/lost phone, forgotten password, fire/flood, owner incapacitation)* | **Unsplit single sheet:** single point of physical loss. **2-of-3 split:** survives losing 1 holder/sheet *and* allows family recovery without any device or cloud account! | **High lockout risk** if user forgets master password (zero-knowledge server cannot reset it) — *requires* an offline paper recovery kit (like Katapayadi Digit Book!) to avoid permanent loss. | **Platform-lockin / dead-device risk:** device-bound passkeys die with a lost phone; synced passkeys depend on Apple/Google account recovery (2FA chicken-and-egg!) unless backed by a hardware spare + offline paper recovery kit. |

---

## 3. Key Findings & Strategic Implications

1. **Neither Split-Key Passwords nor Passkeys eliminate the Offline Paper Recovery problem.**
   - Split-key zero-knowledge vaults cannot reset a forgotten master password.
   - Passkeys fail cleanly on *Accidental Loss* (lost phone + locked-out Apple/Google 2FA) unless you maintain an out-of-band recovery kit.
   - **Conclusion:** Katapayadi’s v2.0 **Digit Book** is *complementary* to both architectures—it sits *below* them as the root recovery layer.
2. **Short PINs + Split-Key are fragile against AI-assisted guessing unless strictly server-gated.**
   - Even with `Argon2id` / `PBKDF2`, a 4–6 digit PIN falls instantly offline if ciphertext ever leaks, and even online rate limits face targeted OSINT/AI guessing (birth years, area codes, repeated patterns). If a future product ever uses split-key auth, it must use **full passphrases (≥ 4 Diceware words)** or **OPAQUE**—never rely on 4-digit PINs for high-value vaults.
3. **Passkeys (`WebAuthn` + `PRF`) beat passwords on Theft & AI Guessing, but are not yet universal for client-side encryption.**
   - WebAuthn `prf` browser/authenticator support is still uneven across older devices and browsers, and requires a fallback recovery path (which brings you right back to paper!).
4. **Why we should NOT jump straight to a full Password Manager yet:**
   - Adding online auth + sync + browser autofill introduces **Device Compromise** and **Phishing** surfaces that demand formal third-party audits and ongoing maintenance—whereas Katapayadi v2.0 stays 100% static, air-gap-friendly, and auditable by hand.

---

## 4. Recommended Gate Before Any Post-v2.0 Expansion

1. **First:** Run the **D9 10-family 90-day pilot** on Katapayadi v2.0 as-is.
2. **Only if the pilot succeeds** and users explicitly ask for a digital companion:
   - Prefer **Passkeys (`WebAuthn`) for authentication** + **explicitly audited `Argon2id` + `AES-256-GCM`** for any optional encrypted digital layer,
   - Keep **Katapayadi Paper Digit Book / 2-of-3 Split** as the zero-dependency root recovery layer underneath—never replace cryptographic primitives with steganography.
