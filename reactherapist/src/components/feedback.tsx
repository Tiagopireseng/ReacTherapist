import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Button, Input, Modal, cx } from './ui';

/* ------------------------------ Toasts ------------------------------ */

type Tone = 'success' | 'info' | 'danger';
interface ToastInput {
  message: string;
  tone?: Tone;
  /** e.g. { label: 'Desfazer', onClick: () => ... } */
  action?: { label: string; onClick: () => void | Promise<void> };
  duration?: number;
}
interface ToastItem extends ToastInput {
  id: number;
}

/* ------------------------------ Confirm ------------------------------ */

interface ConfirmInput {
  title: string;
  message?: ReactNode;
  confirmLabel?: string;
  danger?: boolean;
  /** Ask the user to type this text before confirming (for irreversible actions). */
  requireText?: string;
}

interface FeedbackApi {
  toast(t: ToastInput): void;
  confirm(c: ConfirmInput): Promise<boolean>;
}

const Ctx = createContext<FeedbackApi | null>(null);

const toneIcon: Record<Tone, ReactNode> = {
  success: <CheckCircle2 size={18} className="shrink-0 text-aqua-300" />,
  info: <Info size={18} className="shrink-0 text-lilac-300" />,
  danger: <AlertTriangle size={18} className="shrink-0 text-ember-300" />,
};

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [pending, setPending] = useState<(ConfirmInput & { resolve: (ok: boolean) => void }) | null>(null);
  const [typed, setTyped] = useState('');
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((ts) => ts.filter((t) => t.id !== id)), []);

  const toast = useCallback(
    (t: ToastInput) => {
      const id = nextId.current++;
      setToasts((ts) => [...ts.slice(-2), { ...t, id }]);
      setTimeout(() => dismiss(id), t.duration ?? (t.action ? 7000 : 4000));
    },
    [dismiss],
  );

  const confirm = useCallback(
    (c: ConfirmInput) =>
      new Promise<boolean>((resolve) => {
        setTyped('');
        setPending({ ...c, resolve });
      }),
    [],
  );

  const close = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
  };
  const canConfirm = !pending?.requireText || typed.trim() === pending.requireText.trim();

  return (
    <Ctx.Provider value={{ toast, confirm }}>
      {children}

      <Modal open={!!pending} onClose={() => close(false)} title={pending?.title ?? ''}>
        {pending && (
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (canConfirm) close(true);
            }}
          >
            {pending.message && <div className="text-sm leading-relaxed text-slate-300">{pending.message}</div>}
            {pending.requireText && (
              <label className="block space-y-1.5">
                <span className="text-sm text-slate-300">
                  Para confirmar, digite <b className="text-white">{pending.requireText}</b>
                </span>
                <Input value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus autoComplete="off" />
              </label>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => close(false)}>
                Cancelar
              </Button>
              <Button variant={pending.danger ? 'danger' : 'primary'} disabled={!canConfirm} autoFocus={!pending.requireText}>
                {pending.confirmLabel ?? 'Confirmar'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:left-72"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              role={t.tone === 'danger' ? 'alert' : 'status'}
              className="glass-strong pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl bg-ink-900/85 py-2 pl-4 pr-2 text-sm text-white"
            >
              {toneIcon[t.tone ?? 'success']}
              <span className="flex-1 py-2">{t.message}</span>
              {t.action && (
                <button
                  className="min-h-11 rounded-xl px-3 font-semibold text-aqua-300 hover:bg-white/10 cursor-pointer"
                  onClick={async () => {
                    dismiss(t.id);
                    await t.action!.onClick();
                  }}
                >
                  {t.action.label}
                </button>
              )}
              <button
                aria-label="Fechar aviso"
                className={cx('grid h-11 w-11 place-items-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer')}
                onClick={() => dismiss(t.id)}
              >
                <X size={16} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}

export function useFeedback(): FeedbackApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useFeedback fora do FeedbackProvider');
  return ctx;
}
