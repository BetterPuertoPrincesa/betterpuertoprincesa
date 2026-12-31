import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import BalayongBranch from '../ui/BalayongBranch';
import { isNewYearGreetingDue, NEW_YEAR_KEY } from '../../lib/newYear';

export default function NewYearPopup() {
  const { t } = useTranslation('common');
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  const dismiss = useCallback(() => {
    try {
      localStorage.setItem(NEW_YEAR_KEY, '1');
    } catch {
      // Storage blocked (private mode): it just shows again next time.
    }
    setOpen(false);
    document.body.style.overflow = '';
    previousFocus.current?.focus?.();
  }, []);

  useEffect(() => {
    if (!isNewYearGreetingDue()) return;
    const timer = setTimeout(() => {
      previousFocus.current = document.activeElement as HTMLElement;
      document.body.style.overflow = 'hidden';
      setOpen(true);
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return;
    buttonRef.current?.focus({ preventScroll: true });

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        dismiss();
        return;
      }
      // Keep Tab focus inside the dialog.
      if (e.key === 'Tab' && dialogRef.current) {
        const focusable =
          dialogRef.current.querySelectorAll<HTMLElement>('button');
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, dismiss]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-primary-900/50 p-4 motion-safe:animate-fade-in sm:items-center"
      onClick={e => {
        if (e.target === e.currentTarget) dismiss();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-year-title"
        aria-describedby="new-year-message"
        className="relative max-h-full w-full max-w-md overflow-y-auto rounded-2xl bg-white shadow-[0_24px_48px_-16px_rgb(8_35_58/0.45)] motion-safe:animate-slide-in"
      >
        <button
          type="button"
          onClick={dismiss}
          aria-label={t('newYear.close')}
          className="absolute top-3 right-3 z-10 rounded-full bg-white/90 p-2 text-gray-800 shadow-sm transition-colors hover:bg-white"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="relative overflow-hidden bg-balayong-100 px-6 pt-24 pb-6">
          <BalayongBranch className="pointer-events-none absolute -top-10 -right-10 w-64" />
          <h2
            id="new-year-title"
            className="relative font-display text-4xl leading-tight text-gray-900"
          >
            {t('newYear.title')}
          </h2>
        </div>

        <div className="px-6 pt-5 pb-6">
          <div
            id="new-year-message"
            className="space-y-3 leading-relaxed text-gray-700"
          >
            <p>{t('newYear.message')}</p>
            <p>{t('newYear.hope')}</p>
          </div>
          <p className="mt-4 text-sm font-bold text-gray-900">
            {t('newYear.signature')}
          </p>
          <button
            ref={buttonRef}
            type="button"
            onClick={dismiss}
            className="mt-6 w-full rounded-full bg-primary-700 px-5 py-3 font-bold text-white transition-colors hover:bg-primary-800"
          >
            {t('newYear.cta')}
          </button>
        </div>
      </div>
    </div>
  );
}
