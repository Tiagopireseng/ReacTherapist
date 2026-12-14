import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'framer-motion';
import {
  ArrowRight,
  CalendarHeart,
  ChevronDown,
  Clock,
  Flower2,
  HeartHandshake,
  Laptop,
  Leaf,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { Component, lazy, Suspense, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { PublicFooter, PublicNav } from '../components/PublicChrome';
import { Button, Field, Input, Modal, cx, fadeUp } from '../components/ui';
import { useCollection } from '../lib/db';
import { fmtDateTime, localDateTime, money } from '../lib/format';
import { submitRequest } from '../lib/ops';
import { useSettings } from '../lib/settings';
import type { ClinicEvent } from '../lib/types';

const MindScene = lazy(() => import('./MindScene'));

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const chapters = [
  {
    kicker: 'Capítulo 1',
    title: 'O caos',
    text: 'Pensamentos acelerados, noites longas, um peso que ainda não tem nome. Às vezes tudo parece disperso — e está tudo bem não saber por onde começar.',
  },
  {
    kicker: 'Capítulo 2',
    title: 'A escuta',
    text: 'A terapia é um espaço seguro para o que você sente. Sem julgamentos, no seu tempo. O que estava espalhado começa a encontrar um lugar.',
  },
  {
    kicker: 'Capítulo 3',
    title: 'As conexões',
    text: 'Juntos ligamos os pontos: histórias, padrões, emoções. O que parecia confuso ganha sentido — e o sentido abre caminhos.',
  },
  {
    kicker: 'Capítulo 4',
    title: 'O equilíbrio',
    text: 'Não se trata de nunca sentir dor, mas de ter recursos para atravessá-la. Mais clareza, mais calma, mais autonomia para viver a sua história.',
  },
];

/** Scroll-linked offsets must be inside [0, 1] and non-decreasing. */
const clampOffsets = (xs: number[]) => xs.reduce<number[]>((acc, x) => [...acc, Math.max(acc.at(-1) ?? 0, Math.min(1, Math.max(0, x)))], []);

function Chapter({ i, progress }: { i: number; progress: MotionValue<number> }) {
  const seg = 1 / chapters.length;
  const a = i * seg;
  const b = a + seg;
  const first = i === 0;
  const last = i === chapters.length - 1;
  // First chapter is visible from the start; last one stays visible at the end.
  const offsets = clampOffsets(first ? [0, 0.01, b - 0.06, b] : [a - 0.02, a + 0.06, last ? 0.99 : b - 0.06, last ? 1 : b]);
  const opacity = useTransform(progress, offsets, [first ? 1 : 0, 1, 1, last ? 1 : 0]);
  const y = useTransform(progress, offsets, [first ? 0 : 60, 0, 0, last ? 0 : -60]);
  const blur = useTransform(progress, offsets, [first ? 'blur(0px)' : 'blur(10px)', 'blur(0px)', 'blur(0px)', last ? 'blur(0px)' : 'blur(10px)']);
  const ch = chapters[i]!;
  const right = i % 2 === 1;
  return (
    <motion.div
      style={{ opacity, y, filter: blur }}
      className={cx('pointer-events-none absolute inset-x-4 bottom-10 sm:inset-x-auto sm:bottom-auto sm:top-1/2 sm:w-[26rem] sm:-translate-y-1/2', right ? 'sm:right-[6vw]' : 'sm:left-[6vw]')}
    >
      <div className="glass rounded-[2rem] bg-ink-950/55 p-7 sm:p-8">
        <p className="text-xs font-medium uppercase tracking-[0.25em] text-aqua-300">{ch.kicker}</p>
        <h3 className="mt-3 font-display text-5xl text-white sm:text-6xl">{ch.title}</h3>
        <p className="mt-4 leading-relaxed text-slate-300">{ch.text}</p>
      </div>
    </motion.div>
  );
}

function StoryProgress({ progress }: { progress: MotionValue<number> }) {
  const [active, setActive] = useState(0);
  useMotionValueEvent(progress, 'change', (v) => setActive(Math.min(chapters.length - 1, Math.floor(v * chapters.length))));
  return (
    <div className="absolute right-5 top-1/2 hidden -translate-y-1/2 flex-col gap-3 lg:flex">
      {chapters.map((c, i) => (
        <div key={c.title} className="flex items-center justify-end gap-3">
          <span className={cx('text-xs transition', active === i ? 'text-white' : 'text-transparent')}>{c.title}</span>
          <span className={cx('h-2 rounded-full transition-all duration-500', active === i ? 'w-8 bg-aqua-300' : 'w-2 bg-white/25')} />
        </div>
      ))}
    </div>
  );
}

const services = [
  { icon: HeartHandshake, title: 'Psicoterapia individual', text: 'Acompanhamento semanal para adultos, com plano construído a partir da sua demanda.' },
  { icon: Laptop, title: 'Atendimento online', text: 'A mesma qualidade e sigilo, de onde você estiver, por videochamada segura.' },
  { icon: Leaf, title: 'Ansiedade e estresse', text: 'Compreender gatilhos, regular emoções e recuperar o sono e a concentração.' },
  { icon: Flower2, title: 'Luto e transições', text: 'Suporte para perdas, mudanças de carreira, términos e recomeços.' },
  { icon: Sparkles, title: 'Autoconhecimento', text: 'Conhecer a si mesmo é o primeiro passo para a mudança que você deseja.' },
  { icon: Users, title: 'Rodas e workshops', text: 'Encontros em grupo sobre saúde emocional, autocuidado e relações.' },
];

const steps = [
  { n: '01', title: 'Escolha um horário', text: 'Veja a agenda em tempo real e solicite o melhor dia para você.' },
  { n: '02', title: 'Primeira conversa', text: 'Entendemos juntos sua demanda, expectativas e o formato ideal.' },
  { n: '03', title: 'Seu processo', text: 'Sessões semanais com objetivos claros e revisões periódicas.' },
];

const faq = [
  { q: 'Quanto tempo dura cada sessão?', a: 'As sessões têm cerca de 50 minutos e geralmente acontecem uma vez por semana.' },
  { q: 'O atendimento online funciona?', a: 'Sim. Estudos mostram eficácia equivalente ao presencial para a maioria das demandas. Basta um local reservado e boa conexão.' },
  { q: 'Como funciona o pagamento?', a: 'O pagamento pode ser feito por Pix (com QR Code gerado na hora), cartão ou transferência. Emitimos recibo para reembolso do plano de saúde.' },
  { q: 'O que eu falo na terapia é sigiloso?', a: 'Sim. O sigilo é garantido pelo Código de Ética Profissional do Psicólogo, e os registros são guardados com segurança.' },
  { q: 'E se eu precisar remarcar?', a: 'Avise com pelo menos 24 horas de antecedência para remarcar sem custo.' },
];

function SectionTitle({ kicker, title, text }: { kicker: string; title: ReactNode; text?: string }) {
  return (
    <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }} className="mx-auto mb-12 max-w-2xl text-center">
      <p className="text-xs font-medium uppercase tracking-[0.25em] text-aqua-300">{kicker}</p>
      <h2 className="mt-3 font-display text-5xl leading-[1.05] text-white sm:text-6xl">{title}</h2>
      {text && <p className="mt-4 text-slate-400">{text}</p>}
    </motion.div>
  );
}

