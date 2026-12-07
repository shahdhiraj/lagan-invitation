-- Lagan: Nepali wedding vendor marketplace — initial schema
-- Money is integer paisa. Dates are AD `date`; BS is computed in the app.

create extension if not exists postgis;
create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type user_role as enum ('couple', 'vendor', 'admin');
create type faith as enum ('hindu', 'buddhist', 'kirat', 'christian', 'muslim', 'neutral');
create type vendor_tier as enum ('free', 'verified', 'featured');
create type verification_status as enum ('unverified', 'pending', 'verified', 'rejected');
create type price_type as enum ('fixed', 'from', 'per_plate', 'per_hour');
create type slot as enum ('full_day', 'morning', 'evening');
create type availability_status as enum ('available', 'tentative', 'booked', 'blocked');
create type enquiry_status as enum ('new', 'replied', 'quoted', 'booked', 'declined', 'expired');
create type quote_status as enum ('sent', 'accepted', 'expired', 'withdrawn');
create type booking_status as enum ('pending_advance', 'confirmed', 'completed', 'cancelled', 'disputed');
create type payment_purpose as enum ('advance', 'listing_tier');
create type payment_provider as enum ('khalti', 'esewa', 'fonepay', 'paypal');
create type payment_status as enum ('initiated', 'verified', 'failed', 'refunded');
create type payout_status as enum ('pending', 'paid');
create type review_status as enum ('visible', 'hidden');
create type dispute_status as enum ('open', 'resolved');
create type report_status as enum ('open', 'actioned', 'dismissed');

-- ---------------------------------------------------------------------------
-- People
-- ---------------------------------------------------------------------------
create table profiles (
  user_id uuid primary key references auth.users on delete cascade,
  full_name text not null default '',
  phone text,
  roles user_role[] not null default '{couple}',
  preferred_locale text not null default 'en' check (preferred_locale in ('en', 'ne')),
  suspended boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where user_id = auth.uid() and 'admin' = any(roles) and not suspended);
$$;

-- ---------------------------------------------------------------------------
-- Reference data
-- ---------------------------------------------------------------------------
create table categories (
  slug text primary key,
  name_en text not null, name_ne text not null,
  plural_en text not null, plural_ne text not null,
  icon text not null,
  sort_order int not null default 0,
  price_unit price_type not null default 'from',
  attributes jsonb not null default '[]'   -- [{key,label_en,label_ne,type}]
);

create table cities (
  slug text primary key,
  name_en text not null, name_ne text not null,
  province text not null,
  lat double precision not null, lng double precision not null
);

create table lagan_dates (
  date date primary key,
  note_en text not null default '', note_ne text not null default ''
);

-- ---------------------------------------------------------------------------
-- Vendors
-- ---------------------------------------------------------------------------
create table vendors (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,80}$'),
  business_name_en text not null, business_name_ne text not null,
  category_slugs text[] not null check (cardinality(category_slugs) >= 1),
  city_slug text not null references cities,
  address_en text not null default '', address_ne text not null default '',
  location geography(point, 4326),
  lat double precision, lng double precision,
  service_area_city_slugs text[] not null default '{}',
  description_en text not null default '', description_ne text not null default '',
  faiths_served faith[] not null default '{hindu,buddhist,kirat,christian,muslim,neutral}',
  ceremonies_served text[] not null default '{}',
  languages text[] not null default '{ne,en}',
  price_from bigint not null check (price_from >= 0),
  price_to bigint not null check (price_to >= price_from),
  price_type price_type not null default 'from',
  attributes jsonb not null default '{}',
  tier vendor_tier not null default 'free',
  tier_expires_at timestamptz,
  verification_status verification_status not null default 'unverified',
  published boolean not null default false,
  rating_avg numeric(2,1) not null default 0,
  rating_count int not null default 0,
  response_time_hours int not null default 24,
  media_count int not null default 0,
  search_text text generated always as (lower(business_name_en || ' ' || business_name_ne)) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index vendors_city_idx on vendors (city_slug) where published;
