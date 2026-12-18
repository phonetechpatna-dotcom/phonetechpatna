alter table public.product_reviews
  add column title text check (char_length(title) <= 160),
  add column verified_purchase boolean not null default false;

create function public.get_product_review_page(
  requested_product_id bigint,
  review_sort text,
  review_offset integer,
  page_size integer
)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with page as (
    select id, title, rating, display_name, comment, photo_urls, verified_purchase, created_at,
      row_number() over (
        order by
          case when review_sort = 'helpful' then helpful_count end desc,
          case when review_sort = 'highest' then rating end desc,
          case when review_sort = 'lowest' then rating end asc,
          created_at desc, id desc
      ) as position
    from public.product_reviews
    where product_id = requested_product_id and published
      and nullif(btrim(comment), '') is not null
    order by position
    limit least(greatest(page_size, 1), 20)
    offset greatest(review_offset, 0)
  )
  select coalesce(jsonb_agg(to_jsonb(page) - 'position' order by position), '[]'::jsonb)
  from page;
$$;

revoke all on function public.get_product_review_page(bigint, text, integer, integer) from public, anon, authenticated;
grant execute on function public.get_product_review_page(bigint, text, integer, integer) to anon, authenticated;

create or replace function public.get_product_review_details(requested_product_id bigint, review_sort text)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with approved as (
    select id, created_at, pros, photo_urls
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
  )
  select public.get_product_review_summary(requested_product_id) || jsonb_build_object(
    'customer_summary', (select review_summary from public.products where id = requested_product_id and active),
    'pros', coalesce((select jsonb_agg(to_jsonb(highlights) order by count desc, label) from highlights), '[]'::jsonb),
    'photos', coalesce((select jsonb_agg(photo_url order by added_at desc, photo_url) from gallery), '[]'::jsonb),
    'reviews', public.get_product_review_page(requested_product_id, review_sort, 0, 5)
  );
$$;
