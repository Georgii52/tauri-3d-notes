import { useAtomValue } from "jotai";
import { CircleAlert, X } from "lucide-react";

import { toastsAtom } from "../state/atoms";
import { dismissToast } from "../state/toasts";

export function Toasts() {
  const toasts = useAtomValue(toastsAtom);
  if (toasts.length === 0) return null;

  return (
    <div className="toasts" role="alert" aria-live="assertive">
      {toasts.map((t) => (
        <div key={t.id} className="toast">
          <CircleAlert size={18} className="toast__icon" aria-hidden />
          <p className="toast__text">{t.message}</p>
          <button type="button" className="icon-btn" aria-label="Закрыть" onClick={() => dismissToast(t.id)}>
            <X size={16} aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}
