import { motion } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import { Logo } from '../../components/PublicChrome';
import { PixCharge } from '../../components/PixCharge';
import { readPaymentLink } from '../../lib/ops';
import { useSettings } from '../../lib/settings';

export default function Pay() {
  const [params] = useSearchParams();
  const data = readPaymentLink(params.get('c') ?? '');
  const s = useSettings();
  return (
    <div className="grid min-h-svh place-items-center px-4 py-10">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-strong w-full max-w-md rounded-[2rem] p-8">
        <div className="mb-6 flex justify-center"><Logo /></div>
        {data ? (
          <PixCharge amount={data.v} description={data.d} txid={data.t} />
        ) : (
          <p className="text-center text-slate-400">Link de pagamento inválido ou expirado. Fale com {s.therapistName} para receber um novo link.</p>
        )}
        <p className="mt-6 text-center text-xs text-slate-500">Recebedor: {s.pixName} · {s.crp}</p>
      </motion.div>
    </div>
  );
}