create index vendors_categories_idx on vendors using gin (category_slugs);
create index vendors_service_area_idx on vendors using gin (service_area_city_slugs);
create index vendors_price_idx on vendors (price_from, price_to);
create index vendors_location_idx on vendors using gist (location);
create index vendors_search_trgm_idx on vendors using gin (search_text gin_trgm_ops);

create or replace function vendors_sync_location() returns trigger language plpgsql as $$
begin
  if new.lat is not null and new.lng is not null then
    new.location := st_setsrid(st_makepoint(new.lng, new.lat), 4326)::geography;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger vendors_sync_location before insert or update on vendors
  for each row execute function vendors_sync_location();

-- Contact details are kept apart so RLS can hide them until there is an enquiry.
create table vendor_contacts (
  vendor_id uuid primary key references vendors on delete cascade,
  phone text, whatsapp text, email text, website text,
  socials jsonb not null default '{}'
);

create table vendor_media (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references vendors on delete cascade,
  kind text not null check (kind in ('photo', 'video')),
  storage_path text not null, thumb_path text,
  caption_en text, caption_ne text,
  sort_order int not null default 0
);
create index vendor_media_vendor_idx on vendor_media (vendor_id, sort_order);

create table vendor_documents (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references vendors on delete cascade,
  kind text not null check (kind in ('pan', 'vat', 'company_reg', 'citizenship')),
  storage_path text not null,  -- private bucket, signed URLs only
  status verification_status not null default 'pending',
  reviewed_by uuid references auth.users,
  created_at timestamptz not null default now()
);

create table packages (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references vendors on delete cascade,
  name_en text not null, name_ne text not null,
  price bigint not null check (price >= 0),
  price_type price_type not null default 'fixed',
  inclusions_en text[] not null default '{}', inclusions_ne text[] not null default '{}',
  min_guests int, max_guests int,
  advance_percent int not null default 20 check (advance_percent between 0 and 100)
);
create index packages_vendor_idx on packages (vendor_id);

create table availability (
  vendor_id uuid not null references vendors on delete cascade,
  date date not null,
  slot slot not null default 'full_day',
  status availability_status not null,
  booking_id uuid,
  primary key (vendor_id, date, slot)   -- one status per vendor/date/slot: no double booking
);
create index availability_unavailable_idx on availability (date, vendor_id) where status in ('booked', 'blocked');

-- ---------------------------------------------------------------------------
-- Couples, enquiries, bookings
-- ---------------------------------------------------------------------------
create table weddings (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references auth.users on delete cascade,
  partner_one text not null default '', partner_two text not null default '',
  city_slug text references cities,
  guest_estimate int, budget_total bigint,
  ceremonies jsonb not null default '[]',  -- [{name_en,name_ne,date}]
  created_at timestamptz not null default now()
);

create table shortlists (
  couple_id uuid not null references auth.users on delete cascade,
  vendor_id uuid not null references vendors on delete cascade,
  note text,
  created_at timestamptz not null default now(),
  primary key (couple_id, vendor_id)
);

create table enquiries (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references auth.users on delete cascade,
  vendor_id uuid not null references vendors on delete cascade,
  wedding_id uuid references weddings on delete set null,
  package_id uuid references packages on delete set null,
  event_dates date[] not null default '{}',
  guest_count int, budget bigint,
  message text not null check (length(message) between 1 and 2000),
  status enquiry_status not null default 'new',
  created_at timestamptz not null default now()
);
create index enquiries_vendor_idx on enquiries (vendor_id, created_at desc);
create index enquiries_couple_idx on enquiries (couple_id, created_at desc);

