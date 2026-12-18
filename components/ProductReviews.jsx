import { useEffect, useRef, useState } from 'react';
import { BadgeCheck, Star } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import ReviewMedia from './ReviewMedia';

const stars = [5, 4, 3, 2, 1];
const visiblePageSize = 2;
const requestPageSize = 5;
const reviewDateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' });
const demoReviews = {
  1: {
    breakdown: { 5: 6, 4: 2, 3: 1 },
    review_count: 3,
    pros: [{ label: 'Matched the listed condition', count: 2 }, { label: 'Easy setup', count: 1 }],
    photos: ['/devices/phone.svg'],
    customer_summary: 'In these example reviews, the phone matched the listed grade. One reviewer mentions an easy setup, and the other describes minor marks consistent with the grade.',
    reviews: [
      { id: 101, title: 'Easy setup', created_at: '2026-09-15', rating: 5, helpful_count: 4, comment: 'The phone matched the listed condition and was easy to set up.', photo_urls: ['/devices/phone.svg'] },
      { id: 102, title: 'Condition matched the listing', created_at: '2026-08-21', rating: 4, helpful_count: 1, comment: 'The small marks were in line with what I expected from the grade.' },
      { id: 103, title: 'Battery life', created_at: '2026-08-10', rating: 3, helpful_count: 0, comment: 'Setup went well. I charge it more often than I expected.' },
    ],
  },
  3: {
    breakdown: { 5: 4, 4: 3, 3: 1, 2: 1 },
    review_count: 3,
    pros: [{ label: 'Good for office work', count: 1 }, { label: 'Ready to use', count: 1 }],
    photos: ['/devices/laptop.svg'],
    customer_summary: 'Example reviewers mention that the laptop was ready to use for daily office work. They also describe visible marks on the lid and differing battery life expectations.',
    reviews: [
      { id: 301, title: 'Ready for office work', created_at: '2026-09-12', rating: 5, helpful_count: 2, comment: 'The laptop was ready to use and handled my daily office work well.', photo_urls: ['/devices/laptop.svg'] },
      { id: 302, title: 'Wear matched the grade', created_at: '2026-08-27', rating: 4, helpful_count: 4, comment: 'There were some marks on the lid, as expected for the listed condition.' },
      { id: 303, title: 'Battery life', created_at: '2026-08-03', rating: 2, helpful_count: 1, comment: 'The battery lasted less time than I expected.' },
    ],
  },
};

const sortOptions = [
  ['newest', 'Most recent'],
  ['helpful', 'Most helpful'],
  ['highest', 'Highest rating'],
  ['lowest', 'Lowest rating'],
];

const sentimentRows = [
  { label: 'Positive', ratings: [5, 4], color: 'bg-emerald-600' },
  { label: 'Neutral', ratings: [3], color: 'bg-zinc-500' },
  { label: 'Negative', ratings: [2, 1], color: 'bg-red-500' },
];

function publicPhotos(urls = []) {
  return Array.from(new Set(urls)).filter((url) => {
    if (!supabase) return Boolean(url);
    try {
      return new URL(url).protocol === 'https:';
    } catch {
      return false;
    }
  });
}

