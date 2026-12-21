import { useEffect } from 'react';
import { Check, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 2800);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const isError = toast.tone === 'error';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 flex items-center gap-2.5 max-w-[calc(100vw-2rem)] px-4 py-3 rounded-lg border bg-white dark:bg-[#111827] border-[#E5E7EB] dark:border-[#1F2937] shadow-lg text-sm text-[#111827] dark:text-[#F3F4F6] transition-opacity duration-200"
    >
      {isError ? (
        <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0" />
      ) : (
        <Check className="w-4 h-4 text-[#16A34A] shrink-0" />
      )}
      <span className="truncate">{toast.text}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="关闭提示"
        className="ml-1 p-1 -mr-1 text-[#6B7280] hover:text-[#111827] dark:hover:text-[#F3F4F6] transition-colors shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
