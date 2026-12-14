import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { Mail, MapPin, Menu, MessageCircle, Phone, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSettings } from '../lib/settings';
import { waLink } from '../lib/format';
import { cx } from './ui';

const links = [
  { href: '/#historia', label: 'Jornada' },
  { href: '/#servicos', label: 'Atendimentos' },
  { href: '/#sobre', label: 'Sobre' },
  { href: '/#eventos', label: 'Eventos' },
  { href: '/#faq', label: 'Dúvidas' },
];

export function Logo({ className }: { className?: string }) {
  const s = useSettings();
  return (
    <Link to="/" className={cx('flex items-center gap-2.5', className)}>
      <span className="relative grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-aqua-400 via-lilac-400 to-ember-400 shadow-[0_0_24px_-4px_rgb(169_139_255/0.7)]">
        <span className="font-display text-xl leading-none text-ink-950">ψ</span>
      </span>
      <span className="font-display text-2xl tracking-tight text-white">{s.clinicName}</span>
    </Link>
  );
}

export function PublicNav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 40));

  return (
    <motion.header
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-x-0 top-0 z-40 px-4 pt-4"
    >
      <nav
        className={cx(
          'mx-auto flex max-w-6xl items-center justify-between rounded-full px-4 py-2.5 transition-all duration-500',
          scrolled ? 'glass-strong bg-ink-900/40' : 'bg-transparent',
        )}
      >
        <Logo />
        <ul className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="rounded-full px-3.5 py-2 text-sm text-slate-300 transition hover:bg-white/8 hover:text-white">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="hidden items-center gap-2 md:flex">
          <Link to="/entrar" className="rounded-full px-3.5 py-2 text-sm text-slate-400 hover:text-white">
            Área do psicólogo
          </Link>
          <Link
            to="/agendar"
            className="rounded-full bg-gradient-to-r from-aqua-400 to-lilac-400 px-5 py-2.5 text-sm font-semibold text-ink-950 transition hover:brightness-110"
          >
            Agendar consulta
          </Link>
        </div>
        <button className="grid h-11 w-11 place-items-center rounded-full text-white md:hidden" onClick={() => setOpen(true)} aria-label="Abrir menu">
          <Menu />
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 bg-ink-950/80 backdrop-blur-xl md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="flex items-center justify-between p-6">
              <Logo />
              <button onClick={() => setOpen(false)} aria-label="Fechar menu" className="grid h-11 w-11 place-items-center text-white">
                <X />
              </button>
            </div>
            <ul className="space-y-2 px-6 pt-6">
              {[...links, { href: '/entrar', label: 'Área do psicólogo' }].map((l, i) => (
                <motion.li key={l.href} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i }}>
                  <a href={l.href} onClick={() => setOpen(false)} className="block font-display text-4xl text-white">
                    {l.label}
                  </a>
                </motion.li>
              ))}
            </ul>
            <div className="px-6 pt-10">
              <Link to="/agendar" onClick={() => setOpen(false)} className="block rounded-full bg-gradient-to-r from-aqua-400 to-lilac-400 py-4 text-center font-semibold text-ink-950">
                Agendar consulta
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}

export function PublicFooter() {
  const s = useSettings();
  return (
    <footer className="relative z-10 px-4 pb-8 pt-16">
      <div className="glass mx-auto grid max-w-6xl gap-10 rounded-[2rem] p-8 md:grid-cols-3 md:p-10">
        <div className="space-y-3">
          <Logo />
          <p className="text-sm leading-relaxed text-slate-400">
            Psicoterapia com escuta, acolhimento e método. Atendimento presencial e online para adultos.
          </p>
          <p className="text-xs text-slate-500">
            {s.therapistName} · {s.crp}
          </p>
        </div>
        <div className="space-y-3 text-sm text-slate-300">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Contato</p>
          <p className="flex items-start gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-aqua-300" />{s.address}</p>
          <p className="flex items-center gap-2"><Phone size={16} className="text-aqua-300" />{s.phone}</p>
          <p className="flex items-center gap-2"><Mail size={16} className="text-aqua-300" />{s.email}</p>
        </div>
        <div className="space-y-3 text-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Fale agora</p>
          <a
            href={waLink(s.whatsapp, 'Olá! Gostaria de saber mais sobre os atendimentos.')}
            target="_blank"
            rel="noreferrer"
            className="glass inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-white hover:bg-white/12"
          >
            <MessageCircle size={16} className="text-aqua-300" /> WhatsApp
          </a>
          <p className="pt-4 text-xs leading-relaxed text-slate-500">
            Em caso de emergência ou crise, ligue para o CVV (188) ou procure o serviço de saúde mais próximo.
          </p>
        </div>
      </div>
      <p className="mt-6 text-center text-xs text-slate-600">© {new Date().getFullYear()} {s.clinicName}. Todos os direitos reservados.</p>
    </footer>
  );
}
