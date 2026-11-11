-- Defense in depth: aggregate views are server-only (service role).
-- Application routes already use the service client; public keys must not SELECT these.

revoke all on table public.v_poll_accepted_counts from anon, authenticated;
revoke all on table public.v_choice_counts from anon, authenticated;
revoke all on table public.v_rating_counts from anon, authenticated;
