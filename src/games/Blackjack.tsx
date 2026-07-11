import React, { useState, useCallback } from 'react';
import { Box, Text, useInput } from 'ink';
import Header from '../components/Header.js';
import type { Card, CardRank, CardSuit, GameState } from '../types.js';
import { save } from '../store.js';
import { prizeForCredits, generateCode } from '../prizes.js';

const RANKS: CardRank[] = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const SUITS: CardSuit[] = ['♠','♥','♦','♣'];
const BETS = [5, 10, 20, 50];

function buildDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) for (const rank of RANKS) deck.push({ rank, suit, hidden: false });
  return deck.sort(() => Math.random() - 0.5);
}

function cardValue(rank: CardRank): number {
  if (rank === 'A') return 11;
  if (['J','Q','K'].includes(rank)) return 10;
  return parseInt(rank);
}

function handTotal(hand: Card[]): number {
  let total = hand.reduce((s, c) => s + (c.hidden ? 0 : cardValue(c.rank)), 0);
  let aces = hand.filter(c => !c.hidden && c.rank === 'A').length;
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return total;
}

function displayCard(c: Card): string {
  if (c.hidden) return ' ?? ';
  const r = c.rank.padStart(2);
  return `${r}${c.suit}`;
}

function handStr(hand: Card[]): string {
  return hand.map(c => `[${displayCard(c)}]`).join(' ');
}

type Phase = 'betting' | 'playing' | 'dealer' | 'done';

interface Result { label: string; delta: number }

interface Props {
  state: GameState;
  onChange: (s: GameState) => void;
  onBack: () => void;
}