function EventSignup({ event, onClose }: { event: ClinicEvent | null; onClose: () => void }) {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <Modal open={!!event} onClose={() => { onClose(); setSent(false); }} title={sent ? 'Inscrição enviada!' : 'Inscrição'}>
      {sent ? (
        <p className="text-slate-300">Recebemos sua inscrição em <b className="text-white">{event?.title}</b>. Você receberá a confirmação pelo WhatsApp.</p>
      ) : (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setBusy(true);
            await submitRequest({ kind: 'evento', eventId: event!.id, name: String(f.get('name')), phone: String(f.get('phone')), email: String(f.get('email') || '') || undefined, message: event!.title });
            setBusy(false);
            setSent(true);
          }}
        >
          <p className="text-sm text-slate-400">{event?.title} · {event && fmtDateTime(event.date)}</p>
          <Field label="Nome"><Input name="name" required autoComplete="name" /></Field>
          <Field label="WhatsApp"><Input name="phone" required type="tel" autoComplete="tel" placeholder="(85) 9 0000-0000" /></Field>
          <Field label="E-mail (opcional)"><Input name="email" type="email" autoComplete="email" /></Field>
          <Button className="w-full" disabled={busy}>Confirmar inscrição</Button>
        </form>
      )}
    </Modal>
  );
}

