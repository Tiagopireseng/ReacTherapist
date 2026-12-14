export type ID = string;

export type PatientStatus = 'ativo' | 'pausado' | 'alta';
export interface Patient {
  id: ID;
  name: string;
  email?: string;
  phone?: string;
  birthDate?: string;
  cpf?: string;
  sessionPrice: number;
  status: PatientStatus;
  mainComplaint?: string;
  emergencyContact?: string;
  createdAt: string;
}

export type AppointmentStatus = 'agendado' | 'confirmado' | 'realizado' | 'faltou' | 'cancelado';
export type Modality = 'presencial' | 'online';
export interface Appointment {
  id: ID;
  patientId?: ID;
  patientName: string;
  /** Local date-time, "YYYY-MM-DDTHH:mm" */
  start: string;
  durationMin: number;
  modality: Modality;
  status: AppointmentStatus;
  price: number;
  paid: boolean;
  note?: string;
  seriesId?: string;
}

export interface CaseNote {
  id: ID;
  patientId: ID;
  appointmentId?: ID;
  date: string;
  demand: string;
  procedures: string;
  evolution: string;
  plan: string;
  /** Self-reported wellbeing 1–10 */
  mood?: number;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export type PaymentMethod = 'pix' | 'cartao' | 'dinheiro' | 'transferencia';
export interface Payment {
  id: ID;
  patientId?: ID;
  appointmentId?: ID;
  description: string;
  amount: number;
  date: string;
  method: PaymentMethod;
}

export type ExpenseCategory = 'aluguel' | 'supervisao' | 'formacao' | 'impostos' | 'marketing' | 'software' | 'outros';
export interface Expense {
  id: ID;
  description: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
}

export interface BookingRequest {
  id: ID;
  kind: 'consulta' | 'evento';
  eventId?: ID;
  name: string;
  phone: string;
  email?: string;
  start?: string;
  modality?: Modality;
  message?: string;
  status: 'novo' | 'aceito' | 'recusado';
  createdAt: string;
}

/** Public, anonymous occupancy of the agenda (no patient data). */
export interface BusySlot {
  id: ID;
  start: string;
  durationMin: number;
}

export interface ClinicEvent {
  id: ID;
  title: string;
  description: string;
  date: string;
  location: string;
  price: number;
  spots: number;
  published: boolean;
}

export interface Settings {
  id: 'public';
  therapistName: string;
  crp: string;
  clinicName: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  sessionPrice: number;
  sessionDuration: number;
  workDays: number[];
  workStart: number;
  workEnd: number;
  pixKey: string;
  pixName: string;
  pixCity: string;
  paymentLink: string;
}

export interface Collections {
  patients: Patient;
  appointments: Appointment;
  notes: CaseNote;
  payments: Payment;
  expenses: Expense;
  requests: BookingRequest;
  busy: BusySlot;
  events: ClinicEvent;
  settings: Settings;
}
export type CollectionName = keyof Collections;
