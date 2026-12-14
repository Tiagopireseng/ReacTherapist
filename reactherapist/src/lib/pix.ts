/**
 * Static Pix "BR Code" (EMV® QRCPS-MPM) generator, per the Banco Central do Brasil manual.
 * The result can be rendered as a QR code or pasted in any bank app ("Pix copia e cola").
 */
export interface PixInput {
  key: string;
  name: string;
  city: string;
  amount?: number;
  txid?: string;
  description?: string;
}

function field(id: string, value: string): string {
  return id + value.length.toString().padStart(2, '0') + value;
}

/** Remove accents and characters outside the allowed set; trim to max length. */
export function sanitize(text: string, max: number): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 .,\-@/+*$%:]/g, '')
    .trim()
    .slice(0, max);
}

export function crc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function buildPixPayload({ key, name, city, amount, txid, description }: PixInput): string {
  const desc = description ? sanitize(description, 40) : '';
  const account = field('00', 'br.gov.bcb.pix') + field('01', key.trim()) + (desc ? field('02', desc) : '');
  const tx = (txid ?? '').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***';
  const payload =
    field('00', '01') +
    field('26', account) +
    field('52', '0000') +
    field('53', '986') +
    (amount && amount > 0 ? field('54', amount.toFixed(2)) : '') +
    field('58', 'BR') +
    field('59', sanitize(name, 25) || 'RECEBEDOR') +
    field('60', sanitize(city, 15) || 'BRASIL') +
    field('62', field('05', tx)) +
    '6304';
  return payload + crc16(payload);
}
