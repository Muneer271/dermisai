-- DERMAS AI — Complete Supabase SQL Schema
-- Run this entire file in Supabase SQL Editor before writing any application code.

-- Enable pgvector
create extension if not exists vector with schema extensions;

-- ─── USERS & PROFILES ───────────────────────────────────────────────────────

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  city text,
  skin_type text check (skin_type in ('oily', 'dry', 'combination', 'normal', 'sensitive')),
  hair_type text check (hair_type in ('straight', 'wavy', 'curly', 'coily')),
  skin_goals text[],
  hair_goals text[],
  known_allergies text[],
  ingredient_avoid text[],
  glow_coins integer default 0,
  subscription_tier text default 'free' check (subscription_tier in ('free', 'premium')),
  referral_code text unique,
  referred_by uuid references public.profiles(id),
  onboarding_complete boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ─── SKIN ANALYSIS ──────────────────────────────────────────────────────────

create table public.skin_analyses (
  id bigint primary key generated always as identity,
  user_id uuid references public.profiles(id) on delete cascade,
  image_url text not null,
  primary_condition text,
  secondary_conditions text[],
  severity text check (severity in ('mild', 'moderate', 'severe')),
  location_on_face text,
  skin_type_detected text,
  confidence_score integer,
  full_analysis_json jsonb,
  ai_notes text,
  user_embedding vector(384),
  climate_context jsonb,
  created_at timestamptz default now()
);

create index on public.skin_analyses using ivfflat (user_embedding vector_cosine_ops);
create index on public.skin_analyses (user_id, created_at desc);

-- ─── HAIR ANALYSIS ──────────────────────────────────────────────────────────

create table public.hair_analyses (
  id bigint primary key generated always as identity,
  user_id uuid references public.profiles(id) on delete cascade,
  image_url text not null,
  hair_type_detected text,
  damage_level text check (damage_level in ('none', 'mild', 'moderate', 'severe')),
  scalp_condition text,
  density text check (density in ('thin', 'medium', 'thick')),
  primary_concerns text[],
  full_analysis_json jsonb,
  ai_notes text,
  created_at timestamptz default now()
);

-- ─── ROUTINES ───────────────────────────────────────────────────────────────

create table public.routines (
  id bigint primary key generated always as identity,
  user_id uuid references public.profiles(id) on delete cascade,
  routine_type text check (routine_type in ('skin_am', 'skin_pm', 'hair_weekly', 'hair_monthly')),
  steps jsonb not null,
  climate_data jsonb,
  is_active boolean default true,
  generated_for_analysis_id bigint references public.skin_analyses(id),
  created_at timestamptz default now()
);

-- ─── PRODUCTS ───────────────────────────────────────────────────────────────

create table public.products (
  id bigint primary key generated always as identity,
  name text not null,
  brand text,
  category text,
  price integer,
  currency text default 'INR',
  ingredients text[],
  concerns text[],
  skin_types text[],
  hair_types text[],
  is_indian_brand boolean default false,
  is_budget_alternative boolean default false,
  barcode text,
  image_url text,
  affiliate_link_amazon text,
  affiliate_link_nykaa text,
  affiliate_link_purplle text,
  rating numeric(3,1),
  embedding vector(384),
  created_at timestamptz default now()
);

create index on public.products using ivfflat (embedding vector_cosine_ops);
create index on public.products using gin (ingredients);
create index on public.products using gin (concerns);

-- ─── INGREDIENT DATABASE ────────────────────────────────────────────────────

create table public.ingredients (
  id bigint primary key generated always as identity,
  inci_name text unique not null,
  common_name text,
  function text[],
  benefits text[],
  known_irritants text[],
  comedogenic_rating integer check (comedogenic_rating between 0 and 5),
  safe_for_skin_types text[],
  avoid_for_concerns text[],
  safety_score integer check (safety_score between 0 and 100)
);

-- ─── PROGRESS JOURNAL ───────────────────────────────────────────────────────

create table public.progress_entries (
  id bigint primary key generated always as identity,
  user_id uuid references public.profiles(id) on delete cascade,
  image_url text not null,
  analysis_id bigint references public.skin_analyses(id),
  week_number integer,
  ai_comparison_notes text,
  redness_delta numeric(5,2),
  acne_delta numeric(5,2),
  pigmentation_delta numeric(5,2),
  overall_score integer check (overall_score between 0 and 100),
  created_at timestamptz default now()
);

-- ─── FEEDBACK LOOP ──────────────────────────────────────────────────────────

