import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ChevronsDownUp, ChevronsUpDown, Pencil, Search, Trash2, TrendingDown, TrendingUp, X } from 'lucide-react';
import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { Badge, Button, Input, cx } from '../../components/ui';
import { fmtDate } from '../../lib/format';
import type { CaseNote } from '../../lib/types';

const fields = [
  ['Demanda', 'demand'],
  ['Procedimentos', 'procedures'],
  ['Evolução', 'evolution'],
  ['Plano', 'plan'],
] as const;

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Wrap occurrences of `q` in <mark>, accent-insensitive. */
function highlight(text: string, q: string): ReactNode {
  if (!q) return text;
  const hay = normalize(text);
  const needle = normalize(q);
  const out: ReactNode[] = [];
  let i = 0;
  for (let at = hay.indexOf(needle); at !== -1; at = hay.indexOf(needle, i)) {
    out.push(text.slice(i, at), <mark key={at} className="rounded bg-ember-400/35 px-0.5 text-white">{text.slice(at, at + q.length)}</mark>);
    i = at + q.length;
  }
  out.push(text.slice(i));
  return out;
}

function MoodDelta({ now, prev }: { now?: number; prev?: number }) {
  if (!now || !prev || now === prev) return null;
  const up = now > prev;
  return (
    <span className={cx('inline-flex items-center gap-0.5 text-xs font-medium', up ? 'text-aqua-300' : 'text-ember-300')} title={`Antes: ${prev}/10`}>
      {up ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
      {up ? '+' : '−'}
      {Math.abs(now - prev)}
    </span>
  );
}

export function NotesTimeline({
  notes,
  onEdit,
  onDelete,
  printing,
}: {
  /** Newest first */
  notes: CaseNote[];
  onEdit: (n: CaseNote) => void;
  onDelete: (n: CaseNote) => void;
  /** Expand everything (used while printing the record). */
  printing?: boolean;
}) {
  const [q, setQ] = useState('');
  const [tag, setTag] = useState<string | null>(null);
  const [open, setOpen] = useState<Set<string>>(() => new Set(notes[0] ? [notes[0].id] : []));

  const tags = useMemo(() => [...new Set(notes.flatMap((n) => n.tags))].sort(), [notes]);
  const filtered = notes.filter(
    (n) => (!tag || n.tags.includes(tag)) && (!q || fields.some(([, k]) => normalize(n[k]).includes(normalize(q)))),
  );
  const searching = Boolean(q || tag);
  const allOpen = filtered.length > 0 && filtered.every((n) => open.has(n.id));
  const isOpen = (id: string) => printing || searching || open.has(id);
  const toggle = (id: string) =>
    setOpen((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1">
          <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar no prontuário…" aria-label="Buscar nas evoluções" className="min-h-11 pl-10 pr-10" />
          {q && (
            <button aria-label="Limpar busca" onClick={() => setQ('')} className="absolute right-1 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-xl text-slate-400 hover:text-white cursor-pointer">
              <X size={15} />
            </button>
          )}
        </div>
        <Button variant="soft" onClick={() => setOpen(allOpen ? new Set() : new Set(filtered.map((n) => n.id)))} disabled={searching}>
          {allOpen ? <ChevronsDownUp size={16} /> : <ChevronsUpDown size={16} />} {allOpen ? 'Recolher' : 'Expandir'} todas
        </Button>
      </div>
      {tags.length > 0 && (
        <div className="no-print flex flex-wrap gap-2" role="group" aria-label="Filtrar por marcador">
          {tags.map((t) => (
            <button
              key={t}
              aria-pressed={tag === t}
              onClick={() => setTag(tag === t ? null : t)}
              className={cx('min-h-9 rounded-full border px-3.5 text-sm transition cursor-pointer', tag === t ? 'border-lilac-400/60 bg-lilac-500/15 text-white' : 'border-white/10 text-slate-400 hover:text-white')}
            >
              #{t}
            </button>
          ))}
        </div>
      )}
      {searching && (
        <p className="no-print text-sm text-slate-400" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? 'evolução encontrada' : 'evoluções encontradas'}
        </p>
      )}

      <ol className="relative">
        {/* the spine */}
        <span aria-hidden className="absolute bottom-4 left-[1.05rem] top-4 w-px bg-gradient-to-b from-aqua-400/50 via-lilac-400/30 to-transparent" />
        {filtered.map((n, i) => {
          const prevInTime = notes[notes.indexOf(n) + 1];
          const month = n.date.slice(0, 7);
          const showMonth = i === 0 || filtered[i - 1]!.date.slice(0, 7) !== month;
          const expanded = isOpen(n.id);
          return (
            <Fragment key={n.id}>
              {showMonth && (
                <li aria-hidden className="relative pb-2 pl-11 pt-4 text-xs font-medium uppercase tracking-[0.2em] text-slate-500 first:pt-0">
                  {fmtDate(`${month}-01`, { month: 'long', year: 'numeric' })}
                </li>
              )}
              <li className="relative break-inside-avoid pb-3 pl-11">
                <span
                  aria-hidden
                  className={cx(
                    'absolute left-2 top-4 grid h-[1.1rem] w-[1.1rem] place-items-center rounded-full ring-4 ring-page transition',
                    expanded ? 'bg-gradient-to-br from-aqua-300 to-lilac-400' : 'bg-ink-800 border border-white/20',
                  )}
                />
                <div className={cx('glass overflow-hidden rounded-2xl transition', expanded && 'ring-1 ring-aqua-400/20')}>
                  <button
                    onClick={() => toggle(n.id)}
                    aria-expanded={expanded}
                    disabled={searching || printing}
                    className="flex w-full min-h-14 items-start gap-3 px-4 py-3 text-left cursor-pointer disabled:cursor-default"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-semibold text-white">{fmtDate(n.date, { weekday: 'short', day: '2-digit', month: 'short' })}</span>
                        {n.mood && (
                          <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                            Bem-estar <b className="text-white">{n.mood}/10</b> <MoodDelta now={n.mood} prev={prevInTime?.mood} />
                          </span>
                        )}
                        {n.tags.map((t) => (
                          <Badge key={t} tone="lilac">{t}</Badge>
                        ))}
                      </div>
                      {!expanded && <p className="mt-1 line-clamp-1 text-sm text-slate-400">{n.evolution || n.demand}</p>}
                    </div>
                    {!searching && !printing && <ChevronDown size={18} className={cx('no-print mt-0.5 shrink-0 text-slate-500 transition-transform', expanded && 'rotate-180')} />}
                  </button>
                  <AnimatePresence initial={false}>
                    {expanded && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }}>
                        <div className="border-t border-white/5 px-4 pb-4 pt-3">
                          <dl className="grid gap-3 text-sm sm:grid-cols-2">
                            {fields
                              .filter(([, k]) => n[k])
                              .map(([label, k]) => (
                                <div key={k} className={k === 'evolution' ? 'sm:col-span-2' : ''}>
                                  <dt className="text-xs uppercase tracking-wider text-slate-500">{label}</dt>
                                  <dd className="mt-1 whitespace-pre-wrap leading-relaxed text-slate-200">{highlight(n[k], q)}</dd>
                                </div>
                              ))}
                          </dl>
                          <div className="no-print mt-3 flex justify-end gap-1">
                            <Button size="sm" variant="ghost" onClick={() => onEdit(n)}><Pencil size={15} /> Editar</Button>
                            <Button size="sm" variant="ghost" onClick={() => onDelete(n)}><Trash2 size={15} /> Excluir</Button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </li>
            </Fragment>
          );
        })}
      </ol>
      {filtered.length === 0 && notes.length > 0 && (
        <p className="py-8 text-center text-sm text-slate-400">
          Nada encontrado.{' '}
          <button className="text-aqua-300 underline cursor-pointer" onClick={() => { setQ(''); setTag(null); }}>
            Limpar filtros
          </button>
        </p>
      )}
    </div>
  );
}
