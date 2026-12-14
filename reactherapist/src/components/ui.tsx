import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

type Variant = 'primary' | 'ghost' | 'soft' | 'danger';
const variants: Record<Variant, string> = {
  primary:
    'bg-gradient-to-r from-aqua-400 to-lilac-400 text-ink-950 font-semibold shadow-[0_10px_30px_-10px_rgb(63_217_198/0.6)] hover:brightness-110',
  ghost: 'text-slate-300 hover:bg-white/8 hover:text-white',
  soft: 'glass text-slate-100 hover:bg-white/12',
  danger: 'bg-coral-500/15 text-ember-300 border border-coral-500/30 hover:bg-coral-500/25',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg' | 'icon' }) {
  return (
    <button
      {...props}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-full transition-all duration-200 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none cursor-pointer',
        size === 'sm' && 'min-h-11 px-3.5 py-2 text-sm sm:min-h-9 sm:py-1.5',
        size === 'icon' && 'h-11 w-11 shrink-0',
        size === 'md' && 'px-5 py-2.5 text-sm',
        size === 'lg' && 'px-7 py-3.5 text-base',
        variants[variant],
        className,
      )}
    />
  );
}

export function Card({ className, children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={cx('glass rounded-3xl p-5', className)}>
      {children}
    </div>
  );
}

const fieldBase =
  'w-full rounded-2xl bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-aqua-400/60 focus:bg-white/8 transition';

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</span>
      {children}
      {hint && <span className="block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(fieldBase, p.className)} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea rows={3} {...p} className={cx(fieldBase, 'resize-y leading-relaxed', p.className)} />
);
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => (
  <select {...p} className={cx(fieldBase, 'appearance-none [&>option]:bg-ink-900', p.className)} />
);

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const panel = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    // Focus the first field (or the panel) once the enter animation has mounted it.
    const t = setTimeout(() => {
      const el = panel.current;
      if (!el || el.contains(document.activeElement)) return;
      const first = el.querySelector<HTMLElement>('[autofocus], input, select, textarea') ?? el;
      first.focus();
    }, 30);
    const onKey = (e: KeyboardEvent) => {
      // With stacked dialogs (e.g. a confirm over a form), only the focused one reacts.
      if (!panel.current || !panel.current.contains(document.activeElement)) return;
      if (e.key === 'Escape') onCloseRef.current();
      if (e.key !== 'Tab') return;
      const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            ref={panel}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={cx('glass-strong modal-panel relative w-full max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-6 bg-ink-900/80 outline-none', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}
            initial={{ y: 40, scale: 0.97, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 30, scale: 0.98, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
          >
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 className="font-display text-3xl text-white">{title}</h2>
              <button onClick={onClose} aria-label="Fechar" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer">
                <X size={18} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const tones = {
  aqua: 'bg-aqua-500/15 text-aqua-300 border-aqua-400/25',
  lilac: 'bg-lilac-500/15 text-lilac-300 border-lilac-400/25',
  ember: 'bg-ember-400/15 text-ember-300 border-ember-400/25',
  slate: 'bg-white/5 text-slate-300 border-white/10',
  coral: 'bg-coral-500/15 text-ember-300 border-coral-500/30',
};
export function Badge({ tone = 'slate', children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium', tones[tone])}>{children}</span>;
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-4xl sm:text-5xl text-white">{title}</h1>
        {subtitle && <p className="mt-1 text-slate-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
      <div className="glass rounded-2xl p-4 text-aqua-300">{icon}</div>
      <p className="font-medium text-white">{title}</p>
      {text && <p className="max-w-sm text-sm text-slate-400">{text}</p>}
      {action}
    </div>
  );
}

export function Stat({ label, value, hint, icon, accent = 'aqua' }: { label: string; value: string; hint?: string; icon: ReactNode; accent?: 'aqua' | 'lilac' | 'ember' }) {
  const ring = { aqua: 'text-aqua-300 bg-aqua-500/15', lilac: 'text-lilac-300 bg-lilac-500/15', ember: 'text-ember-300 bg-ember-400/15' }[accent];
  return (
    <Card className="relative overflow-hidden">
      <div className="flex items-start justify-between">
        <span className="text-sm text-slate-400">{label}</span>
        <span className={cx('rounded-xl p-2', ring)}>{icon}</span>
      </div>
      <div className="mt-3 text-xl font-semibold tracking-tight text-white sm:text-3xl">{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </Card>
  );
}

export const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.06, duration: 0.6, ease: [0.22, 1, 0.36, 1] as const } }),
};