create table messages (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references enquiries on delete cascade,
  sender_id uuid not null references auth.users,
  body text not null check (length(body) between 1 and 4000),
  attachment_path text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index messages_enquiry_idx on messages (enquiry_id, created_at);

create table quotes (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references enquiries on delete cascade,
  vendor_id uuid not null references vendors on delete cascade,
  line_items jsonb not null default '[]',
  total bigint not null check (total >= 0),
  advance_amount bigint not null check (advance_amount >= 0 and advance_amount <= total),
  valid_until date,
  status quote_status not null default 'sent',
  created_at timestamptz not null default now()
);

create table bookings (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null unique references quotes,
  couple_id uuid not null references auth.users,
  vendor_id uuid not null references vendors,
  event_dates date[] not null,
  total bigint not null, advance_amount bigint not null,
  status booking_status not null default 'pending_advance',
  cancellation_policy_snapshot jsonb not null default '{}',
  created_at timestamptz not null default now()
);
alter table availability add constraint availability_booking_fk foreign key (booking_id) references bookings on delete set null;

create table payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references bookings,
  vendor_id uuid references vendors,
  purpose payment_purpose not null,
  amount_npr bigint not null, amount_usd_cents bigint,
  provider payment_provider not null,
  status payment_status not null default 'initiated',
  provider_ref text,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, provider_ref)   -- idempotent callbacks
);

create table payouts (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references vendors,
  booking_ids uuid[] not null,
  gross bigint not null, commission bigint not null, net bigint not null,
  status payout_status not null default 'pending',
  reference text, paid_at timestamptz,
  created_by uuid references auth.users
);

create table reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid unique references bookings,   -- one per booking; null only for seed data
  couple_id uuid references auth.users,
  couple_name text not null,
  vendor_id uuid not null references vendors on delete cascade,
  rating int not null check (rating between 1 and 5),
  body text not null check (length(body) between 1 and 3000),
  body_lang text not null default 'en' check (body_lang in ('en', 'ne')),
  photos text[] not null default '{}',
  vendor_reply text,
  status review_status not null default 'visible',
  created_at timestamptz not null default now()
);
create index reviews_vendor_idx on reviews (vendor_id, created_at desc);

create table disputes (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings,
  opened_by uuid not null references auth.users,
  reason text not null,
  status dispute_status not null default 'open',
  resolution text, admin_id uuid references auth.users,
  created_at timestamptz not null default now()
);

create table reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users,
  target_type text not null check (target_type in ('vendor', 'review', 'message')),
  target_id uuid not null,
  reason text not null,
  status report_status not null default 'open',
  created_at timestamptz not null default now()
);

-- Server-side settings (commission %, tier prices). Never read prices from the client.
create table settings (
  key text primary key,
  value jsonb not null
);

-- ---------------------------------------------------------------------------
-- Public read views (security_invoker so RLS still applies)
-- ---------------------------------------------------------------------------
create view public_vendors with (security_invoker = true) as
  select id, slug, business_name_en, business_name_ne, category_slugs, city_slug,
         address_en, address_ne, lat, lng, service_area_city_slugs,
         description_en, description_ne, faiths_served, ceremonies_served, languages,
         price_from, price_to, price_type, attributes, tier, verification_status,
         rating_avg::float as rating_avg, rating_count, response_time_hours, media_count
  from vendors where published;

create view public_reviews with (security_invoker = true) as
  select id, vendor_id, couple_name, rating, body, body_lang, created_at::date as created_at, vendor_reply
  from reviews where status = 'visible';

