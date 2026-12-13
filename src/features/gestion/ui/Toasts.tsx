import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { CircleAlert, CircleCheck, X } from 'lucide-react';

interface Toast {
  id: number;
  tone: 'success' | 'error';
  text: string;
}
const Ctx = createContext<(text: string, tone?: Toast['tone']) => void>(() => {});
let seq = 0;

/** Short-lived status messages (aria-live). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const dismiss = useCallback((id: number) => setItems((l) => l.filter((t) => t.id !== id)), []);
  const push = useCallback(
    (text: string, tone: Toast['tone'] = 'success') => {
      const id = ++seq;
      setItems((l) => [...l.slice(-2), { id, tone, text }]);
      window.setTimeout(() => dismiss(id), tone === 'error' ? 6500 : 4200);
    },
    [dismiss],
  );
  const value = useMemo(() => push, [push]);
  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="gx-toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`gx-toast gx-toast--${t.tone}`}>
            {t.tone === 'success' ? <CircleCheck size={18} aria-hidden="true" /> : <CircleAlert size={18} aria-hidden="true" />}
            <span>{t.text}</span>
            <button type="button" className="gx-toast__x" onClick={() => dismiss(t.id)} aria-label="Cerrar aviso">
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(Ctx);
