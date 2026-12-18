alter table public.products
  add column if not exists storage text,
  add column if not exists color text,
  add column if not exists variant_group text,
  add column if not exists use_cases text[];
