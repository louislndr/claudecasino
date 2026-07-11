import React, { useState, useEffect, useCallback } from 'react';
import { Box, Text, useInput } from 'ink';
import type { SlotSymbol, GameState } from '../types.js';
import { save } from '../store.js';
import { prizeForCredits, generateCode } from '../prizes.js';

// ─── Symbols & payouts ────────────────────────────────────────────────────────

const SYMBOLS: SlotSymbol[] = ['BAR', 'SEV', 'CHR', 'LEM', 'DIA', 'ORG', 'WLD'];
const WEIGHTS:  number[]    = [  12,    3,   14,   14,    5,   14,    5 ];

const PAYOUTS: Record<SlotSymbol, number> = {
  SEV: 100, DIA: 40, WLD: 25, BAR: 15, CHR: 10, LEM: 8, ORG: 8,
};

const SYM_DISPLAY: Record<SlotSymbol, string> = {
  SEV: '  · 7 7 7 · ',
  BAR: '  · B A R · ',
  DIA: '  · D I A · ',
  WLD: '  · W L D · ',
  CHR: '  · C H R · ',
  LEM: '  · L E M · ',
  ORG: '  · O R G · ',
};

const SPIN_FRAMES = [
  '  · · · · · ',
  '  · · · · · ',
  '  · · · · · ',
  '    · · ·   ',
  '      ·     ',
];

const BETS = [5, 10, 20, 50];

function pick(): SlotSymbol {
  const total = WEIGHTS.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < SYMBOLS.length; i++) {
    r -= WEIGHTS[i]!;
    if (r <= 0) return SYMBOLS[i]!;
  }
  return SYMBOLS[0]!;
}

function newReel(): [SlotSymbol, SlotSymbol, SlotSymbol] {
  return [pick(), pick(), pick()];
}

function calcPayout(midRow: [SlotSymbol, SlotSymbol, SlotSymbol], bet: number) {
  const [a, b, c] = midRow;
  if (a === b && b === c) {
    const mult = PAYOUTS[a];
    const label = a === 'SEV' ? '· · · J A C K P O T · · ·'
                : a === 'DIA' ? '· · · B I G  W I N · · ·'
                :               '· · · W I N · · ·';
    return { amount: bet * mult, label };
  }
  if (a === b || b === c || a === c) {
    return { amount: bet * 2, label: '· match ·  +' + (bet * 2) };
  }
  return { amount: 0, label: '' };
}

// ─── ASCII machine builder ─────────────────────────────────────────────────────

const W = 60;  // total machine width

function rep(ch: string, n: number) { return ch.repeat(Math.max(0, n)); }

function center(s: string, width: number) {
  const pad = Math.max(0, width - s.length);
  const l = Math.floor(pad / 2);
  const r = pad - l;
  return rep(' ', l) + s + rep(' ', r);
}

function mline(inner: string) {
  // inner must be exactly W-2 chars
  const trimmed = inner.length > W - 2 ? inner.slice(0, W - 2) : inner.padEnd(W - 2);
  return '║' + trimmed + '║';
}

function topBar()  { return '╔' + rep('═', W - 2) + '╗'; }
function botBar()  { return '╚' + rep('═', W - 2) + '╝'; }
function divBar()  { return '╠' + rep('═', W - 2) + '╣'; }

// Cell chars — inner width = 12, total = 14
const CC = 12;
const cTop  = '┌' + rep('─', CC) + '┐';
const cBot  = '└' + rep('─', CC) + '┘';
const cDiv  = '├' + rep('─', CC) + '┤';
const cBlk  = '│' + rep(' ', CC) + '│';

// A reel row: 3 cells with 4-char gaps, 4-char outer padding
// 4 + 14 + 4 + 14 + 4 + 14 + 4 = 58 = W-2 ✓
function reelRow(
  c1: string, c2: string, c3: string,
  winLine = false
): string {
  const gap = rep(' ', 4);
  const body = c1 + gap + c2 + gap + c3;  // 14+4+14+4+14 = 50
  if (winLine) {
    // replace first 2 spaces of left pad with ▶, and last 2 of right with ▶
    return '  ▶ ' + body + '  ▶ ';   // 5 + 50 + 5 = 60 → inner = 58 ✓
  }
  return '    ' + body + '    ';      // 4 + 50 + 4 = 58 ✓
}

