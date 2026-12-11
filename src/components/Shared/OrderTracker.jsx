import React from 'react';
import { Check } from 'lucide-react';

export default function OrderTracker({ currentStageNum = 1 }) {
  const stages = [
    { num: 1, label: 'Negosiasi' },
    { num: 2, label: 'Disetujui' },
    { num: 3, label: 'Menunggu Pembayaran' },
    { num: 4, label: 'Pembayaran Valid' },
    { num: 5, label: 'Persiapan' },
    { num: 6, label: 'Hari H' },
    { num: 7, label: 'Selesai' }
  ];

  return (
    <div className="w-full py-4 overflow-x-auto">
      <div className="min-w-[620px] px-4">
        <div className="relative flex items-center justify-between">
          
          {/* Background connecting bar */}
          <div className="absolute top-1/2 left-0 right-0 -translate-y-1/2 h-1 bg-slate-200 z-0" />
          
          {/* Active progress bar */}
          <div
            className="absolute top-1/2 left-0 -translate-y-1/2 h-1 bg-[#137333] transition-all duration-500 z-0"
            style={{
              width: `${((Math.min(currentStageNum, 7) - 1) / 6) * 100}%`
            }}
          />

          {/* 7 Stage Nodes */}
          {stages.map((stage) => {
            const isCompleted = stage.num < currentStageNum;
            const isCurrent = stage.num === currentStageNum;

            let circleClass = "bg-slate-200 text-slate-500 border-2 border-slate-300";
            let labelClass = "text-slate-400 font-medium";

            if (isCompleted) {
              circleClass = "bg-[#137333] text-white border-2 border-[#137333] shadow-sm";
              labelClass = "text-[#137333] font-semibold";
            } else if (isCurrent) {
              circleClass = "bg-rose-100 text-rose-700 border-2 border-rose-400 ring-4 ring-rose-100 font-bold animate-pulse";
              labelClass = "text-rose-700 font-bold";
            }

            return (
              <div key={stage.num} className="relative z-10 flex flex-col items-center">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-xs transition-all duration-300 ${circleClass}`}
                >
                  {isCompleted ? <Check className="w-4 h-4 stroke-[3]" /> : stage.num}
                </div>
                <span className={`text-[11px] text-center mt-2 max-w-[80px] leading-tight ${labelClass}`}>
                  {stage.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
