import { CalendarDays, Eye, EyeOff, MapPin, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { Badge, Button, Card, Empty, Field, Input, Modal, PageHeader, Textarea } from '../../components/ui';
import { useFeedback } from '../../components/feedback';
import { db, uid, useCollection } from '../../lib/db';
import { fmtDateTime, money } from '../../lib/format';
import type { ClinicEvent } from '../../lib/types';

export default function Events() {
  const { items: events } = useCollection('events');
  const { items: requests } = useCollection('requests');
  const [editing, setEditing] = useState<Partial<ClinicEvent> | null>(null);
  const { toast } = useFeedback();
  const sorted = [...events].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <>
      <PageHeader title="Eventos" subtitle="Rodas de conversa, workshops e grupos divulgados no site" actions={<Button onClick={() => setEditing({ published: true })}><Plus size={16} /> Novo evento</Button>} />
      {sorted.length === 0 ? <Card><Empty icon={<CalendarDays />} title="Nenhum evento criado" text="Eventos publicados aparecem automaticamente na página inicial." /></Card> : (
        <div className="grid gap-4 md:grid-cols-2">
          {sorted.map((e) => {
            const signups = requests.filter((r) => r.eventId === e.id && r.status !== 'recusado').length;
            return (
              <Card key={e.id} className="flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-3xl text-white">{e.title}</h3>
                  {e.published ? <Badge tone="aqua"><Eye size={11} /> Publicado</Badge> : <Badge><EyeOff size={11} /> Rascunho</Badge>}
                </div>
                <p className="mt-2 flex-1 text-sm text-slate-400">{e.description}</p>
                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-300">
                  <span className="flex items-center gap-1.5"><CalendarDays size={14} className="text-aqua-300" />{fmtDateTime(e.date)}</span>
                  <span className="flex items-center gap-1.5"><MapPin size={14} className="text-aqua-300" />{e.location}</span>
                  <span className="flex items-center gap-1.5"><Users size={14} className="text-aqua-300" />{signups}/{e.spots} inscritos</span>
                  <span>{e.price ? money(e.price) : 'Gratuito'}</span>
                </div>
                <div className="mt-3 h-1.5 rounded-full bg-white/5"><div className="h-1.5 rounded-full bg-gradient-to-r from-aqua-400 to-lilac-400" style={{ width: `${Math.min(100, (signups / Math.max(1, e.spots)) * 100)}%` }} /></div>
                <div className="mt-4 flex gap-2">
                  <Button size="sm" variant="soft" onClick={() => setEditing(e)}><Pencil size={14} /> Editar</Button>
                  <Button size="sm" variant="soft" onClick={async () => { await db.put('events', { ...e, published: !e.published }); toast({ message: e.published ? 'Evento retirado do site' : 'Evento publicado no site' }); }}>{e.published ? <><EyeOff size={14} /> Despublicar</> : <><Eye size={14} /> Publicar</>}</Button>
                  <Button size="icon" variant="ghost" aria-label="Excluir evento" onClick={async () => { await db.remove('events', e.id); toast({ message: 'Evento excluído', tone: 'info', action: { label: 'Desfazer', onClick: () => db.put('events', e) } }); }}><Trash2 size={16} /></Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Editar evento' : 'Novo evento'}>
        {editing && (
          <form
            className="space-y-4"
            onSubmit={async (ev) => {
              ev.preventDefault();
              const f = new FormData(ev.currentTarget);
              await db.put('events', {
                id: editing.id ?? uid(),
                title: String(f.get('title')),
                description: String(f.get('description')),
                date: String(f.get('date')),
                location: String(f.get('location')),
                price: Number(f.get('price') || 0),
                spots: Number(f.get('spots') || 10),
                published: f.get('published') === 'on',
              });
              setEditing(null);
              toast({ message: editing.id ? 'Evento atualizado' : 'Evento criado' });
            }}
          >
            <Field label="Título"><Input name="title" required defaultValue={editing.title} /></Field>
            <Field label="Descrição"><Textarea name="description" required defaultValue={editing.description} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Data e hora"><Input name="date" type="datetime-local" required defaultValue={editing.date} /></Field>
              <Field label="Local"><Input name="location" required defaultValue={editing.location} placeholder="Consultório ou Online" /></Field>
              <Field label="Valor (0 = gratuito)"><Input name="price" type="number" min={0} step="0.01" defaultValue={editing.price ?? 0} /></Field>
              <Field label="Vagas"><Input name="spots" type="number" min={1} defaultValue={editing.spots ?? 15} /></Field>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-300"><input type="checkbox" name="published" defaultChecked={editing.published} className="accent-aqua-400" /> Publicar no site</label>
            <div className="flex justify-end"><Button>Salvar</Button></div>
          </form>
        )}
      </Modal>
    </>
  );
}
