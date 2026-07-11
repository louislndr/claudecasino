import React, { useState, useEffect, useCallback } from 'react';
import { Box, Text, useInput } from 'ink';
import Header from '../components/Header.js';
import type { SlotSymbol, GameState } from '../types.js';
import { save } from '../store.js';
import { prizeForCredits, generateCode } from '../prizes.js';

const SYMBOLS: SlotSymbol[] = ['BAR', 'SEV', 'CHR', 'LEM', 'DIA', 'ORG', 'WLD'];
const WEIGHTS:  number[]    = [  10,   3,    15,   15,   5,    15,   5  ];

const PAYOUTS: Record<string, number> = {
  SEV: 100,
  DIA: 40,
  WLD: 25,
  BAR: 15,
  CHR: 10,
  LEM: 8,
  ORG: 8,
};

const BETS = [5, 10, 20, 50];

const SPIN_FRAMES = ['·', '· ·', '· · ·'];

function pickSymbol(): SlotSymbol {
  const total = WEIGHTS.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < SYMBOLS.length; i++) {
    r -= WEIGHTS[i]!;
    if (r <= 0) return SYMBOLS[i]!;
  }
  return SYMBOLS[0]!;
}

function calcPayout(reels: SlotSymbol[], bet: number): { amount: number; label: string } {
  const [a, b, c] = reels;
  if (a === b && b === c) {
    const mult = PAYOUTS[a!] ?? 8;
    return { amount: bet * mult, label: a === 'SEV' ? 'JACKPOT' : a === 'DIA' ? 'BIG WIN' : 'WIN' };
  }
  // two of a kind (not wild)
  if (a === b || b === c || a === c) {
    return { amount: bet * 2, label: 'match' };
  }
  return { amount: 0, label: '' };
}

function reelDisplay(sym: SlotSymbol): string {
  return ` ${sym} `;
}

interface Props {
  state: GameState;
  onChange: (s: GameState) => void;
  onBack: () => void;
}

type SpinState = 'idle' | 'spinning' | 'result';

export default function Slots({ state, onChange, onBack }: Props) {
  const [reels, setReels] = useState<SlotSymbol[]>(['BAR', 'CHR', 'LEM']);
  const [betIdx, setBetIdx] = useState(1);
  const [spinning, setSpinning] = useState<SpinState>('idle');
  const [frame, setFrame] = useState(0);
  const [message, setMessage] = useState('press space to spin');
  const [newCode, setNewCode] = useState<string | null>(null);

  const bet = BETS[betIdx]!;

  useEffect(() => {
    if (spinning !== 'spinning') return;
    const id = setInterval(() => {
      setReels([pickSymbol(), pickSymbol(), pickSymbol()]);
      setFrame(f => f + 1);
    }, 80);
    const stop = setTimeout(() => {
      clearInterval(id);
      const final = [pickSymbol(), pickSymbol(), pickSymbol()];
      setReels(final);
      setSpinning('result');

      const { amount, label } = calcPayout(final, bet);
      const next: GameState = {
        ...state,
        credits: state.credits - bet + amount,
        gamesPlayed: state.gamesPlayed + 1,
        totalWins: amount > 0 ? state.totalWins + 1 : state.totalWins,
      };

      if (amount > 0) {
        setMessage(`${label}  +${amount} credits`);
      } else {
        setMessage('no match · try again');
      }

      // check for prize
      const prize = prizeForCredits(next.credits);
      const alreadyClaimed = next.claimCodes.some(c => c.creditsAtWin <= next.credits && !c.redeemed);
      if (prize && !alreadyClaimed) {
        const code = generateCode(prize, next.credits);
        next.claimCodes = [...next.claimCodes, code];
        setNewCode(code.code);
        setMessage(`prize unlocked · ${prize}`);
      }

      save(next);
      onChange(next);

      setTimeout(() => setSpinning('idle'), 600);
    }, 900);

    return () => { clearInterval(id); clearTimeout(stop); };
  }, [spinning]);

  useInput(useCallback((input, key) => {
    if (key.escape || input === 'q') { onBack(); return; }
    if (spinning !== 'idle') return;

    if (input === ' ') {
      if (state.credits < bet) { setMessage('not enough credits'); return; }
      setNewCode(null);
      setMessage('');
      setFrame(0);
      setSpinning('spinning');
    }
    if (input === '+' || input === '=') setBetIdx(i => Math.min(i + 1, BETS.length - 1));
    if (input === '-') setBetIdx(i => Math.max(i - 1, 0));
  }, [spinning, state.credits, bet]));

  const spinDots = SPIN_FRAMES[frame % SPIN_FRAMES.length] ?? '·';

  return (
    <Box flexDirection="column" paddingLeft={2}>
      <Header title="claude casino  ·  slots" />

      <Box marginBottom={1}>
        <Text dimColor>credits · </Text>
        <Text>{state.credits}</Text>
        <Text dimColor>    bet · </Text>
        <Text>{bet}</Text>
      </Box>

      <Text dimColor>{'─'.repeat(42)}</Text>

      <Box marginY={1} gap={2}>
        {reels.map((sym, i) => (
          <Box key={i} flexDirection="column">
            <Text dimColor>╭───────╮</Text>
            <Text dimColor>│</Text><Text>       </Text><Text dimColor>│</Text>
            <Text dimColor>│</Text>
            <Text>{spinning === 'spinning' ? `  ${spinDots.padEnd(3)} ` : `  ${reelDisplay(sym)} `}</Text>
            <Text dimColor>│</Text>
            <Text dimColor>│</Text><Text>       </Text><Text dimColor>│</Text>
            <Text dimColor>╰───────╯</Text>
          </Box>
        ))}
      </Box>

      <Text dimColor>{'─'.repeat(42)}</Text>

      <Box marginTop={1} flexDirection="column">
        {message ? <Text>{message}</Text> : <Text> </Text>}
        {newCode && (
          <Box marginTop={1} flexDirection="column">
            <Text dimColor>{'─'.repeat(42)}</Text>
            <Text dimColor>prize code · </Text><Text>{newCode}</Text>
            <Text dimColor>redeem at · github.com/louislndr/claudecasino</Text>
          </Box>
        )}
      </Box>

      <Box marginTop={1}>
        <Text dimColor>space spin  ·  +/- bet  ·  q back</Text>
      </Box>
    </Box>
  );
}
