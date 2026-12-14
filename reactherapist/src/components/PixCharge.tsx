import { Check, Copy, CreditCard } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { money } from '../lib/format';
import { buildPixPayload } from '../lib/pix';
import { useSettings } from '../lib/settings';
import { Button } from './ui';

export function PixCharge({ amount, description, txid }: { amount: number; description: string; txid: string }) {
  const s = useSettings();
  const [qr, setQr] = useState('');
  const [copied, setCopied] = useState(false);
  const payload = s.pixKey ? buildPixPayload({ key: s.pixKey, name: s.pixName, city: s.pixCity, amount, txid, description }) : '';

  useEffect(() => {
    if (!payload) return;
    QRCode.toDataURL(payload, { margin: 1, width: 320, color: { dark: '#070a16', light: '#ffffff' } }).then(setQr);
  }, [payload]);

  if (!s.pixKey)
    return (
      <div className="rounded-2xl border border-ember-400/30 bg-ember-400/10 p-4 text-sm text-ember-300">
        Chave Pix ainda não configurada. Cadastre-a em <b>Configurações</b> para gerar cobranças.
        {s.paymentLink && (
          <a href={s.paymentLink} target="_blank" rel="noreferrer" className="mt-3 flex items-center gap-2 text-white underline">
            <CreditCard size={16} /> Pagar com cartão
          </a>
        )}
      </div>
    );

  return (
    <div className="space-y-4 text-center">
      <p className="text-4xl font-semibold text-white">{money(amount)}</p>
      <p className="text-sm text-slate-400">{description}</p>
      <div className="mx-auto w-fit rounded-3xl bg-[#ffffff] p-3 shadow-[0_0_60px_-10px_rgb(63_217_198/0.5)]">
        {qr ? <img src={qr} alt="QR Code Pix" className="h-56 w-56" /> : <div className="h-56 w-56 animate-pulse rounded-2xl bg-slate-200" />}
      </div>
      <p className="text-xs text-slate-500">Abra o app do seu banco, escolha Pix → Ler QR Code, ou copie o código abaixo.</p>
      <div className="flex gap-2">
        <code className="min-w-0 flex-1 truncate rounded-2xl bg-white/5 px-3 py-2.5 text-left text-xs text-slate-400">{payload}</code>
        <Button
          size="sm"
          variant="soft"
          onClick={() => {
            navigator.clipboard.writeText(payload);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
        >
          {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? 'Copiado' : 'Copiar'}
        </Button>
      </div>
      {s.paymentLink && (
        <a href={s.paymentLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-aqua-300 hover:underline">
          <CreditCard size={16} /> Prefere cartão? Pagar pelo link
        </a>
      )}
    </div>
  );
}
