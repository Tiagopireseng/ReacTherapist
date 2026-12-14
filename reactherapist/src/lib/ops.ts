import { db, uid } from './db';
import { addDays, localDateTime, parseLocal, ymd } from './format';
import type { Appointment, BookingRequest, Payment, PaymentMethod } from './types';

/** Save an appointment and keep the anonymous public "busy" mirror in sync. */
export async function saveAppointment(a: Appointment) {
  await db.put('appointments', a);
  if (a.status === 'cancelado') await db.remove('busy', a.id);
  else await db.put('busy', { id: a.id, start: a.start, durationMin: a.durationMin });
}

export async function deleteAppointment(id: string) {
  await db.remove('appointments', id);
  await db.remove('busy', id);
}

/** Create `weeks` weekly occurrences starting at `a.start`. */
export async function saveRecurring(a: Omit<Appointment, 'id'>, weeks: number) {
  const seriesId = uid();
  const first = parseLocal(a.start);
  for (let i = 0; i < weeks; i++) {
    const d = addDays(first, i * 7);
    await saveAppointment({ ...a, id: uid(), seriesId, start: localDateTime(d) });
  }
}

export async function registerPayment(a: Appointment, method: PaymentMethod): Promise<Payment> {
  const payment: Payment = {
    id: uid(),
    appointmentId: a.id,
    patientId: a.patientId,
    description: `Sessão ${a.patientName} — ${a.start.slice(0, 10).split('-').reverse().join('/')}`,
    amount: a.price,
    date: ymd(new Date()),
    method,
  };
  await db.put('payments', payment);
  await saveAppointment({ ...a, paid: true });
  return payment;
}

/** Mark an appointment unpaid; returns the payments removed (to allow restoring them). */
export async function undoPayment(a: Appointment, payments: Payment[]): Promise<Payment[]> {
  const removed = payments.filter((p) => p.appointmentId === a.id);
  for (const p of removed) await db.remove('payments', p.id);
  await saveAppointment({ ...a, paid: false });
  return removed;
}

export async function restorePayments(a: Appointment, removed: Payment[]) {
  for (const p of removed) await db.put('payments', p);
  await saveAppointment({ ...a, paid: true });
}

export async function submitRequest(r: Omit<BookingRequest, 'id' | 'status' | 'createdAt'>) {
  await db.put('requests', { ...r, id: uid(), status: 'novo', createdAt: new Date().toISOString() });
}

/** Base64url payload for a public, self-contained payment link. */
export function paymentLink(data: { v: number; d: string; t: string }) {
  const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(data))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${window.location.origin}/pagar?c=${b64}`;
}
export function readPaymentLink(c: string): { v: number; d: string; t: string } | null {
  try {
    const b64 = c.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent(escape(atob(b64))));
  } catch {
    return null;
  }
}
