import { addDays, localDateTime, startOfWeek, ymd } from './format';
import type { Appointment, CaseNote, ClinicEvent, Expense, Patient, Payment, BookingRequest } from './types';

const KEY = 'rt:seeded';

/** Fill the browser with fictional demo data, once. */
export function seedDemoData() {
  if (localStorage.getItem(KEY)) return;
  const now = new Date();
  const today = ymd(now);
  const created = addDays(now, -200).toISOString();

  const patients: Patient[] = [
    { id: 'p1', name: 'Marina Albuquerque', phone: '(85) 99111-2233', email: 'marina@exemplo.com', sessionPrice: 180, status: 'ativo', mainComplaint: 'Ansiedade generalizada e insônia', birthDate: '1992-04-11', createdAt: created },
    { id: 'p2', name: 'Rafael Nogueira', phone: '(85) 99222-3344', email: 'rafael@exemplo.com', sessionPrice: 180, status: 'ativo', mainComplaint: 'Luto e reorganização de rotina', birthDate: '1985-09-02', createdAt: created },
    { id: 'p3', name: 'Beatriz Campos', phone: '(85) 99333-4455', sessionPrice: 150, status: 'ativo', mainComplaint: 'Conflitos no trabalho e autoestima', birthDate: '1998-01-23', createdAt: created },
    { id: 'p4', name: 'Thiago Moreira', phone: '(85) 99444-5566', sessionPrice: 200, status: 'ativo', mainComplaint: 'Sintomas depressivos leves', birthDate: '1979-12-30', createdAt: created },
    { id: 'p5', name: 'Clara Vasconcelos', phone: '(85) 99555-6677', sessionPrice: 180, status: 'pausado', mainComplaint: 'Transição de carreira', birthDate: '1990-06-15', createdAt: created },
  ];

  const slots: [string, number, number][] = [
    ['p1', 1, 9], ['p2', 1, 14], ['p3', 2, 10], ['p4', 3, 18], ['p1', 4, 9],
  ];
  const appointments: Appointment[] = [];
  const payments: Payment[] = [];
  const notes: CaseNote[] = [];
  const monday = startOfWeek(now);
  for (let w = -10; w <= 2; w++) {
    for (const [pid, weekday, hour] of slots) {
      const p = patients.find((x) => x.id === pid)!;
      const d = addDays(monday, w * 7 + weekday - 1);
      d.setHours(hour, 0, 0, 0);
      const past = d < now;
      const missed = past && (w * 7 + weekday) % 11 === 0;
      const id = `a${w + 10}_${pid}_${weekday}`;
      const paid = past && !missed && !(w === -1 && pid === 'p4') && !(w === 0 && pid === 'p3');
      appointments.push({
        id, patientId: pid, patientName: p.name, start: localDateTime(d), durationMin: 50,
        modality: pid === 'p4' ? 'online' : 'presencial',
        status: missed ? 'faltou' : past ? 'realizado' : w === 0 ? 'confirmado' : 'agendado',
        price: p.sessionPrice, paid,
      });
      if (paid) payments.push({ id: 'pay_' + id, appointmentId: id, patientId: pid, description: `Sessão ${p.name}`, amount: p.sessionPrice, date: ymd(d), method: w % 2 ? 'pix' : 'cartao' });
      if (past && !missed && (pid === 'p1' || pid === 'p2')) {
        const step = w + 10;
        notes.push({
          id: 'n_' + id, patientId: pid, appointmentId: id, date: ymd(d),
          demand: pid === 'p1' ? 'Relata dificuldade para dormir e pensamentos acelerados antes de reuniões.' : 'Traz lembranças do pai e culpa por ter retomado o trabalho.',
          procedures: pid === 'p1' ? 'Psicoeducação sobre ciclo da ansiedade; registro de pensamentos; respiração diafragmática.' : 'Escuta ativa; validação emocional; exploração de rituais de despedida.',
          evolution: step < 4 ? 'Paciente ainda bastante mobilizada(o), com pouca percepção dos gatilhos.' : step < 8 ? 'Começa a nomear gatilhos e relata uso de estratégias entre sessões.' : 'Relata melhora consistente; maior autonomia no manejo das emoções.',
          plan: 'Manter frequência semanal; tarefa de casa: diário de emoções.',
          mood: Math.min(9, 3 + Math.round(step * 0.55) + (step % 3 === 0 ? -1 : 0)),
          tags: pid === 'p1' ? ['ansiedade', 'sono'] : ['luto'],
          createdAt: d.toISOString(), updatedAt: d.toISOString(),
        });
      }
    }
  }
  payments.push({ id: 'pack-now', patientId: 'p5', description: 'Pacote de 4 sessões — Clara Vasconcelos', amount: 720, date: ymd(new Date(now.getFullYear(), now.getMonth(), 2)), method: 'transferencia' });
  // Older months: aggregated income so the finance chart has history.
  for (let m = 5; m >= 3; m--) {
    const d = new Date(now.getFullYear(), now.getMonth() - m, 15);
    payments.push({ id: `old${m}`, description: 'Sessões do mês (histórico)', amount: 3600 + m * 180, date: ymd(d), method: 'pix' });
  }
  const expenses: Expense[] = [];
  for (let m = 5; m >= 0; m--) {
    const base = new Date(now.getFullYear(), now.getMonth() - m, 5);
    expenses.push({ id: `rent${m}`, description: 'Aluguel do consultório', category: 'aluguel', amount: 1200, date: ymd(base) });
    expenses.push({ id: `sup${m}`, description: 'Supervisão clínica', category: 'supervisao', amount: 400, date: ymd(addDays(base, 7)) });
    expenses.push({ id: `soft${m}`, description: 'Plataforma de videochamada', category: 'software', amount: 59, date: ymd(addDays(base, 2)) });
    if (m % 2 === 0) expenses.push({ id: `das${m}`, description: 'Impostos (DAS / Carnê-leão)', category: 'impostos', amount: 520, date: ymd(addDays(base, 15)) });
  }
  const events: ClinicEvent[] = [
    { id: 'e1', title: 'Roda de conversa: ansiedade no dia a dia', description: 'Um encontro aberto e acolhedor para entender a ansiedade, trocar experiências e aprender estratégias práticas.', date: localDateTime(new Date(addDays(now, 12).setHours(19, 0, 0, 0))), location: 'Consultório — Av. Dom Luís, 714', price: 0, spots: 15, published: true },
    { id: 'e2', title: 'Workshop: autocuidado e limites saudáveis', description: 'Três horas de vivências e reflexões sobre dizer não, cuidar de si e manter relações equilibradas.', date: localDateTime(new Date(addDays(now, 26).setHours(9, 0, 0, 0))), location: 'Online (Google Meet)', price: 90, spots: 30, published: true },
  ];
  const requests: BookingRequest[] = [
    { id: 'r1', kind: 'consulta', name: 'Juliana Prado', phone: '(85) 99666-7788', email: 'ju@exemplo.com', start: localDateTime(new Date(addDays(monday, 9).setHours(11, 0, 0, 0))), modality: 'online', message: 'Gostaria de iniciar terapia, tenho passado por muito estresse.', status: 'novo', createdAt: new Date().toISOString() },
    { id: 'r2', kind: 'evento', eventId: 'e1', name: 'Pedro Lima', phone: '(85) 99777-8899', status: 'novo', createdAt: new Date().toISOString() },
  ];

  const busy = appointments.filter((a) => a.status !== 'cancelado').map((a) => ({ id: a.id, start: a.start, durationMin: a.durationMin }));
  const put = (k: string, v: unknown) => localStorage.setItem('rt:' + k, JSON.stringify(v));
  put('patients', patients);
  put('appointments', appointments);
  put('payments', payments);
  put('notes', notes);
  put('expenses', expenses);
  put('events', events);
  put('requests', requests);
  put('busy', busy);
  localStorage.setItem(KEY, today);
}
