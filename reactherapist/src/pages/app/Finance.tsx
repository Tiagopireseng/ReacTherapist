import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, CircleDollarSign, Download, Plus, Receipt, Table2, Trash2, TrendingUp, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge, Button, Card, Empty, Field, Input, Modal, PageHeader, Select, Stat, cx } from '../../components/ui';
import { db, uid, useCollection } from '../../lib/db';
import { cap, download, fmtDate, fmtDateTime, monthKey, monthLabel, money, toCsv, ymd } from '../../lib/format';
import type { Appointment, ExpenseCategory, PaymentMethod } from '../../lib/types';
import { ReceiveModal } from './shared';
import { useFeedback } from '../../components/feedback';

const INCOME = '#0fb3a3';
const EXPENSE = '#e8705a';

const categories: Record<ExpenseCategory, string> = {
  aluguel: 'Aluguel / sala',
  supervisao: 'Supervisão',
  formacao: 'Formação e cursos',
  impostos: 'Impostos',
  marketing: 'Marketing',
  software: 'Softwares',
  outros: 'Outros',
};
const methodLabel: Record<PaymentMethod, string> = { pix: 'Pix', cartao: 'Cartão', dinheiro: 'Dinheiro', transferencia: 'Transferência' };

function shiftMonth(key: string, n: number) {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export default function Finance() {
  const { items: payments } = useCollection('payments');
  const { items: expenses } = useCollection('expenses');
  const { items: appointments } = useCollection('appointments');
  const { items: patients } = useCollection('patients');
  const [month, setMonth] = useState(() => ymd(new Date()).slice(0, 7));
  const [adding, setAdding] = useState<'despesa' | 'receita' | null>(null);
  const [receiving, setReceiving] = useState<Appointment | null>(null);
  const [showTable, setShowTable] = useState(false);
  const { toast } = useFeedback();

  const removeTransaction = async (kind: 'in' | 'out', id: string) => {
    if (kind === 'in') {
      const original = payments.find((p) => p.id === id);
      await db.remove('payments', id);
      if (original) toast({ message: 'Receita excluída', tone: 'info', action: { label: 'Desfazer', onClick: () => db.put('payments', original) } });
    } else {
      const original = expenses.find((e) => e.id === id);
      await db.remove('expenses', id);
      if (original) toast({ message: 'Despesa excluída', tone: 'info', action: { label: 'Desfazer', onClick: () => db.put('expenses', original) } });
    }
  };

  const mPayments = payments.filter((p) => monthKey(p.date) === month);
  const mExpenses = expenses.filter((e) => monthKey(e.date) === month);
  const income = mPayments.reduce((t, p) => t + p.amount, 0);
  const spent = mExpenses.reduce((t, e) => t + e.amount, 0);
  const receivable = appointments.filter((a) => !a.paid && (a.status === 'realizado' || a.status === 'faltou')).sort((a, b) => a.start.localeCompare(b.start));
  const expected = appointments.filter((a) => monthKey(a.start) === month && !a.paid && (a.status === 'agendado' || a.status === 'confirmado')).reduce((t, a) => t + a.price, 0);

  const series = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => {
      const k = shiftMonth(month, i - 5);
      return {
        key: k,
        label: monthLabel(k),
        Receitas: payments.filter((p) => monthKey(p.date) === k).reduce((t, p) => t + p.amount, 0),
        Despesas: expenses.filter((e) => monthKey(e.date) === k).reduce((t, e) => t + e.amount, 0),
      };
    });
  }, [payments, expenses, month]);

  const byCategory = Object.entries(
    mExpenses.reduce<Record<string, number>>((acc, e) => ({ ...acc, [e.category]: (acc[e.category] ?? 0) + e.amount }), {}),
  ).sort((a, b) => b[1] - a[1]);

  const transactions = [
    ...mPayments.map((p) => ({ id: p.id, kind: 'in' as const, date: p.date, description: p.description, detail: methodLabel[p.method], amount: p.amount })),
    ...mExpenses.map((e) => ({ id: e.id, kind: 'out' as const, date: e.date, description: e.description, detail: categories[e.category], amount: e.amount })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const exportCsv = () => {
    const rows: (string | number)[][] = [['Data', 'Tipo', 'Descrição', 'Categoria/Forma', 'Valor']];
    transactions.forEach((t) => rows.push([t.date.split('-').reverse().join('/'), t.kind === 'in' ? 'Receita' : 'Despesa', t.description, t.detail, (t.kind === 'in' ? t.amount : -t.amount).toFixed(2).replace('.', ',')]));
    download(`financeiro-${month}.csv`, toCsv(rows));
  };

  return (
    <>
      <PageHeader
        title="Financeiro"
        subtitle="Receitas, despesas e valores a receber"
        actions={
          <>
            <Button variant="soft" onClick={exportCsv}><Download size={16} /> CSV</Button>
            <Button variant="soft" onClick={() => setAdding('receita')}><Plus size={16} /> Receita</Button>
            <Button onClick={() => setAdding('despesa')}><Plus size={16} /> Despesa</Button>
          </>
        }
      />
      <div className="mb-5 flex items-center gap-2">
        <Button variant="soft" size="icon" aria-label="Mês anterior" onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft size={16} /></Button>
        <span className="min-w-36 text-center font-medium text-white">{cap(new Date(`${month}-15T12:00`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }))}</span>
        <Button variant="soft" size="icon" aria-label="Próximo mês" onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight size={16} /></Button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Receitas" value={money(income)} hint={`${mPayments.length} lançamentos`} icon={<ArrowUpRight size={18} />} />
        <Stat label="Despesas" value={money(spent)} hint={`${mExpenses.length} lançamentos`} icon={<ArrowDownRight size={18} />} accent="ember" />
        <Stat label="Resultado" value={money(income - spent)} hint={income ? `Margem de ${Math.round(((income - spent) / income) * 100)}%` : '—'} icon={<TrendingUp size={18} />} accent="lilac" />
        <Stat label="Previsto no mês" value={money(expected)} hint="Sessões agendadas ainda não pagas" icon={<CircleDollarSign size={18} />} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3 [&>*]:min-w-0">
        <Card className="xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-white">Últimos 6 meses</h2>
              <div className="mt-1 flex gap-4 text-xs text-slate-400">
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: INCOME }} /> Receitas</span>
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: EXPENSE }} /> Despesas</span>
              </div>
            </div>
            <Button size="sm" variant="ghost" onClick={() => setShowTable(!showTable)}><Table2 size={15} /> {showTable ? 'Gráfico' : 'Tabela'}</Button>
          </div>
          {showTable ? (
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs uppercase tracking-wider text-slate-500"><th className="py-2">Mês</th><th className="text-right">Receitas</th><th className="text-right">Despesas</th><th className="text-right">Resultado</th></tr></thead>
              <tbody>{series.map((r) => <tr key={r.key} className="border-t border-white/5"><td className="py-2 capitalize text-slate-300">{r.label}</td><td className="text-right text-white">{money(r.Receitas)}</td><td className="text-right text-white">{money(r.Despesas)}</td><td className="text-right text-white">{money(r.Receitas - r.Despesas)}</td></tr>)}</tbody>
            </table>
          ) : (
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={series} barGap={2} barCategoryGap="28%" margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke="rgb(255 255 255 / 0.06)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} width={56} tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1).replace('.0', '')}k` : String(v))} />
                  <Tooltip cursor={{ fill: 'rgb(255 255 255 / 0.04)' }} contentStyle={{ background: '#151b33', border: '1px solid rgb(255 255 255 / 0.12)', borderRadius: 12, color: '#e2e8f0' }} formatter={(v, n) => [money(Number(v)), n]} />
                  <Bar dataKey="Receitas" fill={INCOME} radius={[4, 4, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="Despesas" fill={EXPENSE} radius={[4, 4, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <h2 className="mb-4 text-lg font-semibold text-white">Despesas por categoria</h2>
          {byCategory.length === 0 ? <p className="text-sm text-slate-500">Sem despesas neste mês.</p> : (
            <div className="space-y-3">
              {byCategory.map(([cat, v]) => (
                <div key={cat}>
                  <div className="mb-1 flex justify-between text-sm"><span className="text-slate-300">{categories[cat as ExpenseCategory]}</span><span className="text-white">{money(v)}</span></div>
                  <div className="h-2 rounded-full bg-white/5"><div className="h-2 rounded-full" style={{ width: `${(v / byCategory[0]![1]) * 100}%`, background: EXPENSE }} /></div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3 [&>*]:min-w-0">
        <Card className="xl:col-span-2 p-0">
          <h2 className="px-5 pt-5 text-lg font-semibold text-white">Lançamentos do mês</h2>
          {transactions.length === 0 ? <Empty icon={<Receipt />} title="Nenhum lançamento" /> : (
            <div className="mt-3 divide-y divide-white/5">
              {transactions.map((t) => (
                <div key={t.id} className="group flex items-center gap-3 px-5 py-3">
                  <span className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-xl', t.kind === 'in' ? 'bg-aqua-500/15 text-aqua-300' : 'bg-coral-500/15 text-ember-300')}>
                    {t.kind === 'in' ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                  </span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm text-white">{t.description}</span><span className="text-xs text-slate-500">{fmtDate(t.date)} · {t.detail}</span></span>
                  <span className={cx('text-sm font-medium', t.kind === 'in' ? 'text-aqua-300' : 'text-ember-300')}>{t.kind === 'in' ? '+' : '−'} {money(t.amount)}</span>
                  <button aria-label={`Excluir ${t.description}`} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-slate-500 transition hover:bg-white/5 hover:text-ember-300 focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0 cursor-pointer" onClick={() => removeTransaction(t.kind, t.id)}><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-semibold text-white">A receber</h2><Badge tone="ember">{money(receivable.reduce((t, a) => t + a.price, 0))}</Badge></div>
          {receivable.length === 0 ? <p className="text-sm text-slate-500">Nenhum valor em aberto. 🎉</p> : (
            <div className="space-y-2">
              {receivable.map((a) => (
                <div key={a.id} className="flex items-center gap-3 rounded-2xl bg-white/5 p-3">
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm text-white">{a.patientName}</span><span className="text-xs text-slate-500">{fmtDateTime(a.start)}{a.status === 'faltou' && ' · falta'}</span></span>
                  <Button size="sm" variant="soft" onClick={() => setReceiving(a)}><Wallet size={14} /> {money(a.price)}</Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Modal open={!!adding} onClose={() => setAdding(null)} title={adding === 'despesa' ? 'Nova despesa' : 'Nova receita'}>
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const base = { id: uid(), description: String(f.get('description')), amount: Number(f.get('amount')), date: String(f.get('date')) };
            if (adding === 'despesa') await db.put('expenses', { ...base, category: f.get('category') as ExpenseCategory });
            else await db.put('payments', { ...base, method: f.get('method') as PaymentMethod, patientId: String(f.get('patientId') || '') || undefined });
            setAdding(null);
            toast({ message: `${adding === 'despesa' ? 'Despesa' : 'Receita'} de ${money(base.amount)} lançada` });
          }}
        >
          <Field label="Descrição"><Input name="description" required placeholder={adding === 'despesa' ? 'Ex.: Aluguel da sala' : 'Ex.: Pacote de sessões'} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Valor (R$)"><Input name="amount" type="number" step="0.01" min={0.01} required /></Field>
            <Field label="Data"><Input name="date" type="date" required defaultValue={ymd(new Date())} /></Field>
          </div>
          {adding === 'despesa' ? (
            <Field label="Categoria"><Select name="category">{Object.entries(categories).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Forma"><Select name="method">{Object.entries(methodLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
              <Field label="Paciente (opcional)"><Select name="patientId"><option value="">—</option>{patients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
            </div>
          )}
          <div className="flex justify-end"><Button>Salvar</Button></div>
        </form>
      </Modal>
      <ReceiveModal appointment={receiving} onClose={() => setReceiving(null)} payments={payments} patients={patients} />
    </>
  );
}
