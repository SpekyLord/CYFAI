'use client';

import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { focusRing } from './classes';

type ModalProps = { title: string; onClose: () => void; closable?: boolean; children: React.ReactNode };

/** Render it only while open. Escape and the close button work only when closable (a signing step is not). */
export function Modal({ title, onClose, closable = true, children }: ModalProps) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => { ref.current?.focus(); }, []);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-night/50 p-4" onKeyDown={(e) => { if (e.key === 'Escape' && closable) onClose(); }}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId} className="max-h-[92vh] w-full max-w-[560px] overflow-y-auto rounded-2xl bg-surface p-6 shadow-xl focus:outline-none">
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-2xl font-light tracking-[-0.02em] text-ink">{title}</h2>
          {closable && <button type="button" onClick={onClose} aria-label="Close" className={`rounded-full p-1 text-muted transition-colors duration-150 hover:bg-sunken ${focusRing}`}><X size={18} aria-hidden /></button>}
        </div>
        {children}
      </div>
    </div>
  );
}
