-- Sauti Mtaani Nairobi — migration 009: drop unique constraint on (poll_id, browser_digest)
--
-- Background:
-- The browser signal is intentionally coarse (uaFamily, screenClass, timezone, language)
-- for privacy reasons. However, because tens of thousands of Nairobi smartphone users share
-- the identical profile ("chrome|small|Africa/Nairobi|en-us"), the UNIQUE(poll_id, browser_digest)
-- constraint was incorrectly blocking every other mobile resident from voting once the first vote
-- in that browser category was cast.
--
-- Repeat voting prevention is securely enforced by:
-- 1. UNIQUE(poll_id, voter_id) (one vote per registered resident/browser)
-- 2. Client-side and server-side receipts (smn_receipt_<poll_id>)
-- 3. HttpOnly smn_voter cookie
--
-- browser_digest is preserved as an indexed telemetry column for anomaly auditing.

alter table public.poll_submissions
  drop constraint if exists poll_submissions_poll_id_browser_digest_key;

-- Also raise default IP rate limit in app_settings so mobile Carrier-Grade NAT (CGNAT)
-- pools on Safaricom / Airtel do not get throttled after only 10 votes across an entire gateway.
update public.app_settings
  set value = '500'
  where key = 'rate_limit_max_per_hour';
