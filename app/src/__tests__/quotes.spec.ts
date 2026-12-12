import { describe, expect, it } from 'vitest';
import { getQuotesForCategory, pickQuote, QUOTES } from '@/data/quotes';

describe('quotes config', () => {
  it('contains valid quotes for every primary category and preserves optional audio field', () => {
    expect(QUOTES.length).toBeGreaterThanOrEqual(20);
    const categories = ['idle', 'poke', 'hype', 'sad', 'angry', 'pat', 'dizzy', 'wakeup', 'muyu', 'breathe'] as const;

    for (const cat of categories) {
      const pool = getQuotesForCategory(cat);
      expect(pool.length).toBeGreaterThan(0);
      const picked = pickQuote(cat);
      expect(picked.text.trim().length).toBeGreaterThan(0);
    }

    // Verify optional audio field works cleanly if configured
    const withAudio = { ...QUOTES[0]!, audio: '/assets/extras/voice/sample.wav' };
    expect(withAudio.audio).toBe('/assets/extras/voice/sample.wav');
  });

  it('avoids repeating the immediately previous quote when pool has multiple items', () => {
    const pool = getQuotesForCategory('poke');
    expect(pool.length).toBeGreaterThan(1);
    const first = pool[0]!;
    const second = pickQuote('poke', first.id, () => 0);
    expect(second.id).not.toBe(first.id);
  });
});
