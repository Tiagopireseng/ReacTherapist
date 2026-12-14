import { Check, Link2, MessageCircle, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { PixCharge } from '../../components/PixCharge';
import { useFeedback } from '../../components/feedback';
import { Badge, Button, Field, Input, Modal, Select, Textarea } from '../../components/ui';
import { uid } from '../../lib/db';
import { fmtDateTime, localDateTime, money, waLink } from '../../lib/format';
import { deleteAppointment, paymentLink, registerPayment, restorePayments, saveAppointment, saveRecurring, undoPayment } from '../../lib/ops';
import { useSettings } from '../../lib/settings';
import type { Appointment, AppointmentStatus, Patient, Payment, PaymentMethod } from '../../lib/types';

export const statusTone: Record<AppointmentStatus, 'aqua' | 'lilac' | 'ember' | 'slate' | 'coral'> = {
  agendado: 'lilac',
  confirmado: 'aqua',
  realizado: 'slate',
  faltou: 'coral',
  cancelado: 'slate',
};
export const statusLabel: Record<AppointmentStatus, string> = {
  agendado: 'Agendado',
  confirmado: 'Confirmado',
  realizado: 'Realizado',
  faltou: 'Faltou',
  cancelado: 'Cancelado',
};

export function StatusBadge({ a }: { a: Appointment }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      <Badge tone={statusTone[a.status]}>{statusLabel[a.status]}</Badge>
      {a.status !== 'cancelado' && (a.paid ? <Badge tone="aqua"><Check size={11} /> Pago</Badge> : a.status === 'realizado' || a.status === 'faltou' ? <Badge tone="ember">A receber</Badge> : null)}
    </span>
  );
}

