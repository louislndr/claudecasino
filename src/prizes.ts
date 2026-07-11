import { randomBytes } from 'crypto';
import type { ClaimCode } from './types.js';

const TIERS = [
  { threshold: 2000, prize: '3 months Claude Pro' },
  { threshold: 1000, prize: '1 month Claude Pro'  },
  { threshold: 500,  prize: '2 weeks Claude Pro'  },
  { threshold: 300,  prize: '1 week Claude Pro'   },
];

export function prizeForCredits(credits: number): string | null {
  for (const t of TIERS) {
    if (credits >= t.threshold) return t.prize;
  }
  return null;
}

export function nextPrizeTier(credits: number): { prize: string; needed: number } | null {
  for (let i = TIERS.length - 1; i >= 0; i--) {
    if (credits < TIERS[i]!.threshold) {
      return { prize: TIERS[i]!.prize, needed: TIERS[i]!.threshold - credits };
    }
  }
  return null;
}

export function generateCode(prize: string, credits: number): ClaimCode {
  const id = randomBytes(4).toString('hex').toUpperCase();
  return {
    code: `CC-${id}`,
    prize,
    creditsAtWin: credits,
    generatedAt: new Date().toISOString(),
    redeemed: false,
  };
}
