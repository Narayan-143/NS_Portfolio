import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { useAdmin } from '../AdminContext';

export default function Toast() {
  const { toast, dismissToast } = useAdmin();
  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(dismissToast, 4200);
    return () => window.clearTimeout(timer);
  }, [toast, dismissToast]);
  if (!toast) return null;
  const Icon = toast.kind === 'error' ? AlertCircle : CheckCircle2;
  const tone = toast.kind === 'error' ? 'border-red-400/30 bg-red-950 text-red-100' : 'border-emerald-400/30 bg-emerald-950 text-emerald-100';
  return (
    <div role="status" className={'fixed z-[100] bottom-4 right-4 left-4 sm:left-auto sm:max-w-md flex items-start gap-3 rounded-xl border px-4 py-3 shadow-2xl ' + tone}>
      <Icon className="w-5 h-5 shrink-0 mt-0.5" />
      <p className="text-sm flex-1">{toast.message}</p>
      <button onClick={dismissToast} aria-label="Dismiss notification" className="p-1 rounded hover:bg-white/10"><X className="w-4 h-4" /></button>
    </div>
  );
}
