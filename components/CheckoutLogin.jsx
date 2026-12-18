import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import AccountPanel from './drawer/AccountPanel';

export default function CheckoutLogin({ busy, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="checkout-login-heading"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-0 h-[100dvh] max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-white p-0 text-ink"
    >
      <header className="bg-ink text-white">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3 px-5 pb-6 pt-[max(1rem,env(safe-area-inset-top))]">
          <h1 id="checkout-login-heading" className="text-2xl font-black tracking-tight">Login / Sign up</h1>
          <button type="button" aria-label="Close login" onClick={onClose} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/10">
            <X size={23} aria-hidden="true" />
          </button>
        </div>
      </header>
      <div className="relative -mt-2 rounded-t-2xl bg-white">
        <div className="mx-auto max-w-lg px-5 pb-6 pt-6">
          <AccountPanel checkout busy={busy} />
        </div>
      </div>
    </dialog>
  );
}
