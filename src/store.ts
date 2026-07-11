import fs from 'fs';
import os from 'os';
import path from 'path';
import type { GameState, ClaimCode } from './types.js';

const DIR = path.join(os.homedir(), '.claudecasino');
const FILE = path.join(DIR, 'state.json');

const DEFAULT: GameState = {
  credits: 200,
  totalWins: 0,
  gamesPlayed: 0,
  claimCodes: [],
};

export function load(): GameState {
  try {
    if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true });
    if (!fs.existsSync(FILE)) return { ...DEFAULT };
    const data = JSON.parse(fs.readFileSync(FILE, 'utf-8')) as Partial<GameState>;
    return { ...DEFAULT, ...data };
  } catch {
    return { ...DEFAULT };
  }
}

export function save(state: GameState): void {
  try {
    if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(state, null, 2));
  } catch { /* silent */ }
}

export function addClaimCode(state: GameState, code: ClaimCode): GameState {
  const next = { ...state, claimCodes: [...state.claimCodes, code] };
  save(next);
  return next;
}

export function topUp(state: GameState): GameState {
  if (state.credits < 20) {
    const next = { ...state, credits: 200 };
    save(next);
    return next;
  }
  return state;
}
