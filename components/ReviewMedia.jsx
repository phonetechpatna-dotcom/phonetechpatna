import { useId, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export default function ReviewMedia({ photos, demo, inline = false }) {
  const id = useId();
  const dialog = useRef(null);
  const [index, setIndex] = useState(0);

  function openPhoto(photoIndex) {
    setIndex(photoIndex);
    dialog.current?.showModal();
  }

  function movePhoto(direction) {
    setIndex((current) => (current + direction + photos.length) % photos.length);
  }

  if (!photos.length) return null;

  const visibleIndex = Math.min(index, photos.length - 1);
  const photoLabel = demo ? 'Example review image' : 'Customer review photo';
  return (
    <div className={inline ? 'mt-3' : 'mt-6'}>
      {!inline && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="review-media-heading" className="text-base font-black">Reviews with Media</h3>
          <button type="button" onClick={() => openPhoto(0)} className="min-h-10 rounded-md px-2 text-sm font-bold text-brand-dark hover:bg-brand-soft">
            View gallery
          </button>
        </div>
      )}
      <ul className="mt-2 flex gap-2 overflow-x-auto pb-1">
        {photos.map((photo, photoIndex) => (
          <li key={photo} className="shrink-0">
            <button type="button" aria-label={`Open ${photoLabel.toLowerCase()} ${photoIndex + 1}`} onClick={() => openPhoto(photoIndex)} className={`block overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100 ${inline ? 'size-16' : 'size-20'}`}>
              <img src={photo} alt="" loading="lazy" className="size-full object-cover" />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        aria-labelledby={`${id}-gallery-heading`}
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            movePhoto(event.key === 'ArrowRight' ? 1 : -1);
          }
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-2xl rounded-2xl border border-zinc-200 bg-white p-4 text-ink backdrop:bg-black/70"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 id={`${id}-gallery-heading`} className="font-black">Review gallery</h3>
          <button type="button" aria-label="Close review gallery" onClick={() => dialog.current?.close()} className="grid size-10 place-items-center rounded-full hover:bg-zinc-100">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <img loading="lazy" decoding="async" src={photos[visibleIndex]} alt={`${photoLabel} ${visibleIndex + 1} of ${photos.length}`} className="max-h-[65vh] w-full rounded-xl bg-zinc-100 object-contain" />
        {photos.length > 1 && (
          <div className="mt-3 flex items-center justify-between gap-3">
            <button type="button" aria-label="Previous photo" onClick={() => movePhoto(-1)} className="grid size-10 place-items-center rounded-full hover:bg-zinc-100"><ChevronLeft size={20} aria-hidden="true" /></button>
            <p role="status" className="text-sm font-semibold text-zinc-600">{visibleIndex + 1} / {photos.length}</p>
            <button type="button" aria-label="Next photo" onClick={() => movePhoto(1)} className="grid size-10 place-items-center rounded-full hover:bg-zinc-100"><ChevronRight size={20} aria-hidden="true" /></button>
          </div>
        )}
      </dialog>
    </div>
  );
}
