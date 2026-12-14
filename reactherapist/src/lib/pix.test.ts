import { describe, expect, it } from 'vitest';
import { buildPixPayload, crc16 } from './pix';

describe('pix', () => {
  it('matches the Banco Central manual example', () => {
    const payload = buildPixPayload({
      key: '123e4567-e12b-12d1-a456-426655440000',
      name: 'Fulano de Tal',
      city: 'BRASILIA',
    });
    expect(payload).toBe(
      '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D',
    );
  });

  it('includes amount, strips accents and computes a valid CRC', () => {
    const p = buildPixPayload({ key: 'a@b.com', name: 'Luísianna Silva', city: 'Fortaleza', amount: 150, txid: 'sess-01' });
    expect(p).toContain('5406150.00');
    expect(p).toContain('5915Luisianna Silva');
    expect(p).toContain('0506sess01');
    expect(crc16(p.slice(0, -4))).toBe(p.slice(-4));
  });
});
