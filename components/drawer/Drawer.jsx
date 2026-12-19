'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export default function Drawer({
  open,
  isOpen,
  title,
  onClose,
  children,
}) {
  const [mounted, setMounted] = useState(false);

  const visible = Boolean(open || isOpen);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Debug drawer visibility
  useEffect(() => {
    console.log('Drawer status:', {
      open,
      isOpen,
      visible,
      title,
    });
  }, [open, isOpen, visible, title]);

  useEffect(() => {
    if (!visible) return;

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    function handleEscape(event) {
      if (event.key === 'Escape') {
        onClose?.();
      }
    }

    document.addEventListener(
      'keydown',
      handleEscape
    );

    return () => {
      document.body.style.overflow =
        previousOverflow;

      document.removeEventListener(
        'keydown',
        handleEscape
      );
    };
  }, [visible, onClose]);

  if (!mounted || !visible) {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-[99999] isolate">

      {/* Background Overlay */}

      <div
        className="absolute inset-0 z-0 bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title || 'Account'}
        className="
          absolute
          right-0
          top-0
          z-10
          flex
          h-[100dvh]
          w-full
          max-w-[480px]
          flex-col
          overflow-hidden
          bg-white
          shadow-2xl
        "
      >

        {/* Header */}

        <div className="flex shrink-0 items-center justify-between border-b border-zinc-200 bg-white px-5 py-5 sm:px-7">

          <h2 className="text-xl font-bold text-zinc-900 sm:text-2xl">
            {title}
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full hover:bg-zinc-100"
          >
            <X size={25} />
          </button>

        </div>

        {/* Drawer Content */}

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-white px-5 py-6 sm:px-7">

          {children}

        </div>

      </aside>

    </div>,

    document.body
  );
}