function symCell(sym: string): string {
  return '│' + sym + '│';  // │ + 12 + │ = 14 ✓
}

function buildMachine(
  reels: [[SlotSymbol, SlotSymbol, SlotSymbol], [SlotSymbol, SlotSymbol, SlotSymbol], [SlotSymbol, SlotSymbol, SlotSymbol]],
  spinning: [boolean, boolean, boolean],
  spinFrame: number,
  credits: number,
  bet: number,
  lastWin: number | null,
  message: string,
  prizeCode: string | null,
): string[] {
  const SF = SPIN_FRAMES[spinFrame % SPIN_FRAMES.length]!;

  const sym = (s: SlotSymbol, sp: boolean) => sp ? SF : SYM_DISPLAY[s];

  const [r1, r2, r3] = reels;

  // build credits/bet/win bar (inner = 58 chars)
  const creditStr  = 'credits · ' + credits;
  const betStr     = 'bet · ' + bet;
  const winStr     = 'win · ' + (lastWin !== null ? (lastWin > 0 ? '+' + lastWin : '0') : '----');
  const statsInner = ' ' + creditStr.padEnd(22) + betStr.padEnd(18) + winStr.padEnd(17);

  const lines: string[] = [
    '',
    // ── Header ──────────────────────────────────────────
    ' ╭' + rep('─', W - 4) + '╮',
    ' │' + center('', W - 4) + '│',
    ' │' + center('· · · ·  C L A U D E   C A S I N O  · · · ·', W - 4) + '│',
    ' │' + center('', W - 4) + '│',
    ' ╰' + rep('─', W - 4) + '╯',
    '',
    // ── Reels ────────────────────────────────────────────
    topBar(),
    mline(''),
    mline(reelRow(cTop,  cTop,  cTop)),
    mline(reelRow(cBlk,  cBlk,  cBlk)),
    mline(reelRow(symCell(sym(r1[0], spinning[0])), symCell(sym(r2[0], spinning[1])), symCell(sym(r3[0], spinning[2])))),
    mline(reelRow(cBlk,  cBlk,  cBlk)),
    mline(reelRow(cDiv,  cDiv,  cDiv)),
    mline(reelRow(cBlk,  cBlk,  cBlk, false)),
    // WIN LINE
    mline(reelRow(symCell(sym(r1[1], spinning[0])), symCell(sym(r2[1], spinning[1])), symCell(sym(r3[1], spinning[2])), true)),
    mline(reelRow(cBlk,  cBlk,  cBlk, false)),
    mline(reelRow(cDiv,  cDiv,  cDiv)),
    mline(reelRow(cBlk,  cBlk,  cBlk)),
    mline(reelRow(symCell(sym(r1[2], spinning[0])), symCell(sym(r2[2], spinning[1])), symCell(sym(r3[2], spinning[2])))),
    mline(reelRow(cBlk,  cBlk,  cBlk)),
    mline(reelRow(cBot,  cBot,  cBot)),
    mline(''),
    botBar(),
    // ── Stats ─────────────────────────────────────────────
    topBar(),
    mline(statsInner),
    botBar(),
    // ── Controls ──────────────────────────────────────────
    topBar(),
    mline(''),
    mline(center(message || '· · ·  press  [ SPACE ]  to  spin  · · ·', W - 2)),
    mline(''),
    mline(center('+/-  bet   ·   p  prizes   ·   b  blackjack   ·   q  quit', W - 2)),
    mline(''),
    botBar(),
  ];

  if (prizeCode) {
    lines.push('');
    lines.push(' ╭' + rep('─', W - 4) + '╮');
    lines.push(' │' + center('· · ·  P R I Z E  U N L O C K E D  · · ·', W - 4) + '│');
    lines.push(' │' + center('', W - 4) + '│');
    lines.push(' │' + center('code  ·  ' + prizeCode, W - 4) + '│');
    lines.push(' │' + center('redeem  ·  github.com/louislndr/claudecasino', W - 4) + '│');
    lines.push(' │' + center('', W - 4) + '│');
    lines.push(' ╰' + rep('─', W - 4) + '╯');
  }

  return lines;
}

