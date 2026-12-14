import { Check, Database, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Badge, Button, Card, Field, Input, PageHeader } from '../../components/ui';
import { useFeedback } from '../../components/feedback';
import { db, resetLocalData } from '../../lib/db';
import { isFirebaseEnabled } from '../../lib/firebase';
import { useSettings } from '../../lib/settings';
import type { Settings as S } from '../../lib/types';

const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export default function Settings() {
  const s = useSettings();
  const [saved, setSaved] = useState(false);
  const { toast, confirm } = useFeedback();
  const [days, setDays] = useState<number[] | null>(null);
  const workDays = days ?? s.workDays;

  return (
    <>
      <PageHeader title="Configurações" subtitle="Dados do consultório, agenda e recebimentos" />
      <form
        key={JSON.stringify(s)}
        className="grid gap-6 xl:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const str = (k: string) => String(f.get(k) ?? '').trim();
          const next: S = {
            ...s,
            therapistName: str('therapistName'), crp: str('crp'), clinicName: str('clinicName'), phone: str('phone'), whatsapp: str('whatsapp').replace(/\D/g, ''), email: str('email'), address: str('address'),
            sessionPrice: Number(str('sessionPrice')), sessionDuration: Number(str('sessionDuration')), workStart: Number(str('workStart')), workEnd: Number(str('workEnd')), workDays,
            pixKey: str('pixKey'), pixName: str('pixName'), pixCity: str('pixCity'), paymentLink: str('paymentLink'),
          };
          await db.put('settings', next);
          setSaved(true);
          toast({ message: 'Configurações salvas' });
          setTimeout(() => setSaved(false), 2500);
        }}
      >
        <Card className="space-y-4 p-6">
          <h2 className="text-lg font-semibold text-white">Perfil e consultório</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nome profissional"><Input name="therapistName" defaultValue={s.therapistName} /></Field>
            <Field label="CRP"><Input name="crp" defaultValue={s.crp} /></Field>
            <Field label="Nome do consultório"><Input name="clinicName" defaultValue={s.clinicName} /></Field>
            <Field label="E-mail"><Input name="email" type="email" defaultValue={s.email} /></Field>
            <Field label="Telefone"><Input name="phone" defaultValue={s.phone} /></Field>
            <Field label="WhatsApp (com DDI)" hint="Ex.: 5585988887777"><Input name="whatsapp" defaultValue={s.whatsapp} /></Field>
          </div>
          <Field label="Endereço"><Input name="address" defaultValue={s.address} /></Field>
        </Card>

        <Card className="space-y-4 p-6">
          <h2 className="text-lg font-semibold text-white">Agenda</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Valor padrão da sessão (R$)"><Input name="sessionPrice" type="number" step="0.01" defaultValue={s.sessionPrice} /></Field>
            <Field label="Duração (min)"><Input name="sessionDuration" type="number" defaultValue={s.sessionDuration} /></Field>
            <Field label="Início do expediente (h)"><Input name="workStart" type="number" min={0} max={23} defaultValue={s.workStart} /></Field>
            <Field label="Fim do expediente (h)"><Input name="workEnd" type="number" min={1} max={24} defaultValue={s.workEnd} /></Field>
          </div>
          <Field label="Dias de atendimento">
            <div className="flex flex-wrap gap-2">
              {weekdays.map((d, i) => (
                <button type="button" key={d} onClick={() => setDays(workDays.includes(i) ? workDays.filter((x) => x !== i) : [...workDays, i].sort())} className={`rounded-full border px-3.5 py-1.5 text-sm transition cursor-pointer ${workDays.includes(i) ? 'border-aqua-400/60 bg-aqua-500/15 text-white' : 'border-white/10 text-slate-500'}`}>{d}</button>
              ))}
            </div>
          </Field>
        </Card>

        <Card className="space-y-4 p-6">
          <h2 className="text-lg font-semibold text-white">Recebimentos</h2>
          <p className="text-sm text-slate-400">A chave Pix gera QR Codes com valor para cada sessão — o dinheiro cai direto na sua conta, sem intermediários ou taxas.</p>
          <Field label="Chave Pix" hint="CPF, CNPJ, e-mail, telefone (+55…) ou chave aleatória"><Input name="pixKey" defaultValue={s.pixKey} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nome do recebedor"><Input name="pixName" defaultValue={s.pixName} /></Field>
            <Field label="Cidade"><Input name="pixCity" defaultValue={s.pixCity} /></Field>
          </div>
          <Field label="Link de pagamento com cartão (opcional)" hint="Link do Mercado Pago, PagSeguro, Stripe, etc."><Input name="paymentLink" type="url" defaultValue={s.paymentLink} /></Field>
        </Card>

        <Card className="space-y-4 p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-white"><Database size={18} /> Dados</h2>
          {isFirebaseEnabled ? (
            <p className="text-sm text-slate-400"><Badge tone="aqua">Firebase conectado</Badge> Seus dados estão sincronizados na nuvem com acesso restrito.</p>
          ) : (
            <>
              <p className="text-sm text-slate-400"><Badge tone="ember">Modo demonstração</Badge> Os dados ficam somente neste navegador. Para uso real com pacientes, configure o Firebase (veja o README).</p>
              <Button type="button" variant="danger" size="sm" onClick={async () => {
                if (await confirm({ title: 'Restaurar exemplos?', message: 'Todos os dados deste navegador serão apagados e substituídos pelos exemplos fictícios.', confirmLabel: 'Apagar e restaurar', danger: true })) {
                  resetLocalData();
                  location.reload();
                }
              }}><RotateCcw size={14} /> Restaurar dados de exemplo</Button>
            </>
          )}
        </Card>

        <div className="sticky bottom-24 flex justify-end xl:col-span-2 lg:bottom-6">
          <Button size="lg">{saved ? <><Check size={18} /> Salvo!</> : 'Salvar configurações'}</Button>
        </div>
      </form>
    </>
  );
}
