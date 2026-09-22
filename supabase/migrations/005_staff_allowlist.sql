-- Staff email allowlist: only these addresses can ever hold a staff role.
-- A magic-link sign-in from any other address ends at "Not authorized" with
-- zero data access (every admin page/route re-checks the role server-side).
-- The first address must be inserted by a database owner (Supabase SQL editor);
-- after that, admins manage the list from /admin/settings.
create table if not exists public.staff_allowlist (
  email text primary key,
  role text not null check (role in ('viewer', 'editor', 'admin')),
  user_id uuid,
  added_by uuid,
  created_at timestamptz not null default now()
);
create unique index if not exists idx_staff_allowlist_email_lower on public.staff_allowlist (lower(email));
alter table public.staff_allowlist enable row level security;
-- No client policies: service-role server layer only, like every other staff table.