-- ---------------------------------------------------------------------------
-- Search (mirrors src/lib/repo/local.ts)
-- ---------------------------------------------------------------------------
create or replace function search_vendors(
  p_q text default null, p_category text default null, p_city text default null,
  p_date date default null, p_min bigint default null, p_max bigint default null,
  p_guests int default null, p_faith faith default null, p_rating numeric default null,
  p_verified boolean default false, p_lat double precision default null, p_lng double precision default null,
  p_sort text default 'recommended', p_featured_only boolean default false,
  p_limit int default 12, p_offset int default 0
) returns table (
  id uuid, slug text, business_name_en text, business_name_ne text, category_slugs text[], city_slug text,
  address_en text, address_ne text, lat double precision, lng double precision, service_area_city_slugs text[],
  description_en text, description_ne text, faiths_served faith[], ceremonies_served text[], languages text[],
  price_from bigint, price_to bigint, price_type price_type, attributes jsonb, tier vendor_tier,
  verification_status verification_status, rating_avg float, rating_count int, response_time_hours int,
  media_count int, distance_km float, total_count bigint
) language sql stable security invoker set search_path = public as $$
  with origin as (
    select coalesce(
      case when p_lat is not null and p_lng is not null then st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography end,
      (select st_setsrid(st_makepoint(c.lng, c.lat), 4326)::geography from cities c where c.slug = p_city)
    ) as g
  ),
  hits as (
    select v.*,
           case when o.g is not null then round((st_distance(v.location, o.g) / 1000)::numeric, 1)::float end as dist,
           v.rating_avg::float * log(v.rating_count + 10) - v.response_time_hours * 0.02 as score
    from vendors v cross join origin o
    where v.published
      and (p_category is null or p_category = any(v.category_slugs))
      and (p_city is null or v.city_slug = p_city or p_city = any(v.service_area_city_slugs))
      and (p_date is null or not exists (
            select 1 from availability a
            where a.vendor_id = v.id and a.date = p_date and a.status in ('booked', 'blocked')))
      and (p_max is null or v.price_from <= p_max)
      and (p_min is null or v.price_to >= p_min)
      and (p_guests is null or not (v.attributes ? 'capacity') or (v.attributes->>'capacity')::int >= p_guests)
      and (p_faith is null or p_faith = any(v.faiths_served))
      and (p_rating is null or v.rating_avg >= p_rating)
      and (not p_verified or v.verification_status = 'verified')
      and (not p_featured_only or v.tier = 'featured')
      and (p_q is null or v.search_text like '%' || lower(p_q) || '%' or v.search_text % lower(p_q))
  )
  select h.id, h.slug, h.business_name_en, h.business_name_ne, h.category_slugs, h.city_slug,
         h.address_en, h.address_ne, h.lat, h.lng, h.service_area_city_slugs,
         h.description_en, h.description_ne, h.faiths_served, h.ceremonies_served, h.languages,
         h.price_from, h.price_to, h.price_type, h.attributes, h.tier,
         h.verification_status, h.rating_avg::float, h.rating_count, h.response_time_hours,
         h.media_count, h.dist, count(*) over () as total_count
  from hits h
  order by
    case when p_sort = 'price_asc' then h.price_from end asc,
    case when p_sort = 'price_desc' then h.price_from end desc,
    case when p_sort = 'rating' then h.rating_avg end desc,
    case when p_sort = 'distance' then h.dist end asc nulls last,
    case when p_sort = 'response' then h.response_time_hours end asc,
    case when p_city is not null and h.city_slug = p_city then 0 else 1 end,  -- based in the city first
    h.score desc
  limit least(p_limit, 50) offset p_offset;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table profiles enable row level security;
alter table categories enable row level security;
alter table cities enable row level security;
alter table lagan_dates enable row level security;
alter table vendors enable row level security;
alter table vendor_contacts enable row level security;
alter table vendor_media enable row level security;
alter table vendor_documents enable row level security;
alter table packages enable row level security;
alter table availability enable row level security;
alter table weddings enable row level security;
alter table shortlists enable row level security;
alter table enquiries enable row level security;
alter table messages enable row level security;
alter table quotes enable row level security;
alter table bookings enable row level security;
alter table payments enable row level security;
alter table payouts enable row level security;
alter table reviews enable row level security;
alter table disputes enable row level security;
alter table reports enable row level security;
alter table settings enable row level security;

-- helper: does the current user own this vendor?
create or replace function owns_vendor(v uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from vendors where id = v and owner_id = auth.uid());
$$;

