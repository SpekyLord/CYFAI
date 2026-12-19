'use client';

import { useState, useEffect, useCallback, createContext, useContext } from 'react';
import { AlertTriangle, CheckCircle, Info, X, XCircle } from 'lucide-react';
import { focusRing } from './classes';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  toast: (type: ToastType, message: string) => void;
}

const ToastContext = createContext<ToastContextValue>({ toast: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

const icons: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle size={18} className="text-ok" aria-hidden />,
  error: <XCircle size={18} className="text-bad" aria-hidden />,
  warning: <AlertTriangle size={18} className="text-warn" aria-hidden />,
  info: <Info size={18} className="text-info" aria-hidden />,
};

const colorClasses: Record<ToastType, string> = {
  success: 'border-ok-line bg-ok-soft',
  error: 'border-bad-line bg-bad-soft',
  warning: 'border-warn-line bg-warn-soft',
  info: 'border-info-line bg-info-soft',
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const toast = useCallback((type: ToastType, message: string) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((current) => [...current, { id, type, message }]);
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((current) => current.filter((toastItem) => toastItem.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2">
        {toasts.map((toastItem) => (
          <ToastItem key={toastItem.id} item={toastItem} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({
  item,
  onDismiss,
}: {
  item: ToastItem;
  onDismiss: (id: string) => void;
}) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(item.id), 4000);
    return () => clearTimeout(timer);
  }, [item.id, onDismiss]);

  return (
    <div
      role={item.type === 'error' ? 'alert' : 'status'}
      className={`flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-lg ${colorClasses[item.type]}`}
    >
      {icons[item.type]}
      <p className="flex-1 text-sm text-ink">{item.message}</p>
      <button
        type="button"
        onClick={() => onDismiss(item.id)}
        className={`rounded-full p-1 text-muted hover:text-ink ${focusRing}`}
        aria-label="Dismiss notification"
      >
        <X size={14} />
      </button>
    </div>
  );
}
