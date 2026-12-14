import { MotionConfig } from 'framer-motion';
import { lazy, Suspense } from 'react';
import { FeedbackProvider } from './components/feedback';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './lib/auth';
import Landing from './landing/Landing';

const Booking = lazy(() => import('./pages/public/Booking'));
const Pay = lazy(() => import('./pages/public/Pay'));
const Login = lazy(() => import('./pages/public/Login'));
const AppLayout = lazy(() => import('./pages/app/Layout'));
const Dashboard = lazy(() => import('./pages/app/Dashboard'));
const Agenda = lazy(() => import('./pages/app/Agenda'));
const Patients = lazy(() => import('./pages/app/Patients'));
const PatientDetail = lazy(() => import('./pages/app/PatientDetail'));
const Finance = lazy(() => import('./pages/app/Finance'));
const Requests = lazy(() => import('./pages/app/Requests'));
const Events = lazy(() => import('./pages/app/Events'));
const Settings = lazy(() => import('./pages/app/Settings'));

function Loading() {
  return (
    <div className="grid min-h-svh place-items-center">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-aqua-400 border-t-transparent" />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
    <AuthProvider>
      <FeedbackProvider>
      <BrowserRouter>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/agendar" element={<Booking />} />
            <Route path="/pagar" element={<Pay />} />
            <Route path="/entrar" element={<Login />} />
            <Route path="/app" element={<AppLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="agenda" element={<Agenda />} />
              <Route path="pacientes" element={<Patients />} />
              <Route path="pacientes/:id" element={<PatientDetail />} />
              <Route path="financeiro" element={<Finance />} />
              <Route path="solicitacoes" element={<Requests />} />
              <Route path="eventos" element={<Events />} />
              <Route path="configuracoes" element={<Settings />} />
            </Route>
            <Route path="*" element={<Landing />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
      </FeedbackProvider>
    </AuthProvider>
    </MotionConfig>
  );
}