export function AppointmentModal({
  open,
  onClose,
  initial,
  patients,
}: {
  open: boolean;
  onClose: () => void;
  initial: Partial<Appointment> | null;
  patients: Patient[];
}) {
  const s = useSettings();
  const { toast } = useFeedback();
  const editing = Boolean(initial?.id);
  const [busy, setBusy] = useState(false);
  if (!open || !initial) return <Modal open={false} onClose={onClose} title="">{null}</Modal>;

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Editar sessão' : 'Nova sessão'}>
      <form
        key={initial.id ?? initial.start}
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const patientId = String(f.get('patientId') || '');
          const p = patients.find((x) => x.id === patientId);
          const a: Appointment = {
            id: initial.id ?? uid(),
            patientId: p?.id,
            patientName: p?.name ?? String(f.get('patientName') || 'Paciente'),
            start: String(f.get('start')),
            durationMin: Number(f.get('durationMin')),
            modality: f.get('modality') as Appointment['modality'],
            status: f.get('status') as AppointmentStatus,
            price: Number(f.get('price')),
            paid: initial.paid ?? false,
            note: String(f.get('note') || '') || undefined,
            seriesId: initial.seriesId,
          };
          setBusy(true);
          const weeks = Number(f.get('repeat') || 1);
          if (!editing && weeks > 1) await saveRecurring({ ...a, id: undefined } as never, weeks);
          else await saveAppointment(a);
          setBusy(false);
          onClose();
          toast({ message: editing ? 'Sessão atualizada' : weeks > 1 ? `${weeks} sessões agendadas para ${a.patientName}` : `Sessão agendada para ${fmtDateTime(a.start)}` });
        }}
      >
        <Field label="Paciente">
          <Select name="patientId" defaultValue={initial.patientId ?? ''} onChange={(e) => {
            const p = patients.find((x) => x.id === e.target.value);
            const price = e.currentTarget.form?.elements.namedItem('price') as HTMLInputElement | null;
            if (p && price) price.value = String(p.sessionPrice);
          }}>
            <option value="">— Avulso / novo paciente —</option>
            {patients.filter((p) => p.status !== 'alta').map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>
        {!initial.patientId && <Field label="Nome (se avulso)"><Input name="patientName" defaultValue={initial.patientName} /></Field>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Data e hora"><Input name="start" type="datetime-local" required defaultValue={initial.start ?? localDateTime(new Date())} /></Field>
          <Field label="Duração (min)"><Input name="durationMin" type="number" min={15} step={5} defaultValue={initial.durationMin ?? s.sessionDuration} /></Field>
          <Field label="Modalidade">
            <Select name="modality" defaultValue={initial.modality ?? 'presencial'}><option value="presencial">Presencial</option><option value="online">Online</option></Select>
          </Field>
          <Field label="Valor (R$)"><Input name="price" type="number" min={0} step="0.01" defaultValue={initial.price ?? s.sessionPrice} /></Field>
          <Field label="Status">
            <Select name="status" defaultValue={initial.status ?? 'agendado'}>
              {Object.entries(statusLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field>
          {!editing && (
            <Field label="Repetir semanalmente">
              <Select name="repeat" defaultValue="1"><option value="1">Não repetir</option><option value="4">4 semanas</option><option value="8">8 semanas</option><option value="12">12 semanas</option></Select>
            </Field>
          )}
        </div>
        <Field label="Observação (não clínica)"><Textarea name="note" rows={2} defaultValue={initial.note} /></Field>
        <div className="flex flex-wrap justify-between gap-2 pt-2">
          {editing ? (
            <Button type="button" variant="danger" onClick={async () => {
              const removed = initial as Appointment;
              await deleteAppointment(removed.id);
              onClose();
              toast({ message: 'Sessão excluída', tone: 'info', action: { label: 'Desfazer', onClick: () => saveAppointment(removed) } });
            }}><Trash2 size={16} /> Excluir</Button>
          ) : <span />}
          <Button disabled={busy}>{editing ? 'Salvar' : 'Agendar'}</Button>
        </div>
      </form>
    </Modal>
  );
}

const methods: { v: PaymentMethod; l: string }[] = [
  { v: 'pix', l: 'Pix' },
  { v: 'cartao', l: 'Cartão' },
  { v: 'dinheiro', l: 'Dinheiro' },
  { v: 'transferencia', l: 'Transferência' },
];

export function ReceiveModal({ appointment, onClose, payments, patients }: { appointment: Appointment | null; onClose: () => void; payments: Payment[]; patients: Patient[] }) {
  const [method, setMethod] = useState<PaymentMethod>('pix');
  const { toast } = useFeedback();
  const [copied, setCopied] = useState(false);
  const a = appointment;
  const patient = patients.find((p) => p.id === a?.patientId);
  const desc = a ? `Sessao ${a.start.slice(0, 10).split('-').reverse().join('/')}` : '';
  const link = a ? paymentLink({ v: a.price, d: `Sessão de ${fmtDateTime(a.start)}`, t: a.id.slice(0, 25) }) : '';

  return (
    <Modal open={!!a} onClose={onClose} title={a?.paid ? 'Pagamento recebido' : 'Receber pagamento'}>
      {a && (
        <div className="space-y-5">
          <div className="flex items-center justify-between rounded-2xl bg-white/5 p-4">
            <div><p className="font-medium text-white">{a.patientName}</p><p className="text-sm text-slate-400">{fmtDateTime(a.start)}</p></div>
            <p className="text-xl font-semibold text-white">{money(a.price)}</p>
          </div>
          {a.paid ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-300">Esta sessão já está marcada como paga.</p>
              <Button variant="danger" onClick={async () => {
                const removed = await undoPayment(a, payments);
                onClose();
                toast({ message: 'Sessão marcada como não paga', tone: 'info', action: { label: 'Desfazer', onClick: () => restorePayments(a, removed) } });
              }}>Desfazer pagamento</Button>
            </div>
          ) : (
            <>
              <PixCharge amount={a.price} description={desc} txid={a.id} />
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="soft" size="sm" onClick={() => { navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>
                  <Link2 size={15} /> {copied ? 'Link copiado!' : 'Copiar link de pagamento'}
                </Button>
                {patient?.phone && (
                  <a href={waLink(patient.phone, `Olá, ${patient.name.split(' ')[0]}! Segue o link para pagamento da sessão de ${fmtDateTime(a.start)} (${money(a.price)}): ${link}`)} target="_blank" rel="noreferrer">
                    <Button type="button" variant="soft" size="sm"><MessageCircle size={15} /> Enviar por WhatsApp</Button>
                  </a>
                )}
              </div>
              <div className="border-t border-white/10 pt-4">
                <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-400">Confirmar recebimento via</p>
                <div className="mb-4 flex flex-wrap gap-2">
                  {methods.map((m) => (
                    <button key={m.v} onClick={() => setMethod(m.v)} className={`rounded-full border px-3.5 py-1.5 text-sm transition cursor-pointer ${method === m.v ? 'border-aqua-400/60 bg-aqua-500/15 text-white' : 'border-white/10 text-slate-400'}`}>{m.l}</button>
                  ))}
                </div>
                <Button className="w-full" onClick={async () => {
                  const p = await registerPayment(a, method);
                  onClose();
                  toast({ message: `${money(a.price)} de ${a.patientName.split(' ')[0]} registrado`, action: { label: 'Desfazer', onClick: () => undoPayment({ ...a, paid: true }, [p]).then(() => undefined) } });
                }}><Check size={16} /> Marcar como pago</Button>
              </div>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
