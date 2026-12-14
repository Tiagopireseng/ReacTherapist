import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, CalendarPlus, FileText, Pencil, Plus, Printer, Trash2, Wallet } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge, Button, Card, Empty, Field, Input, Modal, Select, Textarea, cx } from '../../components/ui';
import { db, uid, useCollection } from '../../lib/db';
import { fmtDate, fmtDateTime, initials, money, ymd } from '../../lib/format';
import { useSettings } from '../../lib/settings';
import type { CaseNote } from '../../lib/types';
import { PatientForm, statusTones } from './Patients';
import { AppointmentModal, ReceiveModal, StatusBadge } from './shared';
import { useFeedback } from '../../components/feedback';

type Tab = 'evolucoes' | 'sessoes' | 'dados';

function NoteForm({ patientId, initial, appointmentOptions, onDone }: { patientId: string; initial: Partial<CaseNote>; appointmentOptions: { id: string; label: string; date: string }[]; onDone: () => void }) {
  const [mood, setMood] = useState(initial.mood ?? 5);
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const now = new Date().toISOString();
        const note: CaseNote = {
          id: initial.id ?? uid(),
          patientId,
          appointmentId: String(f.get('appointmentId') || '') || undefined,
          date: String(f.get('date')),
          demand: String(f.get('demand') || ''),
          procedures: String(f.get('procedures') || ''),
          evolution: String(f.get('evolution') || ''),
          plan: String(f.get('plan') || ''),
          mood,
          tags: String(f.get('tags') || '').split(',').map((t) => t.trim().toLowerCase()).filter(Boolean),
          createdAt: initial.createdAt ?? now,
          updatedAt: now,
        };
        await db.put('notes', note);
        onDone();
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Data"><Input name="date" type="date" required defaultValue={initial.date ?? ymd(new Date())} /></Field>
        <Field label="Sessão vinculada">
          <Select name="appointmentId" defaultValue={initial.appointmentId ?? ''}>
            <option value="">— Nenhuma —</option>
            {appointmentOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </Select>
        </Field>
      </div>
      <Field label="Demanda / conteúdo trazido"><Textarea name="demand" defaultValue={initial.demand} placeholder="O que o paciente trouxe para a sessão" /></Field>
      <Field label="Procedimentos / intervenções"><Textarea name="procedures" defaultValue={initial.procedures} placeholder="Técnicas e recursos utilizados" /></Field>
      <Field label="Evolução"><Textarea name="evolution" rows={4} defaultValue={initial.evolution} placeholder="Percepções clínicas sobre o processo" /></Field>
      <Field label="Encaminhamentos / plano"><Textarea name="plan" rows={2} defaultValue={initial.plan} placeholder="Próximos passos, tarefas, encaminhamentos" /></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={`Bem-estar relatado: ${mood}/10`}>
          <input type="range" min={1} max={10} value={mood} onChange={(e) => setMood(Number(e.target.value))} className="w-full accent-aqua-400" />
        </Field>
        <Field label="Marcadores" hint="Separados por vírgula"><Input name="tags" defaultValue={initial.tags?.join(', ')} placeholder="ansiedade, sono" /></Field>
      </div>
      <div className="flex justify-end"><Button>Salvar evolução</Button></div>
    </form>
  );
}

