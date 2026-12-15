import { CheckCircle2, ArrowRight } from 'lucide-react';

export const LAB_STAGES = [
  'Order Placed',
  'Sample Collected',
  'In Analysis',
  'Report Ready',
  'Delivered'
];

export default function LabStatusTracker({ status = 'Order Placed', onAdvanceStatus = null, updating = false }) {
  const currentIdx = Math.max(0, LAB_STAGES.indexOf(status));
  const nextStage = currentIdx < LAB_STAGES.length - 1 ? LAB_STAGES[currentIdx + 1] : null;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-1 overflow-x-auto pb-1">
        {LAB_STAGES.map((stage, idx) => {
          const isCompleted = idx <= currentIdx;
          const isCurrent = idx === currentIdx;
          return (
            <div key={stage} className="flex items-center flex-1 min-w-[70px]">
              <div className="flex flex-col items-center text-center flex-1">
                <div
                  className={`h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-extrabold border transition-all ${
                    isCompleted
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                      : 'bg-white text-slate-400 border-slate-300'
                  } ${isCurrent ? 'ring-2 ring-emerald-200' : ''}`}
                >
                  {isCompleted ? <CheckCircle2 className="w-3.5 h-3.5" /> : idx + 1}
                </div>
                <span
                  className={`mt-1 text-[10px] leading-tight font-semibold ${
                    isCompleted ? 'text-emerald-800' : 'text-slate-400'
                  }`}
                >
                  {stage}
                </span>
              </div>
              {idx < LAB_STAGES.length - 1 && (
                <div
                  className={`h-0.5 flex-1 mx-1 rounded-full ${
                    idx < currentIdx ? 'bg-emerald-500' : 'bg-slate-200'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {onAdvanceStatus && nextStage && (
        <div className="flex justify-end">
          <button
            type="button"
            disabled={updating}
            onClick={() => onAdvanceStatus(nextStage)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-[11px] font-bold transition cursor-pointer shadow-2xs active:scale-95"
          >
            <span>Advance to {nextStage}</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
}