function RatingStars({ rating, size = 16 }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} className="relative" aria-hidden="true">
          <Star size={size} className="fill-zinc-200 text-zinc-200" />
          <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${Math.min(1, Math.max(0, rating - star + 1)) * 100}%` }}>
            <Star size={size} className="fill-brand text-brand" />
          </span>
        </span>
      ))}
    </span>
  );
}

function ReviewCard({ review, focusRef }) {
  const date = review.created_at ? new Date(review.created_at) : null;
  const hasDate = date && !Number.isNaN(date.getTime());
  return (
    <li ref={focusRef} tabIndex={-1} className="scroll-mt-20 scroll-mb-24 py-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand sm:py-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h4 className="min-w-0 max-w-full break-words text-base font-black">{review.title || 'Customer review'}</h4>
        {hasDate && <time dateTime={review.created_at} className="shrink-0 text-xs text-zinc-600">{reviewDateFormat.format(date)}</time>}
      </div>
      <div className="mt-1">
        <RatingStars rating={review.rating} />
      </div>
      <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-zinc-700">{review.comment}</p>
      <ReviewMedia photos={publicPhotos(review.photo_urls)} demo={!supabase} inline />
      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <span className="min-w-0 break-words font-bold">{review.display_name || (supabase ? 'Customer' : 'Example reviewer')}</span>
        {review.verified_purchase && (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-800">
            <BadgeCheck size={16} aria-hidden="true" /> Verified purchase
          </span>
        )}
      </div>
    </li>
  );
}

export default function ProductReviews({ productId }) {
  const [summary, setSummary] = useState(() => supabase ? null : demoReviews[productId] || null);
  const [status, setStatus] = useState(supabase ? 'loading' : 'ready');
  const [sort, setSort] = useState('newest');
  const [loadedSort, setLoadedSort] = useState('newest');
  const [visibleCount, setVisibleCount] = useState(visiblePageSize);
  const [additionalReviews, setAdditionalReviews] = useState([]);
  const [nextOffset, setNextOffset] = useState(null);
  const [moreStatus, setMoreStatus] = useState('');
  const loadRequest = useRef(null);
  const focusIndex = useRef(null);
  const newlyShownReview = useRef(null);

  useEffect(() => {
    if (!supabase) return;

    let active = true;
    supabase.rpc('get_product_review_details', { requested_product_id: productId, review_sort: sort }).then(({ data, error }) => {
      if (!active) return;
      if (!error) setSummary(data);
      setLoadedSort(sort);
      setStatus(error ? 'error' : 'ready');
    });

    return () => {
      active = false;
      loadRequest.current?.abort();
    };
  }, [productId, sort]);

  const count = (rating) => summary?.breakdown?.[rating] ?? 0;
  const total = stars.reduce((sum, rating) => sum + count(rating), 0);
  const average = total ? (stars.reduce((sum, rating) => sum + rating * count(rating), 0) / total).toFixed(1) : null;
  const reviewCount = summary?.review_count ?? 0;
  const photos = publicPhotos(summary?.photos);
  const reviews = summary?.reviews ?? [];
  const sortedReviews = !supabase && sort !== 'newest'
    ? [...reviews].sort((a, b) => {
        if (sort === 'helpful') return b.helpful_count - a.helpful_count;
        return sort === 'highest' ? b.rating - a.rating : a.rating - b.rating;
      })
    : [...reviews, ...additionalReviews];
  const displayedReviews = sortedReviews.slice(0, visibleCount);
  const offset = nextOffset ?? reviews.length;
  const canViewMore = visibleCount < sortedReviews.length || (supabase && offset < reviewCount);

  useEffect(() => {
    if (focusIndex.current !== null && displayedReviews.length > focusIndex.current) {
      newlyShownReview.current?.focus();
      focusIndex.current = null;
    }
  }, [displayedReviews.length]);

  function changeSort(event) {
    loadRequest.current?.abort();
    focusIndex.current = null;
    setVisibleCount(visiblePageSize);
    setAdditionalReviews([]);
    setNextOffset(null);
    setMoreStatus('');
    setSort(event.target.value);
  }

  async function viewMore() {
    const firstNewIndex = displayedReviews.length;
    if (visibleCount < sortedReviews.length) {
      focusIndex.current = firstNewIndex;
      setVisibleCount(firstNewIndex + visiblePageSize);
      return;
    }

    const controller = new AbortController();
    loadRequest.current = controller;
    setMoreStatus('loading');
    const { data, error } = await supabase.rpc('get_product_review_page', {
      requested_product_id: productId,
      review_sort: sort,
      review_offset: offset,
      page_size: requestPageSize,
    }).abortSignal(controller.signal);

    if (controller.signal.aborted) return;
    if (error) {
      setMoreStatus('error');
      return;
    }

    const page = data ?? [];
    const seen = new Set(sortedReviews.map((review) => review.id));
    const newReviews = page.filter((review) => !seen.has(review.id));
    if (newReviews.length) {
      focusIndex.current = firstNewIndex;
      setAdditionalReviews((current) => [...current, ...newReviews]);
      setVisibleCount(firstNewIndex + visiblePageSize);
    }
    setNextOffset(page.length < requestPageSize ? reviewCount : offset + page.length);
    setMoreStatus('');
  }

  return (
    <section aria-labelledby="product-reviews-heading" className="min-w-0 rounded-2xl border border-zinc-200 bg-white p-4 sm:col-span-2 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="product-reviews-heading" className="text-xl font-black tracking-tight">Ratings &amp; Reviews</h2>
        {!supabase && total > 0 && <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand-dark">Demo reviews</span>}
      </div>

      {status === 'loading' && <p role="status" className="mt-3 text-sm text-zinc-600">Loading ratings and reviews…</p>}
      {status === 'error' && <p role="status" className="mt-3 text-sm text-zinc-600">{total ? 'Could not load reviews in this order.' : 'Ratings and reviews are temporarily unavailable.'}</p>}
      {status === 'ready' && !total && <p className="mt-3 text-sm text-zinc-600">No ratings or reviews yet.</p>}

      {total > 0 && (
        <>
          <div className="mt-5 grid grid-cols-1 gap-5 min-[380px]:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:max-w-2xl sm:gap-7">
            <div className="flex flex-col items-start gap-2">
              <p className="rounded-xl bg-emerald-700 px-3 py-2 text-3xl font-black tabular-nums text-white">
                {average}<span className="text-base font-semibold text-emerald-100"> / 5</span>
              </p>
              <RatingStars rating={average} size={18} />
              <p className="text-xs font-semibold leading-relaxed text-zinc-600">
                {reviewCount} {reviewCount === 1 ? 'review' : 'reviews'} · {total} {total === 1 ? 'rating' : 'ratings'}
              </p>
            </div>
            <ul aria-label="Rating breakdown" className="space-y-2 border-t border-zinc-200 pt-4 min-[380px]:border-l min-[380px]:border-t-0 min-[380px]:pl-4 min-[380px]:pt-0">
              {stars.map((star) => (
                <li key={star} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-2 text-xs tabular-nums text-zinc-700">
                  <span className="flex items-center gap-1">{star}<Star size={13} className="fill-brand text-brand" aria-hidden="true" /><span className="sr-only"> stars</span></span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-zinc-200" aria-hidden="true">
                    <span className="block h-full rounded-full bg-ink" style={{ width: `${count(star) * 100 / total}%` }} />
                  </span>
                  <span className="min-w-7 text-right">{count(star)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
            <h3 className="text-base font-bold">What users say</h3>
            <h4 className="mt-4 text-sm font-bold text-zinc-700">Sentiments by star rating</h4>
            <ul className="mt-2 space-y-2">
              {sentimentRows.map(({ label, ratings, color }) => {
                const percentage = Math.round(ratings.reduce((sum, rating) => sum + count(rating), 0) * 100 / total);
                return (
                  <li key={label} className="grid grid-cols-[4.5rem_minmax(0,1fr)_2.5rem] items-center gap-2 text-sm">
                    <span>{label}</span>
                    <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-zinc-200">
                      <span className={`block h-full rounded-full ${color}`} style={{ width: `${percentage}%` }} />
                    </span>
                    <strong className="text-right tabular-nums">{percentage}%</strong>
                  </li>
                );
              })}
            </ul>
            {summary.pros?.length > 0 && (
              <>
                <h4 className="mt-5 text-sm font-bold text-zinc-700">Pros</h4>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {summary.pros.map(({ label, count: mentions }) => (
                    <li key={label} className="max-w-full break-words rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-900">{label} ({mentions})</li>
                  ))}
                </ul>
              </>
            )}
            {summary.customer_summary && (
              <>
                <h4 className="mt-5 text-sm font-bold text-zinc-700">Customer summary</h4>
                <p className="mt-2 break-words text-sm leading-relaxed text-zinc-700">{summary.customer_summary}</p>
              </>
            )}
          </div>

          {displayedReviews.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
              {supabase && loadedSort !== sort && <span role="status" className="text-xs text-zinc-600">Sorting reviews…</span>}
              <label className="flex items-center gap-2 text-sm font-semibold">
                Sort by
                <select value={sort} onChange={changeSort} className="bg-white py-2 text-sm font-normal">
                  {sortOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
            </div>
          )}

          <ReviewMedia photos={photos} demo={!supabase} />

          {(!supabase || loadedSort === sort) && displayedReviews.length > 0 && (
            <>
              <ul aria-label="Customer reviews" className="mt-4 divide-y divide-zinc-200 border-y border-zinc-200">
                {displayedReviews.map((review, index) => (
                  <ReviewCard key={review.id} review={review} focusRef={index === focusIndex.current ? newlyShownReview : undefined} />
                ))}
              </ul>
              {canViewMore && (
                <button type="button" disabled={moreStatus === 'loading'} onClick={viewMore} className="mx-auto mt-2 block min-h-11 rounded-lg px-4 text-sm font-bold text-brand-dark hover:bg-brand-soft">
                  {moreStatus === 'loading' ? 'Loading reviews…' : 'View more'}
                </button>
              )}
              {moreStatus === 'error' && <p role="status" className="mt-2 text-center text-sm text-zinc-600">Could not load more reviews. Please try again.</p>}
            </>
          )}
        </>
      )}
    </section>
  );
}
