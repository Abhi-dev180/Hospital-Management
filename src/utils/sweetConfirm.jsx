import toast from 'react-hot-toast';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';

const TONE_MAP = {
  success: {
    Icon: CheckCircle2,
    iconBg: 'bg-emerald-100 text-emerald-600',
    ring: 'border-emerald-200/80',
    btn: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/25'
  },
  danger: {
    Icon: AlertTriangle,
    iconBg: 'bg-rose-100 text-rose-600',
    ring: 'border-rose-200/80',
    btn: 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/25'
  },
  warning: {
    Icon: AlertCircle,
    iconBg: 'bg-amber-100 text-amber-600',
    ring: 'border-amber-200/80',
    btn: 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/25'
  },
  info: {
    Icon: Info,
    iconBg: 'bg-blue-100 text-blue-600',
    ring: 'border-blue-200/80',
    btn: 'bg-medical-blue hover:bg-medical-dark text-white shadow-blue-600/25'
  }
};

let pendingResolve = null;

/**
 * Sweet Toast confirmation dialog powered by react-hot-toast.
 * Replaces native browser window.confirm() with an animated, non-blocking toast card.
 */
export function confirmToast(
  message,
  {
    title = 'Please Confirm',
    confirmText = 'OK',
    cancelText = 'Cancel',
    tone = 'info'
  } = {}
) {
  if (typeof pendingResolve === 'function') {
    pendingResolve(false);
    pendingResolve = null;
  }

  const styleCfg = TONE_MAP[tone] || TONE_MAP.info;
  const { Icon } = styleCfg;

  return new Promise((resolve) => {
    let settled = false;
    const settle = (value, toastId) => {
      if (settled) return;
      settled = true;
      pendingResolve = null;
      toast.dismiss(toastId);
      resolve(value);
    };

    pendingResolve = (val) => {
      if (!settled) {
        settled = true;
        toast.dismiss('sweet-confirm-toast');
        resolve(val);
      }
    };

    toast.custom(
      (t) => (
        <div
          role="alertdialog"
          aria-modal="false"
          className={`${
            t.visible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 -translate-y-2 scale-95'
          } transition-all duration-200 max-w-md w-[92vw] sm:w-[400px] bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border ${styleCfg.ring} p-4 pointer-events-auto`}
        >
          <div className="flex items-start gap-3.5">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${styleCfg.iconBg}`}>
              <Icon className="w-5 h-5" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-extrabold text-slate-900">{title}</h4>
                <button
                  type="button"
                  onClick={() => settle(false, t.id)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                  aria-label="Close confirmation"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 whitespace-pre-line leading-relaxed">
                {message}
              </p>

              <div className="flex items-center justify-end gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => settle(false, t.id)}
                  className="px-4 py-1.5 rounded-full text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition cursor-pointer active:scale-95"
                >
                  {cancelText}
                </button>
                <button
                  type="button"
                  onClick={() => settle(true, t.id)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold shadow-md transition cursor-pointer active:scale-95 ${styleCfg.btn}`}
                >
                  {confirmText}
                </button>
              </div>
            </div>
          </div>
        </div>
      ),
      {
        id: 'sweet-confirm-toast',
        duration: Infinity,
        position: 'top-center'
      }
    );
  });
}

export default confirmToast;