export default function PatientDetail() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const nav = useNavigate();
  const s = useSettings();
  const { items: patients, loading } = useCollection('patients');
  const { items: appointments } = useCollection('appointments');
  const { items: notes } = useCollection('notes');
  const { items: payments } = useCollection('payments');
  const [tab, setTab] = useState<Tab>('evolucoes');
  const [noteDraft, setNoteDraft] = useState<Partial<CaseNote> | null>(null);
  const [editing, setEditing] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const [receivingId, setReceivingId] = useState<string | null>(null);
  const { toast, confirm } = useFeedback();

  const patient = patients.find((p) => p.id === id);
  const sessions = useMemo(() => appointments.filter((a) => a.patientId === id).sort((a, b) => b.start.localeCompare(a.start)), [appointments, id]);
  const pNotes = useMemo(() => notes.filter((n) => n.patientId === id).sort((a, b) => b.date.localeCompare(a.date)), [notes, id]);
  const moodData = [...pNotes].reverse().filter((n) => n.mood).map((n) => ({ date: fmtDate(n.date, { day: '2-digit', month: 'short' }), mood: n.mood }));
  const owed = sessions.filter((a) => !a.paid && (a.status === 'realizado' || a.status === 'faltou'));
  const paidTotal = payments.filter((p) => p.patientId === id).reduce((t, p) => t + p.amount, 0);

  // Open the note form when arriving from the agenda (?nova=<appointmentId>)
  const fromAppt = params.get('nova');
  useEffect(() => {
    if (!fromAppt || appointments.length === 0) return;
    const existing = notes.find((n) => n.appointmentId === fromAppt);
    const a = appointments.find((x) => x.id === fromAppt);
    setNoteDraft(existing ?? { appointmentId: fromAppt, date: a?.start.slice(0, 10) });
    setParams({}, { replace: true });
  }, [fromAppt, appointments, notes, setParams]);

  if (loading) return null;
  if (!patient) return <Card><Empty icon={<FileText />} title="Paciente não encontrado" action={<Link to="/app/pacientes"><Button size="sm">Voltar</Button></Link>} /></Card>;

  const apptOptions = sessions.filter((a) => a.status === 'realizado' || a.status === 'confirmado' || a.status === 'agendado').map((a) => ({ id: a.id, label: fmtDateTime(a.start), date: a.start.slice(0, 10) }));
  const tabs: { k: Tab; l: string }[] = [
    { k: 'evolucoes', l: `Evoluções (${pNotes.length})` },
    { k: 'sessoes', l: `Sessões (${sessions.length})` },
    { k: 'dados', l: 'Dados' },
  ];

  return (
    <div className="print-area">
      <Link to="/app/pacientes" className="no-print mb-4 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"><ArrowLeft size={16} /> Pacientes</Link>

      <Card className="mb-6 p-6">
        <div className="flex flex-wrap items-center gap-5">
          <span className="grid h-16 w-16 place-items-center rounded-3xl bg-gradient-to-br from-aqua-400/40 to-lilac-400/40 text-xl font-semibold text-white ring-1 ring-white/15">{initials(patient.name)}</span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-4xl text-white">{patient.name}</h1>
              <Badge tone={statusTones[patient.status]}>{patient.status}</Badge>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              {[patient.phone, patient.email, patient.birthDate && `Nasc. ${fmtDate(patient.birthDate)}`].filter(Boolean).join(' · ')}
            </p>
          </div>
          <div className="no-print flex flex-wrap gap-2">
            <Button variant="soft" size="sm" onClick={() => setScheduling(true)}><CalendarPlus size={15} /> Agendar</Button>
            <Button variant="soft" size="sm" onClick={() => window.print()}><Printer size={15} /> Imprimir prontuário</Button>
            <Button size="sm" onClick={() => setNoteDraft({})}><Plus size={15} /> Evolução</Button>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Sessões realizadas', String(sessions.filter((a) => a.status === 'realizado').length)],
            ['Valor da sessão', money(patient.sessionPrice)],
            ['Total pago', money(paidTotal)],
            ['Em aberto', money(owed.reduce((t, a) => t + a.price, 0))],
          ].map(([l, v]) => (
            <div key={l} className="rounded-2xl bg-white/5 p-3"><p className="text-xs text-slate-500">{l}</p><p className="mt-1 text-lg font-semibold text-white">{v}</p></div>
          ))}
        </div>
        {patient.mainComplaint && <p className="mt-4 rounded-2xl bg-white/5 p-3 text-sm text-slate-300"><span className="text-slate-500">Demanda inicial: </span>{patient.mainComplaint}</p>}
      </Card>

      <div className="no-print mb-5 flex gap-1 overflow-x-auto">
        {tabs.map((t) => (
          <button key={t.k} onClick={() => setTab(t.k)} className={cx('relative rounded-full px-4 py-2 text-sm transition cursor-pointer whitespace-nowrap', tab === t.k ? 'text-white' : 'text-slate-400 hover:text-white')}>
            {tab === t.k && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-full bg-white/10 ring-1 ring-white/10" />}
            <span className="relative">{t.l}</span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          {tab === 'evolucoes' && (
            <div className="grid gap-6 lg:grid-cols-[1fr_20rem] [&>*]:min-w-0">
              <div className="space-y-4">
                {pNotes.length === 0 && <Card><Empty icon={<FileText />} title="Nenhuma evolução registrada" text="Registre a evolução após cada sessão para manter o prontuário em dia." action={<Button size="sm" onClick={() => setNoteDraft({})}>Escrever primeira evolução</Button>} /></Card>}
                {pNotes.map((n) => (
                  <Card key={n.id} className="break-inside-avoid">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white">{fmtDate(n.date, { weekday: 'short', day: '2-digit', month: 'long', year: 'numeric' })}</span>
                        {n.mood && <Badge tone="aqua">Bem-estar {n.mood}/10</Badge>}
                        {n.tags.map((t) => <Badge key={t} tone="lilac">{t}</Badge>)}
                      </div>
                      <div className="no-print flex gap-1">
                        <Button size="icon" variant="ghost" aria-label="Editar evolução" onClick={() => setNoteDraft(n)}><Pencil size={16} /></Button>
                        <Button size="icon" variant="ghost" aria-label="Excluir evolução" onClick={async () => { await db.remove('notes', n.id); toast({ message: 'Evolução excluída', tone: 'info', action: { label: 'Desfazer', onClick: () => db.put('notes', n) } }); }}><Trash2 size={16} /></Button>
                      </div>
                    </div>
                    <dl className="grid gap-3 text-sm sm:grid-cols-2">
                      {([['Demanda', n.demand], ['Procedimentos', n.procedures], ['Evolução', n.evolution], ['Plano', n.plan]] as const).filter(([, v]) => v).map(([k, v]) => (
                        <div key={k} className={k === 'Evolução' ? 'sm:col-span-2' : ''}>
                          <dt className="text-xs uppercase tracking-wider text-slate-500">{k}</dt>
                          <dd className="mt-1 whitespace-pre-wrap leading-relaxed text-slate-200">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </Card>
                ))}
              </div>
              <div className="no-print space-y-4">
                <Card>
                  <h3 className="font-semibold text-white">Bem-estar ao longo do tempo</h3>
                  <p className="mb-3 text-xs text-slate-500">Autorrelato do paciente, escala de 1 a 10</p>
                  {moodData.length < 2 ? <p className="text-sm text-slate-500">Registre ao menos duas evoluções com bem-estar para ver a curva.</p> : (
                    <div className="h-48">
                      <ResponsiveContainer>
                        <LineChart data={moodData} margin={{ top: 8, right: 8, bottom: 0, left: -28 }}>
                          <CartesianGrid stroke="rgb(255 255 255 / 0.06)" vertical={false} />
                          <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={16} />
                          <YAxis domain={[0, 10]} ticks={[0, 5, 10]} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                          <Tooltip cursor={{ stroke: 'rgb(255 255 255 / 0.25)' }} contentStyle={{ background: '#151b33', border: '1px solid rgb(255 255 255 / 0.12)', borderRadius: 12, color: '#e2e8f0' }} formatter={(v) => [`${v}/10`, 'Bem-estar']} />
                          <Line type="monotone" dataKey="mood" stroke="#0fb3a3" strokeWidth={2} dot={{ r: 4, fill: '#0fb3a3', stroke: '#0d1224', strokeWidth: 2 }} activeDot={{ r: 6 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </Card>
                <Card>
                  <h3 className="mb-2 font-semibold text-white">Sigilo</h3>
                  <p className="text-xs leading-relaxed text-slate-400">Os registros documentais devem ser mantidos por no mínimo 5 anos (Resolução CFP nº 01/2009). Compartilhe apenas o necessário e com consentimento.</p>
                </Card>
              </div>
            </div>
          )}

          {tab === 'sessoes' && (
            <Card className="p-0">
              {sessions.length === 0 ? <Empty icon={<CalendarPlus />} title="Nenhuma sessão" action={<Button size="sm" onClick={() => setScheduling(true)}>Agendar</Button>} /> : (
                <div className="divide-y divide-white/5">
                  {sessions.map((a) => (
                    <div key={a.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                      <span className="w-44 text-sm text-white">{fmtDateTime(a.start)}</span>
                      <span className="text-sm capitalize text-slate-500">{a.modality}</span>
                      <span className="flex-1"><StatusBadge a={a} /></span>
                      <span className="text-sm text-slate-300">{money(a.price)}</span>
                      {a.status !== 'cancelado' && <Button size="sm" variant="soft" className="no-print" onClick={() => setReceivingId(a.id)}><Wallet size={14} /> {a.paid ? 'Pago' : 'Receber'}</Button>}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {tab === 'dados' && (
            <Card className="max-w-2xl p-6">
              {editing ? <PatientForm initial={patient} onDone={() => setEditing(false)} /> : (
                <div className="space-y-4">
                  <dl className="grid gap-4 text-sm sm:grid-cols-2">
                    {([['Telefone', patient.phone], ['E-mail', patient.email], ['CPF', patient.cpf], ['Nascimento', patient.birthDate && fmtDate(patient.birthDate)], ['Contato de emergência', patient.emergencyContact], ['Paciente desde', fmtDate(patient.createdAt.slice(0, 10))]] as const).map(([k, v]) => (
                      <div key={k}><dt className="text-xs uppercase tracking-wider text-slate-500">{k}</dt><dd className="mt-1 text-slate-200">{v || '—'}</dd></div>
                    ))}
                  </dl>
                  <div className="flex justify-between pt-2">
                    <Button variant="danger" size="sm" onClick={async () => {
                      const ok = await confirm({
                        title: 'Excluir paciente?',
                        message: <>O cadastro de <b className="text-white">{patient.name}</b> e as {pNotes.length} evoluções do prontuário serão apagados <b className="text-white">definitivamente</b>. Lembre que o CFP exige guardar registros por 5 anos; para encerrar o acompanhamento, prefira marcar como <i>alta</i>.</>,
                        confirmLabel: 'Excluir definitivamente',
                        danger: true,
                        requireText: patient.name,
                      });
                      if (!ok) return;
                      for (const n of pNotes) await db.remove('notes', n.id);
                      await db.remove('patients', patient.id);
                      nav('/app/pacientes');
                      toast({ message: 'Paciente excluído', tone: 'info' });
                    }}><Trash2 size={14} /> Excluir paciente</Button>
                    <Button size="sm" onClick={() => setEditing(true)}><Pencil size={14} /> Editar dados</Button>
                  </div>
                </div>
              )}
            </Card>
          )}
        </motion.div>
      </AnimatePresence>

      <p className="mt-8 hidden text-xs print:block">{s.therapistName} — {s.crp} · Documento sigiloso</p>

      <Modal wide open={!!noteDraft} onClose={() => setNoteDraft(null)} title={noteDraft?.id ? 'Editar evolução' : 'Nova evolução'}>
        {noteDraft && <NoteForm key={noteDraft.id ?? noteDraft.appointmentId ?? 'new'} patientId={id} initial={noteDraft} appointmentOptions={apptOptions} onDone={() => { toast({ message: noteDraft.id ? 'Evolução atualizada' : 'Evolução registrada no prontuário' }); setNoteDraft(null); }} />}
      </Modal>
      <AppointmentModal open={scheduling} onClose={() => setScheduling(false)} initial={scheduling ? { patientId: patient.id, patientName: patient.name, price: patient.sessionPrice } : null} patients={patients} />
      <ReceiveModal appointment={sessions.find((a) => a.id === receivingId) ?? null} onClose={() => setReceivingId(null)} payments={payments} patients={patients} />
    </div>
  );
}
