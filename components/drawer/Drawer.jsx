import { X } from 'lucide-react';

// Slide-in side panel shell (overlay + title + close button + status message)
export default function Drawer({ title, message, onClose, children }) {
  return (
    <div className="fixed inset-0 z-10 flex justify-end bg-black/50" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="relative h-full w-full max-w-[470px] overflow-auto bg-white p-[22px] shadow-[-10px_0_35px_rgba(0,0,0,.13)] sm:p-[30px]"
      >
        <button className="absolute right-5 top-6" aria-label="Close" onClick={onClose}>
          <X />
        </button>
        <h2 className="pr-[35px] text-2xl font-bold">{title}</h2>
        {children}
        {message && (
          <p role="status" className="break-words bg-zinc-100 p-3">
            {message}
          </p>
        )}
      </section>
    </div>
  );
}
