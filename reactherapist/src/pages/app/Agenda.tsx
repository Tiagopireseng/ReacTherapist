import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, FileText, Laptop, List, MapPin, Pencil, Plus, Wallet, LayoutGrid } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, Modal, PageHeader, cx } from '../../components/ui';
import { useCollection } from '../../lib/db';
import { addDays, fmtDateTime, fmtTime, money, parseLocal, startOfWeek, ymd } from '../../lib/format';
import { saveAppointment } from '../../lib/ops';
import { useSettings } from '../../lib/settings';
import type { Appointment, AppointmentStatus } from '../../lib/types';
import { AppointmentModal, ReceiveModal, StatusBadge, statusLabel } from './shared';
import { useFeedback } from '../../components/feedback';

const HOUR_PX = 64;
const blockStyle: Record<AppointmentStatus, string> = {
  agendado: 'from-lilac-500/35 to-lilac-500/15 border-lilac-400/40',
  confirmado: 'from-aqua-500/35 to-aqua-500/15 border-aqua-400/40',
  realizado: 'from-white/12 to-white/5 border-white/15',
  faltou: 'from-coral-500/30 to-coral-500/10 border-coral-500/40',
  cancelado: 'from-white/5 to-white/0 border-white/10 opacity-50 line-through',
};

export default function Agenda() {
  const s = useSettings();
  const { items: appointments } = useCollection('appointments');
  const { items: patients } = useCollection('patients');
  const { items: payments } = useCollection('payments');
  const [anchor, setAnchor] = useState(() => startOfWeek(new Date()));
  const [view, setView] = useState<'grid' | 'list'>(() => (window.innerWidth < 768 ? 'list' : 'grid'));
  const [editing, setEditing] = useState<Partial<Appointment> | null>(null);
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [receiving, setReceiving] = useState<Appointment | null>(null);
  const { toast } = useFeedback();

  const showWeekend = s.workDays.includes(6) || s.workDays.includes(0);
  const days = Array.from({ length: showWeekend ? 7 : 5 }, (_, i) => addDays(anchor, i));
  const hours = Array.from({ length: Math.max(1, s.workEnd - s.workStart + 1) }, (_, i) => s.workStart + i);
  const weekEnd = ymd(addDays(anchor, 7));
  const week = useMemo(
    () => appointments.filter((a) => a.start >= ymd(anchor) && a.start < weekEnd).sort((a, b) => a.start.localeCompare(b.start)),
    [appointments, anchor, weekEnd],
  );
  const today = ymd(new Date());
  const weekRevenue = week.filter((a) => a.status !== 'cancelado').reduce((t, a) => t + a.price, 0);
  const sel = selected && appointments.find((a) => a.id === selected.id);

  const quick = async (a: Appointment, status: AppointmentStatus) => {
    await saveAppointment({ ...a, status });
    setSelected({ ...a, status });
    toast({ message: `${a.patientName.split(' ')[0]}: ${statusLabel[status].toLowerCase()}`, action: { label: 'Desfazer', onClick: () => saveAppointment(a) } });
  };

  return (
    <>
      <PageHeader
        title="Agenda"
        subtitle={`${week.filter((a) => a.status !== 'cancelado').length} sessões nesta semana · ${money(weekRevenue)} previstos`}
        actions={
          <>
            <div className="glass flex rounded-full p-1">
              <button aria-label="Ver em grade" aria-pressed={view === 'grid'} onClick={() => setView('grid')} className={cx('grid h-10 w-11 place-items-center rounded-full cursor-pointer', view === 'grid' ? 'bg-white/10 text-white' : 'text-slate-400')}><LayoutGrid size={16} /></button>
              <button aria-label="Ver em lista" aria-pressed={view === 'list'} onClick={() => setView('list')} className={cx('grid h-10 w-11 place-items-center rounded-full cursor-pointer', view === 'list' ? 'bg-white/10 text-white' : 'text-slate-400')}><List size={16} /></button>
            </div>
            <Button onClick={() => setEditing({})}><Plus size={16} /> Nova sessão</Button>
          </>
        }
      />

      <div className="mb-4 flex items-center gap-2">
         <Button variant="soft" size="icon" aria-label="Semana anterior" onClick={() => setAnchor(addDays(anchor, -7))}><ChevronLeft size={16} /></Button>
        <Button variant="soft" onClick={() => setAnchor(startOfWeek(new Date()))}>Hoje</Button>
         <Button variant="soft" size="icon" aria-label="Próxima semana" onClick={() => setAnchor(addDays(anchor, 7))}><ChevronRight size={16} /></Button>
        <span className="ml-2 font-medium text-white">
          {anchor.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })} – {addDays(anchor, days.length - 1).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
        </span>
      </div>

      {view === 'grid' ? (
        <Card className="overflow-x-auto p-0">
          <div className="min-w-[760px]">
            <div className="grid border-b border-white/10" style={{ gridTemplateColumns: `64px repeat(${days.length}, 1fr)` }}>
              <div />
              {days.map((d) => (
                <div key={d.toISOString()} className={cx('py-3 text-center', ymd(d) === today && 'text-aqua-300')}>
                  <div className="text-xs uppercase text-slate-500">{d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</div>
                  <div className={cx('mx-auto mt-1 grid h-9 w-9 place-items-center rounded-full text-lg font-semibold', ymd(d) === today ? 'bg-aqua-400 text-ink-950' : 'text-white')}>{d.getDate()}</div>
                </div>
              ))}
            </div>
            <div className="relative grid" style={{ gridTemplateColumns: `64px repeat(${days.length}, 1fr)` }}>
              <div>
                {hours.map((h) => <div key={h} style={{ height: HOUR_PX }} className="pr-2 pt-1 text-right text-xs text-slate-500">{h}:00</div>)}
              </div>
              {days.map((d) => {
                const key = ymd(d);
                const dayAppts = week.filter((a) => a.start.startsWith(key));
                return (
                  <div key={key} className={cx('relative border-l border-white/5', ymd(d) === today && 'bg-aqua-500/[0.03]')}>
                    {hours.map((h) => (
                      <button
                        key={h}
                        aria-label={`Agendar ${key} às ${h}:00`}
                        style={{ height: HOUR_PX }}
                        className="group block w-full border-t border-white/5 transition hover:bg-white/[0.04] cursor-pointer"
                        onClick={() => setEditing({ start: `${key}T${String(h).padStart(2, '0')}:00` })}
                      >
                        <Plus size={14} className="mx-auto text-transparent group-hover:text-slate-500" />
                      </button>
                    ))}
                    {dayAppts.map((a) => {
                      const st = parseLocal(a.start);
                      const top = (st.getHours() + st.getMinutes() / 60 - s.workStart) * HOUR_PX;
                      const height = Math.max(28, (a.durationMin / 60) * HOUR_PX - 4);
                      return (
                        <motion.button
                          key={a.id}
                          layoutId={a.id}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          whileHover={{ scale: 1.03 }}
                          onClick={() => setSelected(a)}
                          style={{ top: top + 2, height }}
                          className={cx('absolute inset-x-1 overflow-hidden rounded-xl border bg-gradient-to-br px-2 py-1 text-left backdrop-blur-md cursor-pointer', blockStyle[a.status])}
                        >
                          <div className="flex items-center gap-1 text-[11px] text-slate-300">
                            {fmtTime(a.start)} {a.modality === 'online' ? <Laptop size={11} /> : <MapPin size={11} />}
                            {a.paid && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-aqua-300" title="Pago" />}
                          </div>
                          <div className="truncate text-xs font-medium text-white">{a.patientName}</div>
                        </motion.button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      ) : (
        <div className="space-y-6">
          {days.map((d) => {
            const list = week.filter((a) => a.start.startsWith(ymd(d)));
            return (
              <div key={d.toISOString()}>
                <p className={cx('mb-2 text-sm font-medium first-letter:uppercase', ymd(d) === today ? 'text-aqua-300' : 'text-slate-400')}>{d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}</p>
                {list.length === 0 ? <p className="text-sm text-slate-600">Livre</p> : (
                  <div className="space-y-2">
                    {list.map((a) => (
                      <button key={a.id} onClick={() => setSelected(a)} className="glass flex w-full items-center gap-4 rounded-2xl p-4 text-left transition hover:bg-white/10 cursor-pointer">
                        <span className="text-lg font-semibold text-white">{fmtTime(a.start)}</span>
                        <span className="min-w-0 flex-1"><span className="block truncate text-white">{a.patientName}</span><span className="text-xs capitalize text-slate-500">{a.modality} · {a.durationMin} min</span></span>
                        <StatusBadge a={a} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={!!sel} onClose={() => setSelected(null)} title={sel?.patientName ?? ''}>
        {sel && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-300">
              <span>{fmtDateTime(sel.start)}</span>·<span>{sel.durationMin} min</span>·<span className="capitalize">{sel.modality}</span>·<span>{money(sel.price)}</span>
            </div>
            <StatusBadge a={sel} />
            {sel.note && <p className="rounded-2xl bg-white/5 p-3 text-sm text-slate-300">{sel.note}</p>}
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-400">Atualizar status</p>
              <div className="flex flex-wrap gap-2">
                {(['confirmado', 'realizado', 'faltou', 'cancelado'] as const).map((st) => (
                  <Button key={st} size="sm" variant={sel.status === st ? 'primary' : 'soft'} onClick={() => quick(sel, st)} className="capitalize">{st}</Button>
                ))}
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              <Button variant="soft" onClick={() => { setEditing(sel); setSelected(null); }}><Pencil size={15} /> Editar</Button>
              <Button variant="soft" onClick={() => { setReceiving(sel); setSelected(null); }}><Wallet size={15} /> {sel.paid ? 'Pagamento' : 'Receber'}</Button>
              {sel.patientId ? (
                <Link to={`/app/pacientes/${sel.patientId}?nova=${sel.id}`}><Button variant="soft" className="w-full"><FileText size={15} /> Evolução</Button></Link>
              ) : <Badge>Paciente avulso</Badge>}
            </div>
          </div>
        )}
      </Modal>
      <AppointmentModal open={!!editing} initial={editing} onClose={() => setEditing(null)} patients={patients} />
      <ReceiveModal appointment={receiving && (appointments.find((a) => a.id === receiving.id) ?? receiving)} onClose={() => setReceiving(null)} payments={payments} patients={patients} />
    </>
  );
}

