import { describe, expect, it } from 'vitest';
import { localDateTime, parseLocal, startOfWeek, ymd } from './format';

describe('dates', () => {
  it('keeps late-evening times on the same local day', () => {
    const d = new Date(2026, 11, 14, 22, 30);
    expect(localDateTime(d)).toBe('2026-12-14T22:30');
    expect(parseLocal('2026-12-14T22:30').getTime()).toBe(d.getTime());
  });
  it('starts weeks on Monday, including when today is Sunday', () => {
    expect(ymd(startOfWeek(new Date(2026, 11, 13)))).toBe('2026-12-07'); // Sunday
    expect(ymd(startOfWeek(new Date(2026, 11, 14)))).toBe('2026-12-14'); // Monday
  });
});
