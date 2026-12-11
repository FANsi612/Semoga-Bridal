import React from 'react';
import { useBridal } from '../context/BridalContext';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export default function Toast() {
  const { toastMessage } = useBridal();

  if (!toastMessage) return null;

  const { message, type } = toastMessage;

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />,
    error: <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />,
    info: <Info className="w-5 h-5 text-amber-500 shrink-0" />
  };

  const borders = {
    success: 'border-emerald-500/30 bg-emerald-950/90 text-white',
    error: 'border-rose-500/30 bg-rose-950/90 text-white',
    info: 'border-amber-500/30 bg-slate-900/95 text-white'
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 animate-bounce-in max-w-md">
      <div className={`flex items-start space-x-3 p-4 rounded-xl border shadow-2xl backdrop-blur-md ${borders[type] || borders.info}`}>
        {icons[type] || icons.info}
        <div className="flex-1 text-xs font-medium leading-relaxed">
          {message}
        </div>
      </div>
    </div>
  );
}