// ─── Component ────────────────────────────────────────────────────────────────

type ReelTriple = [SlotSymbol, SlotSymbol, SlotSymbol];

interface Props {
  state: GameState;
  onChange: (s: GameState) => void;
  onBack: () => void;
}

export default function Slots({ state, onChange, onBack }: Props) {
  const [reels, setReels] = useState<[ReelTriple, ReelTriple, ReelTriple]>([
    newReel(), newReel(), newReel(),
  ]);
  const [betIdx, setBetIdx] = useState(1);
  const [spinning, setSpinning] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [spinFrame, setSpinFrame] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [message, setMessage] = useState('');
  const [lastWin, setLastWin] = useState<number | null>(null);
  const [prizeCode, setPrizeCode] = useState<string | null>(null);

  const bet = BETS[betIdx]!;

  // Frame ticker — runs whenever any reel is spinning
  useEffect(() => {
    if (!isSpinning) return;
    const id = setInterval(() => setSpinFrame(f => f + 1), 90);
    return () => clearInterval(id);
  }, [isSpinning]);

  const spin = useCallback(() => {
    if (isSpinning || state.credits < bet) return;
    setPrizeCode(null);
    setMessage('');
    setLastWin(null);
    setIsSpinning(true);
    setSpinning([true, true, true]);
    setSpinFrame(0);

    // Stop reels one by one: 600ms, 900ms, 1200ms
    const r1Final = newReel();
    const r2Final = newReel();
    const r3Final = newReel();

    setTimeout(() => {
      setReels(prev => [r1Final, prev[1], prev[2]]);
      setSpinning([false, true, true]);
    }, 600);

    setTimeout(() => {
      setReels(prev => [prev[0], r2Final, prev[2]]);
      setSpinning([false, false, true]);
    }, 900);

    setTimeout(() => {
      setReels([r1Final, r2Final, r3Final]);
      setSpinning([false, false, false]);
      setIsSpinning(false);

      const midRow: [SlotSymbol, SlotSymbol, SlotSymbol] = [r1Final[1], r2Final[1], r3Final[1]];
      const { amount, label } = calcPayout(midRow, bet);

      const next: GameState = {
        ...state,
        credits: state.credits - bet + amount,
        gamesPlayed: state.gamesPlayed + 1,
        totalWins: amount > 0 ? state.totalWins + 1 : state.totalWins,
      };

      setLastWin(amount > 0 ? amount : null);
      if (label) setMessage(label);

      const prize = prizeForCredits(next.credits);
      const alreadyClaimed = next.claimCodes.some(c => c.creditsAtWin <= next.credits);
      if (prize && !alreadyClaimed) {
        const code = generateCode(prize, next.credits);
        next.claimCodes = [...next.claimCodes, code];
        setPrizeCode(code.code);
        setMessage('· · ·  P R I Z E  ·  ' + prize + '  · · ·');
      }

      save(next);
      onChange(next);
    }, 1200);
  }, [isSpinning, state, bet]);

  useInput(useCallback((input, key) => {
    if (key.escape || input === 'q') { onBack(); return; }
    if (input === 'b') { onBack(); return; }
    if (isSpinning) return;
    if (input === ' ') spin();
    if (input === '+' || input === '=') setBetIdx(i => Math.min(i + 1, BETS.length - 1));
    if (input === '-') setBetIdx(i => Math.max(i - 1, 0));
  }, [isSpinning, spin, onBack]));

  const lines = buildMachine(
    reels, spinning, spinFrame,
    state.credits, bet, lastWin, message, prizeCode,
  );

  return (
    <Box flexDirection="column">
      {lines.map((l, i) => <Text key={i}>{l}</Text>)}
    </Box>
  );
}
