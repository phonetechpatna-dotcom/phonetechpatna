alter table public.products
  add column review_summary text check (char_length(review_summary) <= 1500);

alter table public.product_reviews
  add column pros text[] not null default '{}' check (cardinality(pros) <= 8),
  add column photo_urls text[] not null default '{}' check (cardinality(photo_urls) <= 6),
  add column helpful_count integer not null default 0 check (helpful_count >= 0);

create function public.get_product_review_details(requested_product_id bigint, review_sort text)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with approved as (
    select id, rating, display_name, comment, created_at, pros, photo_urls, helpful_count
    from public.product_reviews
    where product_id = requested_product_id and published
  ),
  highlights as (
    select left(btrim(pro), 80) as label, count(distinct approved.id) as count
    from approved
    cross join lateral unnest(approved.pros) as tags(pro)
    where nullif(btrim(pro), '') is not null
    group by left(btrim(pro), 80)
    order by count desc, label
    limit 6
  ),
  gallery as (
    select photo_url, max(created_at) as added_at
    from approved
    cross join lateral unnest(approved.photo_urls) as photos(photo_url)
    where photo_url like 'https://%'
    group by photo_url
    order by added_at desc, photo_url
    limit 24
  ),
  ordered_reviews as (
    select id, rating, display_name, comment,
      row_number() over (
        order by
          case when review_sort = 'helpful' then helpful_count end desc,
          case when review_sort = 'highest' then rating end desc,
          case when review_sort = 'lowest' then rating end asc,
          created_at desc, id desc
      ) as position
    from approved
    where nullif(btrim(comment), '') is not null
  )
  select public.get_product_review_summary(requested_product_id) || jsonb_build_object(
    'customer_summary', (select review_summary from public.products where id = requested_product_id and active),
    'pros', coalesce((select jsonb_agg(to_jsonb(highlights) order by count desc, label) from highlights), '[]'::jsonb),
    'photos', coalesce((select jsonb_agg(photo_url order by added_at desc, photo_url) from gallery), '[]'::jsonb),
    'reviews', coalesce((
      select jsonb_agg(to_jsonb(ordered_reviews) - 'position' order by position)
      from ordered_reviews where position <= 5
    ), '[]'::jsonb)
  );
$$;

revoke all on function public.get_product_review_details(bigint, text) from public, anon, authenticated;
grant execute on function public.get_product_review_details(bigint, text) to anon, authenticated;