create table public.product_feedback (
  id bigint primary key generated always as identity,
  user_id uuid references public.profiles(id) on delete cascade,
  product_id bigint references public.products(id),
  verdict text check (verdict in ('worked', 'neutral', 'did_not_work', 'broke_out')),
  routine_id bigint references public.routines(id),
  notes text,
  created_at timestamptz default now()
);

-- ─── CHAT SESSIONS ──────────────────────────────────────────────────────────

create table public.chat_sessions (
  id bigint primary key generated always as identity,
  user_id uuid references public.profiles(id) on delete cascade,
  messages jsonb default '[]',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ─── PRODUCT CLICKS (Analytics) ─────────────────────────────────────────────

create table public.product_clicks (
  id bigint primary key generated always as identity,
  user_id uuid references public.profiles(id) on delete cascade,
  product_id bigint references public.products(id),
  clicked_at timestamptz default now(),
  source text
);

-- ─── API USAGE TRACKING ─────────────────────────────────────────────────────

create table public.api_usage (
  id bigint primary key generated always as identity,
  user_id uuid references public.profiles(id) on delete cascade,
  endpoint text not null,
  calls_today integer default 1,
  last_called date default current_date,
  created_at timestamptz default now()
);

create unique index on public.api_usage (user_id, endpoint, last_called);

-- ─── HYBRID SEARCH FUNCTION ─────────────────────────────────────────────────

create or replace function match_products(
  query_embedding vector(384),
  query_text text,
  match_count int default 10,
  skin_type_filter text default null,
  concern_filter text[] default null,
  max_price int default null,
  budget_only boolean default false
)
returns setof products
language sql
as $$
with semantic as (
  select
    id,
    row_number() over (order by embedding <#> query_embedding) as rank_ix
  from products
  where
    (skin_type_filter is null or skin_types @> array[skin_type_filter])
    and (concern_filter is null or concerns @> concern_filter)
    and (max_price is null or price <= max_price)
    and (not budget_only or is_budget_alternative = true)
  limit match_count * 2
),
keyword as (
  select
    id,
    row_number() over (
      order by ts_rank_cd(
        to_tsvector('english', coalesce(name,'') || ' ' || coalesce(brand,'') || ' ' || array_to_string(coalesce(concerns, '{}'), ' ')),
        websearch_to_tsquery(query_text)
      ) desc
    ) as rank_ix
  from products
  where
    query_text != ''
    and to_tsvector('english', coalesce(name,'') || ' ' || coalesce(brand,'')) @@ websearch_to_tsquery(query_text)
  limit match_count * 2
)
select products.*
from semantic
full outer join keyword on semantic.id = keyword.id
join products on coalesce(semantic.id, keyword.id) = products.id
order by
  coalesce(1.0 / (50 + semantic.rank_ix), 0.0) * 1.0 +
  coalesce(1.0 / (50 + keyword.rank_ix), 0.0) * 0.5
  desc
limit match_count;
$$;

-- ─── DUPE SEARCH FUNCTION ───────────────────────────────────────────────────

create or replace function find_dupes(
  product_name text,
  max_price int default null,
  match_count int default 5
)
returns setof products
language sql
as $$
  select *
  from products
  where
    is_budget_alternative = true
    and (max_price is null or price <= max_price)
    and (
      concerns && (select concerns from products where name ilike '%' || product_name || '%' limit 1)
      or
      skin_types && (select skin_types from products where name ilike '%' || product_name || '%' limit 1)
    )
  order by price asc
  limit match_count;
$$;

-- ─── TRIGGER: Auto-create profile on signup ─────────────────────────────────

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  generated_code text;
begin
  generated_code := substring(md5(random()::text) from 1 for 8);
  insert into public.profiles (id, full_name, referral_code)
  values (new.id, new.raw_user_meta_data->>'full_name', generated_code);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ─── TRIGGER: Update updated_at on profile changes ──────────────────────────

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.handle_updated_at();

-- ─── ROW LEVEL SECURITY ─────────────────────────────────────────────────────

alter table public.profiles enable row level security;
alter table public.skin_analyses enable row level security;
alter table public.hair_analyses enable row level security;
alter table public.routines enable row level security;
alter table public.products enable row level security;
alter table public.ingredients enable row level security;
alter table public.progress_entries enable row level security;
alter table public.product_feedback enable row level security;
alter table public.chat_sessions enable row level security;
alter table public.product_clicks enable row level security;
alter table public.api_usage enable row level security;

create policy "Users can view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);

create policy "Users can view own skin analyses" on public.skin_analyses for select using (auth.uid() = user_id);
create policy "Users can insert own skin analyses" on public.skin_analyses for insert with check (auth.uid() = user_id);
create policy "Users can delete own skin analyses" on public.skin_analyses for delete using (auth.uid() = user_id);

create policy "Users can view own hair analyses" on public.hair_analyses for select using (auth.uid() = user_id);
create policy "Users can insert own hair analyses" on public.hair_analyses for insert with check (auth.uid() = user_id);

create policy "Users can view own routines" on public.routines for select using (auth.uid() = user_id);
create policy "Users can insert own routines" on public.routines for insert with check (auth.uid() = user_id);
create policy "Users can update own routines" on public.routines for update using (auth.uid() = user_id);

create policy "Anyone can view products" on public.products for select using (true);

create policy "Anyone can view ingredients" on public.ingredients for select using (true);

create policy "Users can view own progress entries" on public.progress_entries for select using (auth.uid() = user_id);
create policy "Users can insert own progress entries" on public.progress_entries for insert with check (auth.uid() = user_id);
create policy "Users can delete own progress entries" on public.progress_entries for delete using (auth.uid() = user_id);

create policy "Users can view own feedback" on public.product_feedback for select using (auth.uid() = user_id);
create policy "Users can insert own feedback" on public.product_feedback for insert with check (auth.uid() = user_id);

create policy "Users can view own chat sessions" on public.chat_sessions for select using (auth.uid() = user_id);
create policy "Users can insert own chat sessions" on public.chat_sessions for insert with check (auth.uid() = user_id);
create policy "Users can update own chat sessions" on public.chat_sessions for update using (auth.uid() = user_id);

create policy "Users can insert own product clicks" on public.product_clicks for insert with check (auth.uid() = user_id);

create policy "Users can view own API usage" on public.api_usage for select using (auth.uid() = user_id);
create policy "Users can insert own API usage" on public.api_usage for insert with check (auth.uid() = user_id);
create policy "Users can update own API usage" on public.api_usage for update using (auth.uid() = user_id);

-- ─── SEED DATA: Sample Ingredients ──────────────────────────────────────────

insert into public.ingredients (inci_name, common_name, function, benefits, comedogenic_rating, safe_for_skin_types, avoid_for_concerns, safety_score) values
('Niacinamide', 'Niacinamide (Vitamin B3)', array['skin-conditioning', 'antioxidant'], array['reduces pores', 'controls oil', 'brightens'], 0, array['oily', 'combination', 'normal', 'sensitive'], array[]::text[], 95),
('Salicylic Acid', 'Salicylic Acid (BHA)', array['exfoliant', 'anti-acne'], array['unclogs pores', 'reduces acne', 'smooths texture'], 0, array['oily', 'combination'], array['sensitive'], 85),
('Hyaluronic Acid', 'Hyaluronic Acid', array['humectant', 'moisturizing'], array['deep hydration', 'plumps skin', 'reduces fine lines'], 0, array['oily', 'dry', 'combination', 'normal', 'sensitive'], array[]::text[], 98),
('Retinol', 'Retinol (Vitamin A)', array['cell-communicating', 'anti-aging'], array['reduces wrinkles', 'boosts collagen', 'evens tone'], 0, array['normal', 'combination', 'oily'], array['sensitive', 'pregnancy'], 80),
('Benzoyl Peroxide', 'Benzoyl Peroxide', array['antimicrobial', 'anti-acne'], array['kills acne bacteria', 'reduces inflammation'], 0, array['oily', 'combination'], array['sensitive', 'dry'], 70),
('Alpha Arbutin', 'Alpha Arbutin', array['skin-lightening', 'antioxidant'], array['reduces hyperpigmentation', 'evens skin tone'], 0, array['oily', 'dry', 'combination', 'normal', 'sensitive'], array[]::text[], 92),
('Vitamin C', 'Ascorbic Acid', array['antioxidant', 'brightening'], array['brightens skin', 'fades dark spots', 'boosts collagen'], 0, array['oily', 'dry', 'combination', 'normal'], array['sensitive'], 88),
('Ceramides', 'Ceramide NP', array['barrier-repair', 'moisturizing'], array['strengthens skin barrier', 'locks in moisture'], 0, array['oily', 'dry', 'combination', 'normal', 'sensitive'], array[]::text[], 97),
('Glycerin', 'Glycerin', array['humectant', 'moisturizing'], array['draws moisture to skin', 'softens skin'], 0, array['oily', 'dry', 'combination', 'normal', 'sensitive'], array[]::text[], 99),
('Squalane', 'Squalane', array['emollient', 'moisturizing'], array['lightweight hydration', 'non-comedogenic'], 1, array['oily', 'dry', 'combination', 'normal', 'sensitive'], array[]::text[], 96),
('Coconut Oil', 'Cocos Nucifera Oil', array['emollient', 'moisturizing'], array['deep moisturizing'], 4, array['dry', 'normal'], array['oily', 'acne-prone'], 60),
('Isopropyl Myristate', 'Isopropyl Myristate', array['emollient', 'thickener'], array['smooth texture'], 5, array['dry'], array['oily', 'acne-prone'], 40),
('Alcohol Denat.', 'Denatured Alcohol', array['solvent', 'astringent'], array['quick drying', 'matte finish'], 0, array['oily'], array['dry', 'sensitive'], 35),
('Fragrance', 'Parfum (Fragrance)', array['fragrance'], array['pleasant scent'], 0, array['normal'], array['sensitive', 'acne-prone'], 30),
('Kojic Acid', 'Kojic Acid', array['skin-lightening'], array['reduces dark spots', 'treats melasma'], 0, array['oily', 'dry', 'combination', 'normal'], array['sensitive'], 82),
('Tranexamic Acid', 'Tranexamic Acid', array['skin-lightening', 'anti-inflammatory'], array['reduces melasma', 'fades post-acne marks'], 0, array['oily', 'dry', 'combination', 'normal', 'sensitive'], array[]::text[], 90),
('Peptides', 'Palmitoyl Pentapeptide-4', array['anti-aging', 'cell-communicating'], array['boosts collagen', 'reduces wrinkles'], 0, array['oily', 'dry', 'combination', 'normal', 'sensitive'], array[]::text[], 94),
('Zinc Oxide', 'Zinc Oxide', array['sunscreen', 'soothing'], array['broad-spectrum UV protection', 'calms irritation'], 0, array['oily', 'dry', 'combination', 'normal', 'sensitive'], array[]::text[], 98),
('Tea Tree Oil', 'Melaleuca Alternifolia Leaf Oil', array['antimicrobial', 'anti-inflammatory'], array['fights acne bacteria', 'reduces redness'], 0, array['oily', 'combination'], array['sensitive'], 72),
('AHA (Glycolic Acid)', 'Glycolic Acid', array['exfoliant', 'AHA'], array['removes dead skin', 'brightens', 'smooths texture'], 0, array['oily', 'combination', 'normal'], array['sensitive', 'active acne'], 78)
on conflict (inci_name) do nothing;

-- ─── SEED DATA: Sample Products ─────────────────────────────────────────────

insert into public.products (name, brand, category, price, ingredients, concerns, skin_types, is_indian_brand, is_budget_alternative, rating) values
('10% Niacinamide Face Serum', 'Minimalist', 'serum', 399, array['Niacinamide', 'Zinc PCA', 'Hyaluronic Acid'], array['acne', 'large pores', 'oil control'], array['oily', 'combination'], true, true, 4.3),
('Salicylic Acid + LHA Cleanser', 'Minimalist', 'cleanser', 299, array['Salicylic Acid', 'LHA', 'Glycerin'], array['acne', 'blackheads'], array['oily', 'combination'], true, true, 4.2),
('Vitamin C 10% Face Serum', 'Plum', 'serum', 549, array['Vitamin C', 'Hyaluronic Acid', 'Glycerin'], array['dullness', 'dark spots', 'uneven tone'], array['oily', 'dry', 'combination', 'normal'], true, true, 4.1),
('Acne Spot Corrector', 'Dot & Key', 'treatment', 349, array['Salicylic Acid', 'Tea Tree Oil', 'Niacinamide'], array['acne', 'active breakouts'], array['oily', 'combination'], true, true, 4.0),
('SPF 50 PA++++ Sunscreen Gel', 'Re''equil', 'sunscreen', 495, array['Zinc Oxide', 'Hyaluronic Acid'], array['sun protection', 'UV damage'], array['oily', 'combination', 'normal'], true, true, 4.4),
('Ceramide + Peptide Moisturizer', 'The Derma Co', 'moisturizer', 499, array['Ceramides', 'Peptides', 'Squalane', 'Glycerin'], array['dryness', 'barrier repair'], array['dry', 'normal', 'sensitive'], true, true, 4.2),
('1% Hyaluronic Acid Serum', 'The Ordinary', 'serum', 890, array['Hyaluronic Acid', 'Glycerin'], array['dehydration', 'fine lines'], array['oily', 'dry', 'combination', 'normal', 'sensitive'], false, false, 4.5),
('Retinol 0.025% Cream', 'The Ordinary', 'treatment', 1200, array['Retinol', 'Squalane'], array['wrinkles', 'fine lines', 'uneven tone'], array['normal', 'combination', 'oily'], false, false, 4.3),
('Alpha Arbutin 2% + HA Serum', 'The Ordinary', 'serum', 1100, array['Alpha Arbutin', 'Hyaluronic Acid'], array['hyperpigmentation', 'dark spots'], array['oily', 'dry', 'combination', 'normal'], false, false, 4.4),
('Glycolic Acid 7% Toning Solution', 'The Ordinary', 'toner', 1300, array['AHA (Glycolic Acid)', 'Ginseng', 'Aloe Vera'], array['dullness', 'uneven texture'], array['oily', 'combination', 'normal'], false, false, 4.2),
('Niacinamide 10% + Zinc 1% Serum', 'The Ordinary', 'serum', 950, array['Niacinamide', 'Zinc PCA'], array['acne', 'large pores', 'oil control'], array['oily', 'combination'], false, false, 4.5),
('Hydra Vizor SPF 30 Moisturizer', 'Supergoop!', 'sunscreen', 3200, array['Zinc Oxide', 'Hyaluronic Acid', 'Niacinamide'], array['sun protection', 'hydration'], array['oily', 'dry', 'combination', 'normal'], false, false, 4.1),
('Cica Cream Barrier Repair', 'Dr. Jart+', 'moisturizer', 2800, array['Ceramides', 'Centella Asiatica', 'Panthenol'], array['barrier repair', 'redness', 'sensitivity'], array['sensitive', 'dry'], false, false, 4.3),
('Rice Water Toner', 'Mamaearth', 'toner', 349, array['Rice Water', 'Niacinamide', 'Glycerin'], array['dullness', 'uneven tone'], array['oily', 'dry', 'combination', 'normal'], true, true, 3.9),
('Ubtan Face Wash', 'Mamaearth', 'cleanser', 249, array['Turmeric', 'Saffron', 'Glycerin'], array['dullness', 'tan removal'], array['oily', 'dry', 'combination', 'normal'], true, true, 3.8),
('Kojic Acid Face Serum', 'The Derma Co', 'serum', 549, array['Kojic Acid', 'Alpha Arbutin', 'Niacinamide'], array['hyperpigmentation', 'dark spots', 'melasma'], array['oily', 'dry', 'combination', 'normal'], true, true, 4.3),
('Tranexamic Acid Serum', 'Minimalist', 'serum', 499, array['Tranexamic Acid', 'Niacinamide', 'Kojic Acid'], array['melasma', 'post-acne marks', 'dark spots'], array['oily', 'dry', 'combination', 'normal', 'sensitive'], true, true, 4.4),
('Oil-Free Moisturizer', 'Neutrogena', 'moisturizer', 450, array['Hyaluronic Acid', 'Glycerin'], array['hydration', 'oil control'], array['oily', 'combination'], false, false, 4.0),
('Benzoyl Peroxide 2.5% Gel', 'Benzac AC', 'treatment', 280, array['Benzoyl Peroxide'], array['acne', 'active breakouts'], array['oily', 'combination'], true, true, 4.1),
('Coconut Hair Oil', 'Parachute', 'hair_oil', 199, array['Coconut Oil'], array['dryness', 'frizz'], array['straight', 'wavy', 'curly'], true, true, 4.0),
('Onion Hair Oil', 'Mamaearth', 'hair_oil', 349, array['Onion Oil', 'Coconut Oil', 'Almond Oil'], array['hair fall', 'dryness'], array['straight', 'wavy', 'curly', 'coily'], true, true, 3.9),
('Anti-Hair Fall Shampoo', 'Tresemme', 'shampoo', 399, array['Biotin', 'Keratin'], array['hair fall', 'weakness'], array['straight', 'wavy', 'curly'], false, false, 3.8),
('Keratin Smooth Conditioner', 'L''Oreal Paris', 'conditioner', 350, array['Keratin', 'Arginine'], array['frizz', 'dryness', 'damage'], array['straight', 'wavy', 'curly'], false, false, 3.9),
('Bhringraj Hair Oil', 'Indulekha', 'hair_oil', 450, array['Bhringraj Extract', 'Neem Oil', 'Coconut Oil'], array['hair fall', 'dandruff', 'thinning'], array['straight', 'wavy', 'curly', 'coily'], true, true, 4.2),
('Anti-Dandruff Shampoo', 'Head & Shoulders', 'shampoo', 299, array['Zinc Pyrithione', 'Menthol'], array['dandruff', 'itchy scalp'], array['straight', 'wavy', 'curly'], false, false, 4.0)
on conflict do nothing;
