import { motion } from 'framer-motion';
import { ArrowRight, CalendarClock, CircleDollarSign, FileText, Inbox, Laptop, MapPin, TrendingUp, Users } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, Empty, PageHeader, Stat, fadeUp } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { useCollection } from '../../lib/db';
import { fmtDateTime, fmtTime, monthKey, money, ymd } from '../../lib/format';
import { useSettings } from '../../lib/settings';
import type { Appointment } from '../../lib/types';
import { ReceiveModal, StatusBadge } from './shared';

export default function Dashboard() {
  const { user } = useAuth();
  const s = useSettings();
  const { items: appointments } = useCollection('appointments');
  const { items: payments } = useCollection('payments');
  const { items: expenses } = useCollection('expenses');
  const { items: patients } = useCollection('patients');
  const { items: notes } = useCollection('notes');
  const { items: requests } = useCollection('requests');
  const [receiving, setReceiving] = useState<Appointment | null>(null);

  const now = new Date();
  const today = ymd(now);
  const month = today.slice(0, 7);
  const todays = appointments.filter((a) => a.start.startsWith(today) && a.status !== 'cancelado').sort((a, b) => a.start.localeCompare(b.start));
  const income = payments.filter((p) => monthKey(p.date) === month).reduce((t, p) => t + p.amount, 0);
  const spent = expenses.filter((e) => monthKey(e.date) === month).reduce((t, e) => t + e.amount, 0);
  const receivable = appointments.filter((a) => !a.paid && (a.status === 'realizado' || a.status === 'faltou'));
  const receivableTotal = receivable.reduce((t, a) => t + a.price, 0);
  const noteIds = new Set(notes.map((n) => n.appointmentId));
  const missingNotes = appointments
    .filter((a) => a.status === 'realizado' && a.patientId && !noteIds.has(a.id))
    .sort((a, b) => b.start.localeCompare(a.start))
    .slice(0, 5);
  const newRequests = requests.filter((r) => r.status === 'novo');
  const hour = now.getHours();
  const greet = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
  const firstName = user?.demo ? s.therapistName.split(' ')[0] : (user?.email.split('@')[0] ?? '');

  return (
    <>
      <PageHeader title={`${greet}, ${firstName}`} subtitle={now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[
          <Stat key="1" label="Sessões hoje" value={String(todays.length)} hint={todays[0] ? `Próxima às ${fmtTime(todays.find((a) => a.start >= `${today}T${String(hour).padStart(2, '0')}`)?.start ?? todays[0].start)}` : 'Agenda livre'} icon={<CalendarClock size={18} />} />,
          <Stat key="2" label="Recebido no mês" value={money(income)} hint={`Lucro: ${money(income - spent)}`} icon={<TrendingUp size={18} />} />,
          <Stat key="3" label="A receber" value={money(receivableTotal)} hint={`${receivable.length} sessões em aberto`} icon={<CircleDollarSign size={18} />} accent="ember" />,
          <Stat key="4" label="Pacientes ativos" value={String(patients.filter((p) => p.status === 'ativo').length)} hint={`${patients.length} no total`} icon={<Users size={18} />} accent="lilac" />,
        ].map((c, i) => <motion.div key={i} custom={i} variants={fadeUp} initial="hidden" animate="show">{c}</motion.div>)}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3 [&>*]:min-w-0">
        <Card className="xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Hoje</h2>
            <Link to="/app/agenda" className="flex items-center gap-1 text-sm text-aqua-300 hover:underline">Agenda completa <ArrowRight size={14} /></Link>
          </div>
          {todays.length === 0 ? <Empty icon={<CalendarClock />} title="Nenhuma sessão hoje" text="Aproveite para atualizar prontuários ou descansar." /> : (
            <div className="relative space-y-3 before:absolute before:bottom-3 before:left-[2.6rem] before:top-3 before:w-px before:bg-white/10">
              {todays.map((a) => (
                <div key={a.id} className="relative flex items-center gap-4">
                  <span className="w-12 text-right text-sm font-semibold text-white">{fmtTime(a.start)}</span>
                  <span className="relative z-10 h-3 w-3 rounded-full bg-gradient-to-br from-aqua-300 to-lilac-400 ring-4 ring-ink-900" />
                  <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/5 p-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-white">{a.patientName}</p>
                      <p className="flex items-center gap-1 text-xs text-slate-400">{a.modality === 'online' ? <Laptop size={12} /> : <MapPin size={12} />} <span className="capitalize">{a.modality}</span> · {a.durationMin} min</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge a={a} />
                      {!a.paid && <Button size="sm" variant="soft" onClick={() => setReceiving(a)}>Receber</Button>}
                      {a.patientId && <Link to={`/app/pacientes/${a.patientId}?nova=${a.id}`}><Button size="icon" variant="ghost" aria-label="Escrever evolução"><FileText size={16} /></Button></Link>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Solicitações</h2>
              {newRequests.length > 0 && <Badge tone="ember">{newRequests.length} novas</Badge>}
            </div>
            {newRequests.length === 0 ? <p className="text-sm text-slate-500">Nenhuma solicitação pendente.</p> : (
              <div className="space-y-2">
                {newRequests.slice(0, 3).map((r) => (
                  <Link key={r.id} to="/app/solicitacoes" className="flex items-center gap-3 rounded-2xl bg-white/5 p-3 transition hover:bg-white/10">
                    <Inbox size={16} className="text-ember-300" />
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm text-white">{r.name}</span><span className="text-xs text-slate-500">{r.kind === 'evento' ? 'Inscrição em evento' : r.start ? fmtDateTime(r.start) : 'Consulta'}</span></span>
                  </Link>
                ))}
              </div>
            )}
          </Card>
          <Card>
            <h2 className="mb-3 text-lg font-semibold text-white">Evoluções pendentes</h2>
            {missingNotes.length === 0 ? <p className="text-sm text-slate-500">Todos os prontuários em dia. ✨</p> : (
              <div className="space-y-2">
                {missingNotes.map((a) => (
                  <Link key={a.id} to={`/app/pacientes/${a.patientId}?nova=${a.id}`} className="flex items-center gap-3 rounded-2xl bg-white/5 p-3 transition hover:bg-white/10">
                    <FileText size={16} className="text-lilac-300" />
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm text-white">{a.patientName}</span><span className="text-xs text-slate-500">{fmtDateTime(a.start)}</span></span>
                    <ArrowRight size={14} className="text-slate-500" />
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
      <ReceiveModal appointment={receiving} onClose={() => setReceiving(null)} payments={payments} patients={patients} />
    </>
  );
}
