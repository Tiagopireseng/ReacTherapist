import { motion } from 'framer-motion';
import { Check, Inbox, MessageCircle, PartyPopper, X } from 'lucide-react';
import { useState } from 'react';
import { Badge, Button, Card, Empty, PageHeader, cx } from '../../components/ui';
import { useFeedback } from '../../components/feedback';
import { db, uid, useCollection } from '../../lib/db';
import { fmtDateTime, onlyDigits, waLink } from '../../lib/format';
import { deleteAppointment, saveAppointment } from '../../lib/ops';
import { useSettings } from '../../lib/settings';
import type { BookingRequest } from '../../lib/types';

export default function Requests() {
  const s = useSettings();
  const { items: requests } = useCollection('requests');
  const { items: patients } = useCollection('patients');
  const { items: events } = useCollection('events');
  const { items: busy } = useCollection('busy');
  const [show, setShow] = useState<'novo' | 'todos'>('novo');
  const { toast, confirm } = useFeedback();
  const list = requests.filter((r) => show === 'todos' || r.status === 'novo').sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const accept = async (r: BookingRequest) => {
    if (r.kind === 'consulta' && r.start) {
      if (
        busy.some((b) => b.start === r.start) &&
        !(await confirm({ title: 'Horário ocupado', message: `Já existe uma sessão em ${fmtDateTime(r.start)}. Agendar ${r.name} mesmo assim?`, confirmLabel: 'Agendar mesmo assim' }))
      )
        return;
      let patient = patients.find((p) => p.phone && onlyDigits(p.phone) === onlyDigits(r.phone));
      const isNew = !patient;
      if (!patient) {
        patient = { id: uid(), name: r.name, phone: r.phone, email: r.email, sessionPrice: s.sessionPrice, status: 'ativo', mainComplaint: r.message, createdAt: new Date().toISOString() };
        await db.put('patients', patient);
      }
      const apptId = uid();
      await saveAppointment({ id: apptId, patientId: patient.id, patientName: patient.name, start: r.start, durationMin: s.sessionDuration, modality: r.modality ?? 'presencial', status: 'confirmado', price: patient.sessionPrice, paid: false });
      await db.put('requests', { ...r, status: 'aceito' });
      const pid = patient.id;
      toast({
        message: `${r.name.split(' ')[0]} agendado(a) para ${fmtDateTime(r.start)}${isNew ? ' e cadastrado(a)' : ''}`,
        action: {
          label: 'Desfazer',
          onClick: async () => {
            await deleteAppointment(apptId);
            if (isNew) await db.remove('patients', pid);
            await db.put('requests', r);
          },
        },
      });
      return;
    }
    await db.put('requests', { ...r, status: 'aceito' });
    toast({ message: `Inscrição de ${r.name.split(' ')[0]} confirmada`, action: { label: 'Desfazer', onClick: () => db.put('requests', r) } });
  };

  return (
    <>
      <PageHeader
        title="Solicitações"
        subtitle="Pedidos de agendamento e inscrições em eventos vindos do site"
        actions={
          <div className="glass flex rounded-full p-1">
            {(['novo', 'todos'] as const).map((f) => (
              <button key={f} onClick={() => setShow(f)} className={cx('rounded-full px-4 py-1.5 text-sm transition cursor-pointer', show === f ? 'bg-white/10 text-white' : 'text-slate-400')}>{f === 'novo' ? 'Pendentes' : 'Todas'}</button>
            ))}
          </div>
        }
      />
      {list.length === 0 ? <Card><Empty icon={<Inbox />} title="Nenhuma solicitação pendente" text="Quando alguém pedir um horário pelo site, aparecerá aqui." /></Card> : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((r, i) => {
            const ev = events.find((e) => e.id === r.eventId);
            const msg = r.kind === 'consulta'
              ? `Olá, ${r.name.split(' ')[0]}! Aqui é ${s.therapistName}. Sua consulta para ${r.start ? fmtDateTime(r.start) : ''} está confirmada.`
              : `Olá, ${r.name.split(' ')[0]}! Sua inscrição em "${ev?.title ?? 'evento'}" está confirmada.`;
            return (
              <motion.div key={r.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <Card className="h-full">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-white">{r.name}</p>
                      <p className="text-sm text-slate-400">{r.phone}{r.email && ` · ${r.email}`}</p>
                    </div>
                    {r.kind === 'evento' ? <Badge tone="lilac"><PartyPopper size={11} /> Evento</Badge> : <Badge tone="aqua">Consulta</Badge>}
                  </div>
                  <div className="mt-4 rounded-2xl bg-white/5 p-3 text-sm">
                    {r.kind === 'consulta' ? (
                      <p className="text-white">{r.start && fmtDateTime(r.start)} · {r.modality}</p>
                    ) : <p className="text-white">{ev?.title ?? r.message}</p>}
                    {r.kind === 'consulta' && r.message && <p className="mt-2 text-slate-400">“{r.message}”</p>}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {r.status === 'novo' ? (
                      <>
                        <Button size="sm" onClick={() => accept(r)}><Check size={15} /> {r.kind === 'consulta' ? 'Aceitar e agendar' : 'Confirmar'}</Button>
                        <Button size="sm" variant="ghost" onClick={async () => { await db.put('requests', { ...r, status: 'recusado' }); toast({ message: 'Solicitação recusada', tone: 'info', action: { label: 'Desfazer', onClick: () => db.put('requests', r) } }); }}><X size={15} /> Recusar</Button>
                      </>
                    ) : <Badge tone={r.status === 'aceito' ? 'aqua' : 'slate'}>{r.status}</Badge>}
                    <a className="ml-auto" href={waLink(r.phone, msg)} target="_blank" rel="noreferrer"><Button size="sm" variant="soft"><MessageCircle size={15} /> WhatsApp</Button></a>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </>
  );
}
