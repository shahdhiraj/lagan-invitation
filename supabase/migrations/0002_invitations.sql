-- Lagan: online wedding invitations and guest replies (RSVPs).
-- Run after 0001_init.sql.
--
-- Access model
--  * Guests are anonymous. They read a published invitation through `public_invitations`
--    (which leaves out the host key hash) and reply through `submit_rsvp()`.
--  * The couple owns the invitation (owner_id) and reads replies through RLS once signed in.
--  * Until accounts ship, the couple can also read replies with the secret host link:
--    `invitation_replies(slug, key)` compares sha256(key) with host_key_hash.

create table invitations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users on delete cascade,
  wedding_id uuid references weddings on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,59}$'),
  design text not null default 'dhoka' check (design in ('dhoka')),
  partner_one_en text not null, partner_one_ne text not null,
  partner_two_en text not null, partner_two_ne text not null,
  hosts_en text not null default '', hosts_ne text not null default '',
  message_en text not null default '' check (length(message_en) <= 1000),
  message_ne text not null default '' check (length(message_ne) <= 1000),
  -- [{key, date, time, venue_en, venue_ne, address_en, address_ne, lat, lng, vendor_slug?}]
  ceremonies jsonb not null default '[]' check (jsonb_typeof(ceremonies) = 'array'),
  main_ceremony text not null default 'wedding',
  rsvp_by date,
  host_key_hash text not null check (host_key_hash ~ '^[0-9a-f]{64}$'),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index invitations_owner_idx on invitations (owner_id);

create table invitation_rsvps (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references invitations on delete cascade,
  guest_name text not null check (length(btrim(guest_name)) between 1 and 80),
  phone text not null default '' check (length(phone) <= 20),
  attending boolean not null,
  guests int not null check (guests between 0 and 20),
  ceremonies text[] not null default '{}',
  message text not null default '' check (length(message) <= 500),
  created_at timestamptz not null default now()
);
create index invitation_rsvps_inv_idx on invitation_rsvps (invitation_id, created_at desc);

alter table invitations enable row level security;
alter table invitation_rsvps enable row level security;

-- Owners manage their own invitations; admins see all. Anonymous guests have no table access.
create policy invitations_owner_all on invitations for all
  using (owner_id = auth.uid() or is_admin())
  with check (owner_id = auth.uid() or is_admin());
create policy rsvps_owner_read on invitation_rsvps for select using (
  exists (select 1 from invitations i where i.id = invitation_id and (i.owner_id = auth.uid() or is_admin()))
);
create policy rsvps_owner_delete on invitation_rsvps for delete using (
  exists (select 1 from invitations i where i.id = invitation_id and (i.owner_id = auth.uid() or is_admin()))
);

-- Public view: published invitations without owner or host key columns.
create view public_invitations with (security_barrier) as
  select id, slug, design, partner_one_en, partner_one_ne, partner_two_en, partner_two_ne,
         hosts_en, hosts_ne, message_en, message_ne, ceremonies, main_ceremony, rsvp_by
  from invitations
  where published;

-- Guests reply here. Checks the invitation is published and still open, and rate-limits per invitation.
create or replace function submit_rsvp(
  p_slug text, p_guest_name text, p_phone text, p_attending boolean,
  p_guests int, p_ceremonies text[], p_message text
) returns void
language plpgsql security definer set search_path = public as $$
declare inv invitations; recent int;
begin
  select * into inv from invitations where slug = p_slug and published;
  if not found then raise exception 'not_found'; end if;
  if inv.rsvp_by is not null and (now() at time zone 'Asia/Kathmandu')::date > inv.rsvp_by then
    raise exception 'closed: replies are closed';
  end if;
  select count(*) into recent from invitation_rsvps
    where invitation_id = inv.id and created_at > now() - interval '1 minute';
  if recent >= 30 then raise exception 'rate_limited: too many replies, try again shortly'; end if;

  insert into invitation_rsvps (invitation_id, guest_name, phone, attending, guests, ceremonies, message)
  values (
    inv.id, btrim(p_guest_name), coalesce(p_phone, ''), p_attending,
    case when p_attending then greatest(1, least(p_guests, 20)) else 0 end,
    case when p_attending then
      coalesce((select array_agg(c) from unnest(p_ceremonies) c
                where c in (select x->>'key' from jsonb_array_elements(inv.ceremonies) x)), '{}')
    else '{}' end,
    coalesce(p_message, '')
  );
end $$;

-- Host link: returns replies only when sha256(p_key) matches.
create or replace function invitation_replies(p_slug text, p_key text)
returns setof invitation_rsvps
language plpgsql stable security definer set search_path = public as $$
declare inv invitations;
begin
  select * into inv from invitations where slug = p_slug;
  if not found or inv.host_key_hash <> encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex') then
    raise exception 'invalid_key';
  end if;
  return query select * from invitation_rsvps where invitation_id = inv.id order by created_at desc;
end $$;

revoke all on function submit_rsvp(text, text, text, boolean, int, text[], text) from public;
revoke all on function invitation_replies(text, text) from public;
grant select on public_invitations to anon, authenticated;
grant execute on function submit_rsvp(text, text, text, boolean, int, text[], text) to anon, authenticated;
grant execute on function invitation_replies(text, text) to anon, authenticated;