-- profiles: you see and edit yourself; admins see all. Roles can't be self-escalated (column grant below).
create policy profiles_self_read on profiles for select using (user_id = auth.uid() or is_admin());
create policy profiles_self_insert on profiles for insert with check (user_id = auth.uid());
create policy profiles_self_update on profiles for update using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke update (roles, suspended) on profiles from authenticated;

-- reference data: public read, admin write
create policy categories_read on categories for select using (true);
create policy categories_admin on categories for all using (is_admin()) with check (is_admin());
create policy cities_read on cities for select using (true);
create policy cities_admin on cities for all using (is_admin()) with check (is_admin());
create policy lagan_read on lagan_dates for select using (true);
create policy lagan_admin on lagan_dates for all using (is_admin()) with check (is_admin());

-- vendors: published are public; owners manage their own; tier/verification/rating only change server-side
create policy vendors_public_read on vendors for select using (published or owner_id = auth.uid() or is_admin());
create policy vendors_owner_insert on vendors for insert with check (owner_id = auth.uid());
create policy vendors_owner_update on vendors for update using (owner_id = auth.uid() or is_admin()) with check (owner_id = auth.uid() or is_admin());
revoke update (tier, tier_expires_at, verification_status, rating_avg, rating_count, response_time_hours) on vendors from authenticated;
revoke insert (tier, tier_expires_at, verification_status, rating_avg, rating_count, response_time_hours) on vendors from authenticated;

-- vendor contacts: owner, admin, or a couple who has sent this vendor an enquiry
create policy contacts_read on vendor_contacts for select using (
  owns_vendor(vendor_id) or is_admin()
  or exists (select 1 from enquiries e where e.vendor_id = vendor_contacts.vendor_id and e.couple_id = auth.uid())
);
create policy contacts_owner_write on vendor_contacts for all using (owns_vendor(vendor_id)) with check (owns_vendor(vendor_id));

-- media & packages: public when the vendor is published
create policy media_read on vendor_media for select using (
  exists (select 1 from vendors v where v.id = vendor_id and v.published) or owns_vendor(vendor_id) or is_admin());
create policy media_owner_write on vendor_media for all using (owns_vendor(vendor_id)) with check (owns_vendor(vendor_id));
create policy packages_read on packages for select using (
  exists (select 1 from vendors v where v.id = vendor_id and v.published) or owns_vendor(vendor_id) or is_admin());
create policy packages_owner_write on packages for all using (owns_vendor(vendor_id)) with check (owns_vendor(vendor_id));

-- documents: owner uploads, only admin and owner read
create policy documents_read on vendor_documents for select using (owns_vendor(vendor_id) or is_admin());
create policy documents_owner_insert on vendor_documents for insert with check (owns_vendor(vendor_id) and status = 'pending');
create policy documents_admin_update on vendor_documents for update using (is_admin()) with check (is_admin());

-- availability: public read; owner can set available/tentative/blocked. 'booked' rows are written only by
-- the booking server route (service role) inside the payment-verification transaction.
create policy availability_read on availability for select using (true);
create policy availability_owner_insert on availability for insert with check (owns_vendor(vendor_id) and status <> 'booked');
create policy availability_owner_update on availability for update
  using (owns_vendor(vendor_id) and status <> 'booked') with check (owns_vendor(vendor_id) and status <> 'booked');
create policy availability_owner_delete on availability for delete using (owns_vendor(vendor_id) and status <> 'booked');

-- couple-owned rows
create policy weddings_own on weddings for all using (couple_id = auth.uid()) with check (couple_id = auth.uid());
create policy shortlists_own on shortlists for all using (couple_id = auth.uid()) with check (couple_id = auth.uid());

-- enquiries: couple creates; couple and vendor owner read; vendor updates status
create policy enquiries_read on enquiries for select using (couple_id = auth.uid() or owns_vendor(vendor_id) or is_admin());
create policy enquiries_insert on enquiries for insert with check (couple_id = auth.uid() and status = 'new');
create policy enquiries_vendor_update on enquiries for update using (owns_vendor(vendor_id)) with check (owns_vendor(vendor_id));