export default function Blackjack({ state, onChange, onBack }: Props) {
  const [betIdx, setBetIdx] = useState(1);
  const [deck, setDeck] = useState<Card[]>(buildDeck());
  const [player, setPlayer] = useState<Card[]>([]);
  const [dealer, setDealer] = useState<Card[]>([]);
  const [phase, setPhase] = useState<Phase>('betting');
  const [result, setResult] = useState<Result | null>(null);
  const [message, setMessage] = useState('place your bet and press d to deal');
  const [newCode, setNewCode] = useState<string | null>(null);

  const bet = BETS[betIdx]!;

  const applyResult = useCallback((delta: number, label: string, pHand: Card[], dHand: Card[], curState: GameState) => {
    const next: GameState = {
      ...curState,
      credits: curState.credits + delta,
      gamesPlayed: curState.gamesPlayed + 1,
      totalWins: delta > 0 ? curState.totalWins + 1 : curState.totalWins,
    };
    const prize = prizeForCredits(next.credits);
    const alreadyClaimed = next.claimCodes.some(c => c.creditsAtWin <= next.credits);
    if (prize && !alreadyClaimed) {
      const code = generateCode(prize, next.credits);
      next.claimCodes = [...next.claimCodes, code];
      setNewCode(code.code);
    }
    save(next);
    onChange(next);
    setResult({ label, delta });
    setPlayer(pHand);
    setDealer(dHand.map(c => ({ ...c, hidden: false })));
    setPhase('done');
  }, []);

  const deal = useCallback(() => {
    if (state.credits < bet) { setMessage('not enough credits'); return; }
    setNewCode(null);
    setResult(null);
    const d = buildDeck();
    const p = [d[0]!, d[2]!];
    const dl = [d[1]!, { ...d[3]!, hidden: true }];
    setDeck(d.slice(4));
    setPlayer(p);
    setDealer(dl);
    setPhase('playing');
    setMessage('');
    // immediate blackjack check
    if (handTotal(p) === 21) {
      const delta = Math.floor(bet * 1.5);
      applyResult(delta, 'blackjack  +' + delta, p, dl, { ...state, credits: state.credits - bet });
    }
  }, [state, bet, applyResult]);

  const hit = useCallback(() => {
    const newCard = deck[0]!;
    const newHand = [...player, newCard];
    setDeck(d => d.slice(1));
    setPlayer(newHand);
    if (handTotal(newHand) > 21) {
      applyResult(-bet, 'bust  -' + bet, newHand, dealer, { ...state, credits: state.credits - bet });
    }
  }, [deck, player, dealer, bet, state, applyResult]);

  const stand = useCallback(() => {
    setPhase('dealer');
    let dHand = dealer.map(c => ({ ...c, hidden: false }));
    let d = [...deck];
    // dealer draws to 17
    while (handTotal(dHand) < 17) {
      dHand = [...dHand, d[0]!];
      d = d.slice(1);
    }
    setDealer(dHand);
    setDeck(d);

    const pTotal = handTotal(player);
    const dTotal = handTotal(dHand);

    if (dTotal > 21 || pTotal > dTotal) {
      applyResult(bet, 'win  +' + bet, player, dHand, { ...state, credits: state.credits - bet });
    } else if (pTotal === dTotal) {
      applyResult(0, 'push  ·  bet returned', player, dHand, { ...state, credits: state.credits - bet });
    } else {
      applyResult(-bet, 'dealer wins  -' + bet, player, dHand, { ...state, credits: state.credits - bet });
    }
  }, [dealer, deck, player, bet, state, applyResult]);

  const doubleDown = useCallback(() => {
    if (state.credits < bet * 2) { setMessage('not enough credits to double'); return; }
    const newCard = deck[0]!;
    const newHand = [...player, newCard];
    setDeck(d => d.slice(1));

    if (handTotal(newHand) > 21) {
      applyResult(-bet * 2, 'bust  -' + (bet * 2), newHand, dealer, { ...state, credits: state.credits - bet * 2 });
      return;
    }

    // auto-stand after double
    let dHand = dealer.map(c => ({ ...c, hidden: false }));
    let d = deck.slice(1);
    while (handTotal(dHand) < 17) { dHand = [...dHand, d[0]!]; d = d.slice(1); }

    const pTotal = handTotal(newHand);
    const dTotal = handTotal(dHand);

    if (dTotal > 21 || pTotal > dTotal) {
      applyResult(bet * 2, 'win double  +' + (bet * 2), newHand, dHand, { ...state, credits: state.credits - bet * 2 });
    } else if (pTotal === dTotal) {
      applyResult(0, 'push  ·  bet returned', newHand, dHand, { ...state, credits: state.credits - bet * 2 });
    } else {
      applyResult(-bet * 2, 'dealer wins  -' + (bet * 2), newHand, dHand, { ...state, credits: state.credits - bet * 2 });
    }
  }, [deck, player, dealer, bet, state, applyResult]);

  useInput(useCallback((input, key) => {
    if (key.escape || input === 'q') { onBack(); return; }
    if (phase === 'betting') {
      if (input === '+' || input === '=') setBetIdx(i => Math.min(i + 1, BETS.length - 1));
      if (input === '-') setBetIdx(i => Math.max(i - 1, 0));
      if (input === 'd') deal();
    }
    if (phase === 'playing') {
      if (input === 'h') hit();
      if (input === 's') stand();
      if (input === 'd') doubleDown();
    }
    if (phase === 'done') {
      if (input === 'd' || input === ' ') {
        setPhase('betting');
        setPlayer([]);
        setDealer([]);
        setResult(null);
        setMessage('place your bet and press d to deal');
      }
    }
  }, [phase, deal, hit, stand, doubleDown]));

  const pTotal = player.length > 0 ? handTotal(player) : null;
  const dVisible = dealer.filter(c => !c.hidden);
  const dTotal = dVisible.length > 0 ? handTotal(dVisible) : null;

  return (
    <Box flexDirection="column" paddingLeft={2}>
      <Header title="claude casino  ·  blackjack" />

      <Box marginBottom={1}>
        <Text dimColor>credits · </Text>
        <Text>{state.credits}</Text>
        <Text dimColor>    bet · </Text>
        <Text>{bet}</Text>
      </Box>

      <Text dimColor>{'─'.repeat(42)}</Text>

      {dealer.length > 0 && (
        <Box flexDirection="column" marginY={1}>
          <Box>
            <Text dimColor>dealer  ·  </Text>
            <Text>{handStr(dealer)}</Text>
            {dTotal !== null && phase !== 'playing' && (
              <Text dimColor>  ·  {dTotal}</Text>
            )}
          </Box>
          <Text dimColor>{'─'.repeat(42)}</Text>
          <Box>
            <Text dimColor>you     ·  </Text>
            <Text>{handStr(player)}</Text>
            {pTotal !== null && (
              <Text dimColor>  ·  {pTotal}</Text>
            )}
          </Box>
        </Box>
      )}

      <Text dimColor>{'─'.repeat(42)}</Text>

      <Box marginTop={1} flexDirection="column">
        {result ? (
          <Text>{result.label}</Text>
        ) : (
          <Text dimColor>{message}</Text>
        )}
        {newCode && (
          <Box marginTop={1} flexDirection="column">
            <Text dimColor>{'─'.repeat(42)}</Text>
            <Text dimColor>prize code · </Text><Text>{newCode}</Text>
            <Text dimColor>redeem at · github.com/louislndr/claudecasino</Text>
          </Box>
        )}
      </Box>

      <Box marginTop={1}>
        {phase === 'betting' && <Text dimColor>d deal  ·  +/- bet  ·  q back</Text>}
        {phase === 'playing' && <Text dimColor>h hit  ·  s stand  ·  d double  ·  q back</Text>}
        {phase === 'done'    && <Text dimColor>space or d to play again  ·  q back</Text>}
      </Box>
    </Box>
  );
}