export default function Landing() {
  const s = useSettings();
  const story = useRef<HTMLDivElement>(null);
  const { scrollYProgress: storyProgress } = useScroll({ target: story, offset: ['start start', 'end end'] });
  const { scrollY } = useScroll();
  const heroOpacity = useTransform(scrollY, [0, 500], [1, 0]);
  const heroY = useTransform(scrollY, [0, 500], [0, -80]);
  const sceneOpacity = useTransform(storyProgress, [0.93, 1], [1, 0.45]);
  const { items: allEvents } = useCollection('events');
  const now = localDateTime(new Date());
  const events = allEvents.filter((e) => e.published && e.date >= now).sort((a, b) => a.date.localeCompare(b.date));
  const [signup, setSignup] = useState<ClinicEvent | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="relative">
      <motion.div style={{ opacity: sceneOpacity }} className="fixed inset-0 z-0">
        <SceneBoundary>
          <Suspense fallback={null}>
            <MindScene progress={storyProgress} />
          </Suspense>
        </SceneBoundary>
      </motion.div>
      <div className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgb(7_10_22/0.7))]" />

      <PublicNav />

      <main className="relative z-10">
        {/* HERO */}
        <section className="flex min-h-svh items-center justify-center px-4 text-center">
          <motion.div style={{ opacity: heroOpacity, y: heroY }} className="max-w-4xl">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.8 }} className="glass mx-auto mb-8 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs text-slate-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-aqua-300" />
              Agenda aberta · presencial e online
            </motion.div>
            <h1 className="font-display text-6xl leading-[0.95] text-white sm:text-8xl">
              {['Toda', 'mente', 'tem', 'uma', 'história.'].map((w, i) => (
                <motion.span key={w} className="inline-block pr-[0.25em]" initial={{ opacity: 0, y: 40, filter: 'blur(12px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: 0.3 + i * 0.09, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
                  {w}
                </motion.span>
              ))}
              <br />
              <motion.span className="text-gradient italic" initial={{ opacity: 0, y: 40, filter: 'blur(12px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ delay: 0.85, duration: 1 }}>
                Vamos ouvir a sua.
              </motion.span>
            </h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2, duration: 1 }} className="mx-auto mt-8 max-w-xl text-lg text-slate-300">
              Psicoterapia para adultos com {s.therapistName}. Um espaço de escuta para transformar o que pesa em compreensão.
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.4 }} className="mt-10 flex flex-wrap justify-center gap-3">
              <Link to="/agendar"><Button size="lg">Agendar primeira consulta <ArrowRight size={18} /></Button></Link>
              <a href="#historia"><Button size="lg" variant="soft">Conhecer a jornada</Button></a>
            </motion.div>
          </motion.div>
          <motion.a href="#historia" aria-label="Rolar para a jornada" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2 }} className="absolute bottom-8 left-1/2 -translate-x-1/2 text-slate-400">
            <ChevronDown className="animate-bounce" />
          </motion.a>
        </section>

        {/* SCROLL STORY */}
        <section id="historia" ref={story} className="relative" style={{ height: `${chapters.length * 100 + 60}vh` }}>
          <div className="sticky top-0 h-svh overflow-hidden">
            {chapters.map((_, i) => (
              <Chapter key={i} i={i} progress={storyProgress} />
            ))}
            <StoryProgress progress={storyProgress} />
          </div>
        </section>

        {/* SERVICES */}
        <section id="servicos" className="px-4 py-28">
          <SectionTitle kicker="Atendimentos" title={<>Cuidado sob <i className="text-gradient">medida</i></>} text="Cada pessoa chega com uma história única. O processo terapêutico acompanha o seu ritmo." />
          <div className="mx-auto grid max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((sv, i) => (
              <motion.div
                key={sv.title}
                custom={i}
                variants={fadeUp}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: '-60px' }}
                whileHover={{ y: -6 }}
                className="glass group rounded-[1.75rem] p-7 transition-colors hover:bg-white/10"
              >
                <div className="mb-5 inline-flex rounded-2xl bg-gradient-to-br from-aqua-400/20 to-lilac-400/20 p-3 text-aqua-300 ring-1 ring-white/10 transition group-hover:scale-110">
                  <sv.icon size={22} />
                </div>
                <h3 className="text-lg font-semibold text-white">{sv.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{sv.text}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="px-4 py-20">
          <SectionTitle kicker="Como funciona" title="Três passos para começar" />
          <div className="relative mx-auto grid max-w-5xl gap-6 md:grid-cols-3">
            <div className="absolute left-0 right-0 top-12 hidden h-px bg-gradient-to-r from-transparent via-white/20 to-transparent md:block" />
            {steps.map((st, i) => (
              <motion.div key={st.n} custom={i} variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} className="relative text-center">
                <div className="glass-strong mx-auto grid h-24 w-24 place-items-center rounded-full font-display text-4xl text-gradient">{st.n}</div>
                <h3 className="mt-5 text-lg font-semibold text-white">{st.title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm text-slate-400">{st.text}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ABOUT */}
        <section id="sobre" className="px-4 py-28">
          <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2">
            <motion.div initial={{ opacity: 0, scale: 0.94 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ duration: 0.9 }} className="relative mx-auto w-full max-w-md">
              <div className="absolute -inset-6 rounded-[3rem] bg-gradient-to-br from-aqua-400/30 via-lilac-400/20 to-ember-400/30 blur-3xl" />
              <div className="glass-strong relative animate-float rounded-[2.5rem] p-4">
                <img src="/hero.png" alt={`Ilustração de ${s.therapistName}`} className="aspect-[4/5] w-full rounded-[2rem] bg-white/5 object-cover" />
                <div className="glass absolute -bottom-5 -right-3 rounded-2xl px-4 py-3 sm:-right-8">
                  <p className="text-xs text-slate-400">Registro profissional</p>
                  <p className="font-semibold text-white">{s.crp}</p>
                </div>
              </div>
            </motion.div>
            <motion.div variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }}>
              <p className="text-xs font-medium uppercase tracking-[0.25em] text-aqua-300">Quem vai te ouvir</p>
              <h2 className="mt-3 font-display text-5xl text-white sm:text-6xl">{s.therapistName}</h2>
              <p className="mt-6 leading-relaxed text-slate-300">
                Nossa mente é profunda e complexa — é ela que nos <b className="text-white">define</b> como indivíduos. Somos racionais, fazemos escolhas e buscamos nossos objetivos; e também somos emocionais, reagindo ao que nos acontece por fora e por dentro.
              </p>
              <p className="mt-4 leading-relaxed text-slate-400">
                A {s.clinicName} oferece um ambiente acolhedor e profissional para o seu desenvolvimento emocional. Com uma abordagem personalizada, cada jornada é valorizada e cada passo é importante.
              </p>
              <div className="mt-8 grid grid-cols-3 gap-3">
                {[
                  { icon: ShieldCheck, t: 'Sigilo ético' },
                  { icon: Clock, t: 'Sessões de 50 min' },
                  { icon: CalendarHeart, t: 'Agenda flexível' },
                ].map((x) => (
                  <div key={x.t} className="glass rounded-2xl p-4 text-center">
                    <x.icon className="mx-auto text-aqua-300" size={20} />
                    <p className="mt-2 text-xs text-slate-300">{x.t}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* EVENTS */}
        <section id="eventos" className="px-4 py-24">
          <SectionTitle kicker="Eventos" title={<>Encontros <i className="text-gradient">especiais</i></>} text="Rodas de conversa, workshops e vivências para cuidar da saúde emocional em grupo." />
          <div className="mx-auto grid max-w-5xl gap-5 md:grid-cols-2">
            {events.length === 0 && (
              <div className="glass rounded-[1.75rem] p-8 text-center text-slate-400 md:col-span-2">Novos eventos em breve. Fique de olho!</div>
            )}
            {events.map((ev, i) => (
              <motion.article key={ev.id} custom={i} variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true }} className="glass group relative overflow-hidden rounded-[1.75rem] p-7">
                <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-gradient-to-br from-lilac-400/30 to-aqua-400/20 blur-2xl transition group-hover:scale-125" />
                <div className="relative">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-aqua-500/15 px-3 py-1 text-aqua-300">{fmtDateTime(ev.date)}</span>
                    <span className="rounded-full bg-white/5 px-3 py-1 text-slate-300">{ev.price ? money(ev.price) : 'Gratuito'}</span>
                  </div>
                  <h3 className="mt-4 font-display text-3xl text-white">{ev.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{ev.description}</p>
                  <p className="mt-4 flex items-center gap-2 text-sm text-slate-300"><MapPin size={15} className="text-aqua-300" />{ev.location}</p>
                  <Button className="mt-6" variant="soft" onClick={() => setSignup(ev)}>Quero participar <ArrowRight size={16} /></Button>
                </div>
              </motion.article>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="px-4 py-24">
          <SectionTitle kicker="Dúvidas" title="Perguntas frequentes" />
          <div className="mx-auto max-w-3xl space-y-3">
            {faq.map((f, i) => (
              <div key={f.q} className="glass overflow-hidden rounded-3xl">
                <button className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-medium text-white cursor-pointer" onClick={() => setOpenFaq(openFaq === i ? null : i)} aria-expanded={openFaq === i}>
                  {f.q}
                  <motion.span animate={{ rotate: openFaq === i ? 45 : 0 }}><Plus size={18} className="text-aqua-300" /></motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {openFaq === i && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }}>
                      <p className="px-6 pb-5 text-sm leading-relaxed text-slate-400">{f.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="px-4 py-24">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="glass-strong relative mx-auto max-w-5xl overflow-hidden rounded-[2.5rem] px-8 py-16 text-center">
            <div className="absolute inset-0 -z-10 bg-gradient-to-br from-aqua-500/20 via-lilac-500/15 to-ember-400/15" />
            <h2 className="font-display text-5xl text-white sm:text-7xl">O primeiro passo <i className="text-gradient">é seu.</i></h2>
            <p className="mx-auto mt-4 max-w-lg text-slate-300">Escolha um horário disponível e solicite sua consulta em menos de um minuto.</p>
            <Link to="/agendar" className="mt-8 inline-block"><Button size="lg">Ver horários disponíveis <ArrowRight size={18} /></Button></Link>
          </motion.div>
        </section>
      </main>

      <PublicFooter />
      <EventSignup event={signup} onClose={() => setSignup(null)} />
    </div>
  );
}