-- messages: participants of the enquiry only
create or replace function in_enquiry(e uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from enquiries q where q.id = e and (q.couple_id = auth.uid() or owns_vendor(q.vendor_id)));
$$;
create policy messages_read on messages for select using (in_enquiry(enquiry_id) or is_admin());
create policy messages_insert on messages for insert with check (sender_id = auth.uid() and in_enquiry(enquiry_id));

-- quotes: vendor writes, both read
create policy quotes_read on quotes for select using (in_enquiry(enquiry_id) or is_admin());
create policy quotes_vendor_write on quotes for insert with check (owns_vendor(vendor_id) and in_enquiry(enquiry_id));
create policy quotes_vendor_update on quotes for update using (owns_vendor(vendor_id)) with check (owns_vendor(vendor_id));

-- bookings, payments, payouts: read-only to participants; written by server routes with the service role
create policy bookings_read on bookings for select using (couple_id = auth.uid() or owns_vendor(vendor_id) or is_admin());
create policy payments_read on payments for select using (
  is_admin() or owns_vendor(vendor_id)
  or exists (select 1 from bookings b where b.id = booking_id and (b.couple_id = auth.uid() or owns_vendor(b.vendor_id))));
create policy payouts_read on payouts for select using (owns_vendor(vendor_id) or is_admin());

-- reviews: public when visible; only the couple of a completed booking can insert; vendor can reply
create policy reviews_read on reviews for select using (status = 'visible' or couple_id = auth.uid() or owns_vendor(vendor_id) or is_admin());
create policy reviews_insert on reviews for insert with check (
  couple_id = auth.uid()
  and exists (select 1 from bookings b where b.id = booking_id and b.couple_id = auth.uid() and b.status = 'completed' and b.vendor_id = reviews.vendor_id));
create policy reviews_vendor_reply on reviews for update using (owns_vendor(vendor_id) or is_admin()) with check (owns_vendor(vendor_id) or is_admin());

-- disputes & reports
create policy disputes_read on disputes for select using (
  opened_by = auth.uid() or is_admin()
  or exists (select 1 from bookings b where b.id = booking_id and (b.couple_id = auth.uid() or owns_vendor(b.vendor_id))));
create policy disputes_insert on disputes for insert with check (
  opened_by = auth.uid()
  and exists (select 1 from bookings b where b.id = booking_id and (b.couple_id = auth.uid() or owns_vendor(b.vendor_id))));
create policy disputes_admin on disputes for update using (is_admin()) with check (is_admin());
create policy reports_insert on reports for insert with check (reporter_id = auth.uid());
create policy reports_admin on reports for select using (is_admin());

-- settings: admin only (server routes use the service role)
create policy settings_admin on settings for all using (is_admin()) with check (is_admin());

-- ---------------------------------------------------------------------------
-- Rate limits for public-facing inserts (enquiries, messages)
-- ---------------------------------------------------------------------------
create or replace function enforce_rate_limit() returns trigger language plpgsql security definer set search_path = public as $$
declare recent int;
begin
  if tg_table_name = 'enquiries' then
    select count(*) into recent from enquiries where couple_id = new.couple_id and created_at > now() - interval '1 hour';
    if recent >= 15 then raise exception 'rate_limited: too many enquiries, try again later'; end if;
  elsif tg_table_name = 'messages' then
    select count(*) into recent from messages where sender_id = new.sender_id and created_at > now() - interval '1 minute';
    if recent >= 20 then raise exception 'rate_limited: too many messages, slow down'; end if;
  end if;
  return new;
end $$;
create trigger enquiries_rate_limit before insert on enquiries for each row execute function enforce_rate_limit();
create trigger messages_rate_limit before insert on messages for each row execute function enforce_rate_limit();

-- ---------------------------------------------------------------------------
-- Grants for the API roles
-- ---------------------------------------------------------------------------
grant select on public_vendors, public_reviews to anon, authenticated;
grant execute on function search_vendors to anon, authenticated;
