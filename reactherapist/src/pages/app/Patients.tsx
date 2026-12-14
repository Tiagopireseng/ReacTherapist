import { motion } from 'framer-motion';
import { Phone, Plus, Search, Users } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge, Button, Card, Empty, Field, Input, Modal, PageHeader, Select, Textarea, cx } from '../../components/ui';
import { db, uid, useCollection } from '../../lib/db';
import { fmtDate, initials, localDateTime } from '../../lib/format';
import { useSettings } from '../../lib/settings';
import { useFeedback } from '../../components/feedback';
import type { Patient, PatientStatus } from '../../lib/types';

export const statusTones: Record<PatientStatus, 'aqua' | 'ember' | 'slate'> = { ativo: 'aqua', pausado: 'ember', alta: 'slate' };

export function PatientForm({ initial, onDone }: { initial?: Patient; onDone: (p: Patient) => void }) {
  const s = useSettings();
  const { toast } = useFeedback();
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const str = (k: string) => String(f.get(k) || '').trim() || undefined;
        const p: Patient = {
          id: initial?.id ?? uid(),
          name: str('name')!,
          phone: str('phone'),
          email: str('email'),
          birthDate: str('birthDate'),
          cpf: str('cpf'),
          emergencyContact: str('emergencyContact'),
          mainComplaint: str('mainComplaint'),
          sessionPrice: Number(f.get('sessionPrice')),
          status: f.get('status') as PatientStatus,
          createdAt: initial?.createdAt ?? new Date().toISOString(),
        };
        await db.put('patients', p);
        toast({ message: initial ? 'Dados atualizados' : `${p.name} cadastrado(a)` });
        onDone(p);
      }}
    >
      <Field label="Nome completo"><Input name="name" required defaultValue={initial?.name} /></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="WhatsApp"><Input name="phone" type="tel" defaultValue={initial?.phone} /></Field>
        <Field label="E-mail"><Input name="email" type="email" defaultValue={initial?.email} /></Field>
        <Field label="Nascimento"><Input name="birthDate" type="date" defaultValue={initial?.birthDate} /></Field>
        <Field label="CPF (para recibos)"><Input name="cpf" defaultValue={initial?.cpf} /></Field>
        <Field label="Valor da sessão (R$)"><Input name="sessionPrice" type="number" step="0.01" min={0} defaultValue={initial?.sessionPrice ?? s.sessionPrice} /></Field>
        <Field label="Status">
          <Select name="status" defaultValue={initial?.status ?? 'ativo'}><option value="ativo">Ativo</option><option value="pausado">Pausado</option><option value="alta">Alta</option></Select>
        </Field>
      </div>
      <Field label="Contato de emergência"><Input name="emergencyContact" defaultValue={initial?.emergencyContact} placeholder="Nome e telefone" /></Field>
      <Field label="Queixa principal / demanda inicial"><Textarea name="mainComplaint" defaultValue={initial?.mainComplaint} /></Field>
      <div className="flex justify-end"><Button>{initial ? 'Salvar alterações' : 'Cadastrar paciente'}</Button></div>
    </form>
  );
}

export default function Patients() {
  const { items: patients, loading } = useCollection('patients');
  const { items: appointments } = useCollection('appointments');
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<PatientStatus | 'todos'>('ativo');
  const [creating, setCreating] = useState(false);
  const nav = useNavigate();
  const now = localDateTime(new Date());

  const list = patients
    .filter((p) => filter === 'todos' || p.status === filter)
    .filter((p) => p.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader title="Pacientes" subtitle="Prontuários, histórico de sessões e pagamentos" actions={<Button onClick={() => setCreating(true)}><Plus size={16} /> Novo paciente</Button>} />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative min-w-60 flex-1">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar paciente…" className="pl-10" />
        </div>
        <div className="glass flex rounded-full p-1">
          {(['ativo', 'pausado', 'alta', 'todos'] as const).map((f) => (
            <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)} className={cx('min-h-10 rounded-full px-4 py-1.5 text-sm capitalize transition cursor-pointer', filter === f ? 'bg-white/10 text-white' : 'text-slate-400')}>{f}</button>
          ))}
        </div>
      </div>
      {!loading && list.length === 0 ? (
        <Card><Empty icon={<Users />} title="Nenhum paciente encontrado" action={<Button size="sm" onClick={() => setCreating(true)}>Cadastrar paciente</Button>} /></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((p, i) => {
            const next = appointments.filter((a) => a.patientId === p.id && a.start >= now && a.status !== 'cancelado').sort((a, b) => a.start.localeCompare(b.start))[0];
            const count = appointments.filter((a) => a.patientId === p.id && a.status === 'realizado').length;
            return (
              <motion.div key={p.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} whileHover={{ y: -4 }}>
                <Link to={`/app/pacientes/${p.id}`} className="glass block rounded-3xl p-5 transition hover:bg-white/10">
                  <div className="flex items-center gap-3">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-aqua-400/30 to-lilac-400/30 font-semibold text-white ring-1 ring-white/10">{initials(p.name)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-white">{p.name}</p>
                      {p.phone && <p className="flex items-center gap-1 text-xs text-slate-500"><Phone size={11} /> {p.phone}</p>}
                    </div>
                    <Badge tone={statusTones[p.status]}>{p.status}</Badge>
                  </div>
                  {p.mainComplaint && <p className="mt-4 line-clamp-2 text-sm text-slate-400">{p.mainComplaint}</p>}
                  <div className="mt-4 flex justify-between border-t border-white/5 pt-3 text-xs text-slate-500">
                    <span>{count} sessões realizadas</span>
                    <span>{next ? `Próxima: ${fmtDate(next.start, { day: '2-digit', month: 'short' })}` : 'Sem sessão futura'}</span>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}
      <Modal open={creating} onClose={() => setCreating(false)} title="Novo paciente">
        <PatientForm onDone={(p) => { setCreating(false); nav(`/app/pacientes/${p.id}`); }} />
      </Modal>
    </>
  );
}
