import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, ExternalLink, Inbox, LayoutDashboard, LogOut, Moon, MoreHorizontal, PartyPopper, Settings, Sun, Users, Wallet } from 'lucide-react';
import { useApplyTheme, useTheme } from '../../lib/theme';
import { useState } from 'react';
import { NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { Logo } from '../../components/PublicChrome';
import { Modal, cx } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { useCollection } from '../../lib/db';

const nav = [
  { to: '/app', label: 'Início', icon: LayoutDashboard, end: true },
  { to: '/app/agenda', label: 'Agenda', icon: CalendarDays },
  { to: '/app/pacientes', label: 'Pacientes', icon: Users },
  { to: '/app/financeiro', label: 'Financeiro', icon: Wallet },
  { to: '/app/solicitacoes', label: 'Solicitações', icon: Inbox, badge: true },
  { to: '/app/eventos', label: 'Eventos', icon: PartyPopper },
  { to: '/app/configuracoes', label: 'Configurações', icon: Settings },
];

export default function AppLayout() {
  const { user, ready, signOut } = useAuth();
  const loc = useLocation();
  const { items: requests } = useCollection('requests');
  const pending = requests.filter((r) => r.status === 'novo').length;
  const [moreOpen, setMoreOpen] = useState(false);
  const [theme, toggleTheme] = useTheme();
  useApplyTheme(theme);
  const ThemeIcon = theme === 'light' ? Moon : Sun;
  const themeLabel = theme === 'light' ? 'Tema escuro' : 'Tema claro';
  const mobilePrimary = nav.slice(0, 4);
  const mobileMore = nav.slice(4);
  const moreActive = mobileMore.some((n) => loc.pathname.startsWith(n.to));

  if (!ready) return <div className="grid min-h-svh place-items-center"><div className="h-10 w-10 animate-spin rounded-full border-2 border-aqua-400 border-t-transparent" /></div>;
  if (!user) return <Navigate to="/entrar" replace />;

  return (
    <div className="min-h-svh lg:pl-72">
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-72 p-4 lg:block">
        <div className="glass flex h-full flex-col rounded-[2rem] p-5">
          <Logo className="px-2" />
          <nav className="mt-8 flex-1 space-y-1">
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  cx('relative flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition', isActive ? 'text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white')
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-2xl bg-gradient-to-r from-aqua-500/20 to-lilac-500/15 ring-1 ring-white/10" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                    <n.icon size={18} className="relative" />
                    <span className="relative flex-1">{n.label}</span>
                    {n.badge && pending > 0 && <span className="relative rounded-full bg-ember-400 px-2 text-xs font-semibold text-ink-950">{pending}</span>}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
          <div className="space-y-1 border-t border-white/10 pt-4">
            <button onClick={toggleTheme} className="flex w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-sm text-slate-400 hover:text-white cursor-pointer"><ThemeIcon size={16} /> {themeLabel}</button>
            <a href="/" target="_blank" className="flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm text-slate-400 hover:text-white"><ExternalLink size={16} /> Ver site</a>
            <button onClick={signOut} className="flex w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-sm text-slate-400 hover:text-white cursor-pointer"><LogOut size={16} /> Sair</button>
            <p className="truncate px-4 pt-2 text-xs text-slate-600">{user.email}{user.demo && ' · demo'}</p>
          </div>
        </div>
      </aside>

      {/* Mobile top bar + bottom nav */}
      <header className="no-print sticky top-0 z-30 flex items-center justify-between px-4 py-3 lg:hidden">
        <div className="glass flex w-full items-center justify-between rounded-full px-4 py-2">
          <Logo />
          <div className="flex">
            <button onClick={toggleTheme} aria-label={themeLabel} className="grid h-11 w-11 place-items-center rounded-full text-slate-400 cursor-pointer"><ThemeIcon size={18} /></button>
            <button onClick={signOut} aria-label="Sair" className="grid h-11 w-11 place-items-center rounded-full text-slate-400 cursor-pointer"><LogOut size={18} /></button>
          </div>
        </div>
      </header>
      <nav aria-label="Navegação principal" className="no-print fixed inset-x-3 bottom-3 z-30 lg:hidden">
        <div className="glass-strong flex justify-around rounded-[1.75rem] bg-ink-900/70 px-1 py-1.5">
          {mobilePrimary.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cx('flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 rounded-2xl px-2 text-[10px] font-medium transition', isActive ? 'bg-white/10 text-aqua-300' : 'text-slate-400')}>
              <n.icon size={20} />
              {n.label}
            </NavLink>
          ))}
          <button
            onClick={() => setMoreOpen(true)}
            aria-haspopup="dialog"
            className={cx('relative flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 rounded-2xl px-2 text-[10px] font-medium transition cursor-pointer', moreActive ? 'bg-white/10 text-aqua-300' : 'text-slate-400')}
          >
            <MoreHorizontal size={20} />
            Mais
            {pending > 0 && <span className="absolute right-2 top-1.5 h-2 w-2 rounded-full bg-ember-400" />}
          </button>
        </div>
      </nav>
      <Modal open={moreOpen} onClose={() => setMoreOpen(false)} title="Mais opções">
        <div className="space-y-1">
          {mobileMore.map((n) => (
            <NavLink key={n.to} to={n.to} onClick={() => setMoreOpen(false)} className={({ isActive }) => cx('flex min-h-12 items-center gap-3 rounded-2xl px-4 text-sm transition', isActive ? 'bg-white/10 text-white' : 'text-slate-300 hover:bg-white/5')}>
              <n.icon size={18} />
              <span className="flex-1">{n.label}</span>
              {n.badge && pending > 0 && <span className="rounded-full bg-ember-400 px-2 text-xs font-semibold text-ink-950">{pending}</span>}
            </NavLink>
          ))}
          <div className="my-2 border-t border-white/10" />
          <a href="/" target="_blank" className="flex min-h-12 items-center gap-3 rounded-2xl px-4 text-sm text-slate-300 hover:bg-white/5"><ExternalLink size={18} /> Ver site</a>
          <button onClick={signOut} className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 text-sm text-slate-300 hover:bg-white/5 cursor-pointer"><LogOut size={18} /> Sair</button>
          <p className="truncate px-4 pt-2 text-xs text-slate-500">{user.email}{user.demo && ' · demo'}</p>
        </div>
      </Modal>

      <main className="px-4 pb-28 pt-4 sm:px-8 lg:pb-12 lg:pt-10">
        <AnimatePresence mode="wait">
          <motion.div key={loc.pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }} className="mx-auto max-w-7xl">
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
