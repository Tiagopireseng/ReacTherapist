import { motion } from 'framer-motion';
import { ArrowLeft, Lock } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Logo } from '../../components/PublicChrome';
import { Button, Field, Input } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { isFirebaseEnabled } from '../../lib/firebase';

export default function Login() {
  const { user, signIn, ready } = useAuth();
  const nav = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (ready && user) return <Navigate to="/app" replace />;

  return (
    <div className="grid min-h-svh place-items-center px-4">
      <div className="pointer-events-none fixed left-1/4 top-1/4 h-72 w-72 rounded-full bg-lilac-500/30 blur-[100px]" />
      <div className="pointer-events-none fixed bottom-1/4 right-1/4 h-72 w-72 rounded-full bg-aqua-500/25 blur-[100px]" />
      <motion.div initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.6 }} className="glass-strong relative w-full max-w-md rounded-[2rem] p-8">
        <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"><ArrowLeft size={16} /> Site</Link>
        <Logo />
        <h1 className="mt-6 font-display text-4xl text-white">Área do psicólogo</h1>
        <p className="mt-1 text-sm text-slate-400">Agenda, prontuários e financeiro em um só lugar.</p>
        {!isFirebaseEnabled && (
          <div className="mt-5 rounded-2xl border border-lilac-400/30 bg-lilac-500/10 p-3 text-xs leading-relaxed text-lilac-300">
            <b>Modo demonstração.</b> Os dados ficam apenas neste navegador e já vêm com exemplos fictícios. Use qualquer e-mail e senha. Configure o Firebase para uso real.
          </div>
        )}
        <form
          className="mt-6 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setBusy(true);
            setError('');
            try {
              await signIn(String(f.get('email')), String(f.get('password')));
              nav('/app');
            } catch {
              setError('E-mail ou senha incorretos.');
            } finally {
              setBusy(false);
            }
          }}
        >
          <Field label="E-mail"><Input name="email" type="email" required={isFirebaseEnabled} autoComplete="email" defaultValue={isFirebaseEnabled ? '' : 'demo@lousirpsi.com.br'} /></Field>
          <Field label="Senha"><Input name="password" type="password" required={isFirebaseEnabled} autoComplete="current-password" defaultValue={isFirebaseEnabled ? '' : 'demo'} /></Field>
          {error && <p className="text-sm text-ember-300">{error}</p>}
          <Button className="w-full" size="lg" disabled={busy}><Lock size={16} /> Entrar</Button>
        </form>
      </motion.div>
    </div>
  );
}
