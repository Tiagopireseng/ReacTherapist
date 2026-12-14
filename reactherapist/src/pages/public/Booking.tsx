import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, CalendarCheck, Laptop, MapPin, MessageCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicFooter, PublicNav } from '../../components/PublicChrome';
import { Button, Field, Input, Textarea, cx } from '../../components/ui';
import { useCollection } from '../../lib/db';
import { addDays, fmtDateTime, localDateTime, money, parseLocal, waLink, ymd } from '../../lib/format';
import { submitRequest } from '../../lib/ops';
import { useSettings } from '../../lib/settings';
import type { Modality } from '../../lib/types';

const DAYS_AHEAD = 21;

export default function Booking() {
  const s = useSettings();
  const { items: busy, loading } = useCollection('busy');
  const [day, setDay] = useState(0);
  const [slot, setSlot] = useState<string | null>(null);
  const [modality, setModality] = useState<Modality>('presencial');
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  const days = useMemo(() => {
    const now = new Date();
    const out: { date: Date; slots: string[] }[] = [];
    for (let i = 0; i < DAYS_AHEAD; i++) {
      const date = addDays(new Date(now.getFullYear(), now.getMonth(), now.getDate()), i);
      if (!s.workDays.includes(date.getDay())) continue;
      const slots: string[] = [];
      for (let h = s.workStart; h < s.workEnd; h++) {
        const start = new Date(date);
        start.setHours(h, 0, 0, 0);
        if (start.getTime() < now.getTime() + 2 * 3600_000) continue;
        const end = start.getTime() + s.sessionDuration * 60_000;
        const taken = busy.some((b) => {
          const bs = parseLocal(b.start).getTime();
          return bs < end && start.getTime() < bs + b.durationMin * 60_000;
        });
        if (!taken) slots.push(localDateTime(start));
      }
      out.push({ date, slots });
    }
    return out;
  }, [busy, s.workDays, s.workStart, s.workEnd, s.sessionDuration]);

  const current = days[day];

  return (
    <div className="min-h-svh">
      <PublicNav />
      <main className="mx-auto max-w-5xl px-4 pb-16 pt-32">
        <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"><ArrowLeft size={16} /> Voltar</Link>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="font-display text-5xl text-white sm:text-6xl">Agende sua consulta</h1>
          <p className="mt-2 text-slate-400">Sessões de {s.sessionDuration} minutos · {money(s.sessionPrice)} · presencial ou online</p>
        </motion.div>

        <AnimatePresence mode="wait">
          {sent ? (
            <motion.div key="ok" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="glass-strong mt-10 rounded-[2rem] p-10 text-center">
              <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-aqua-500/20 text-aqua-300"><CalendarCheck size={30} /></div>
              <h2 className="font-display text-4xl text-white">Solicitação enviada!</h2>
              <p className="mx-auto mt-3 max-w-md text-slate-300">Recebemos seu pedido para <b className="text-white">{slot && fmtDateTime(slot)}</b>. Você receberá a confirmação em breve pelo WhatsApp.</p>
              <a href={waLink(s.whatsapp, `Olá! Acabei de solicitar uma consulta para ${slot && fmtDateTime(slot)}.`)} target="_blank" rel="noreferrer">
                <Button variant="soft" className="mt-6"><MessageCircle size={16} /> Falar no WhatsApp</Button>
              </a>
            </motion.div>
          ) : (
            <motion.div key="form" className="mt-10 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
              <div className="glass min-w-0 rounded-[2rem] p-6">
                <p className="mb-3 text-xs font-medium uppercase tracking-wider text-slate-400">1. Escolha o dia</p>
                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
                  {days.map((d, i) => (
                    <button
                      key={ymd(d.date)}
                      onClick={() => { setDay(i); setSlot(null); }}
                      disabled={d.slots.length === 0}
                      className={cx(
                        'flex min-w-[4.5rem] flex-col items-center rounded-2xl border px-3 py-3 transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-30',
                        day === i ? 'border-aqua-400/60 bg-aqua-500/15 text-white' : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10',
                      )}
                    >
                      <span className="text-[11px] uppercase">{d.date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</span>
                      <span className="text-xl font-semibold">{d.date.getDate()}</span>
                      <span className="text-[10px] text-slate-500">{d.date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</span>
                    </button>
                  ))}
                </div>
                <p className="mb-3 mt-6 text-xs font-medium uppercase tracking-wider text-slate-400">2. Escolha o horário</p>
                {loading ? (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-11 animate-pulse rounded-2xl bg-white/5" />)}</div>
                ) : current && current.slots.length ? (
                  <motion.div key={day} initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.03 } } }} className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {current.slots.map((sl) => (
                      <motion.button
                        key={sl}
                        variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }}
                        onClick={() => setSlot(sl)}
                        className={cx('rounded-2xl border py-2.5 text-sm font-medium transition cursor-pointer', slot === sl ? 'border-transparent bg-gradient-to-r from-aqua-400 to-lilac-400 text-ink-950' : 'border-white/10 bg-white/5 text-slate-200 hover:border-aqua-400/40')}
                      >
                        {sl.slice(11)}
                      </motion.button>
                    ))}
                  </motion.div>
                ) : (
                  <p className="text-sm text-slate-500">Sem horários livres neste dia.</p>
                )}
              </div>

              <form
                className="glass min-w-0 space-y-4 rounded-[2rem] p-6"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!slot) return;
                  const f = new FormData(e.currentTarget);
                  setSending(true);
                  try {
                    await submitRequest({ kind: 'consulta', name: String(f.get('name')), phone: String(f.get('phone')), email: String(f.get('email') || '') || undefined, message: String(f.get('message') || '') || undefined, start: slot, modality });
                    setSent(true);
                  } finally {
                    setSending(false);
                  }
                }}
              >
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">3. Seus dados</p>
                <div className="grid grid-cols-2 gap-2">
                  {(['presencial', 'online'] as const).map((m) => (
                    <button type="button" key={m} onClick={() => setModality(m)} className={cx('flex items-center justify-center gap-2 rounded-2xl border py-2.5 text-sm capitalize transition cursor-pointer', modality === m ? 'border-aqua-400/60 bg-aqua-500/15 text-white' : 'border-white/10 bg-white/5 text-slate-400')}>
                      {m === 'online' ? <Laptop size={15} /> : <MapPin size={15} />} {m}
                    </button>
                  ))}
                </div>
                <Field label="Nome completo"><Input name="name" required autoComplete="name" /></Field>
                <Field label="WhatsApp"><Input name="phone" required type="tel" autoComplete="tel" placeholder="(85) 9 0000-0000" /></Field>
                <Field label="E-mail (opcional)"><Input name="email" type="email" autoComplete="email" /></Field>
                <Field label="Quer contar algo? (opcional)"><Textarea name="message" placeholder="O que te traz à terapia?" /></Field>
                <div className="rounded-2xl bg-white/5 p-3 text-sm text-slate-300">
                  {slot ? <>Horário escolhido: <b className="text-white">{fmtDateTime(slot)}</b></> : 'Selecione um horário ao lado.'}
                </div>
                <Button className="w-full" size="lg" disabled={!slot || sending}>Solicitar agendamento</Button>
                <p className="text-center text-xs text-slate-500">Seus dados são usados apenas para contato sobre a consulta.</p>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      <PublicFooter />
    </div>
  );
}
