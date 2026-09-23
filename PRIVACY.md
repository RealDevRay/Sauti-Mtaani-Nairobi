# PRIVACY.md

Controller: **Office of the Nairobi Woman Representative** (Hon. Esther Passaris, NGAAF Patron, Nairobi County). Configurable via `NEXT_PUBLIC_CONTROLLER_NAME` / `NEXT_PUBLIC_CONTROLLER_CONTACT`. ODPC number via `NEXT_PUBLIC_ODPC_NUMBER` — the footer never asserts "Registered with the ODPC" unless a number is configured.

## Collected
- Ward (+ constituency snapshot), age band, gender, optional first name.
- Poll answers (choices, 1–5 ratings, open text ≤500 chars).
- Consent version + timestamp.
- One-way salted digests: `SHA-256(normalized_ip + IP_HASH_SALT)`, `SHA-256(coarse_signal + FINGERPRINT_HASH_SALT)`.

## Never collected
Surname, national ID/passport, telephone, email, exact address, GPS, raw IP, raw fingerprint components.

## Purposes
Understand resident priorities; improve programmes/services. Voluntary. **No effect on bursaries, NGAAF, services, opportunities or benefits.**

## Consent
Blocking, pre-registration, unchecked checkbox + "I agree". Immutable published versions (`consent_versions`); material changes create a new version. Current: `v1`.

## Retention & deletion
Default 24 months (`app_settings.retention_months`). `Delete My Data` creates a `deletion_requests` row from the local voter UUID without a public directory; admins process it (responses → submissions → voter deleted) with an audit entry.

## Aggregation & suppression
Public results show counts/percentages/distributions, demographic breakdowns and reviewed themes only — visible from the very first vote (minimum cell 1, pilot decision; migration 007). Minimum cell enforced at the API boundary (`lib/aggregates.ts`). Raw open text never public.

## Text review
Editor+ staff see poll/question/text/review-state/themes — never identity columns. No inference of affiliation, voting intent, ethnicity, religion or other sensitive attributes.
