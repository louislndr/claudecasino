import React, { useState, useCallback } from 'react';
import { Box, Text, useInput, useApp } from 'ink';
import type { Screen, GameState } from './types.js';
import Header from './components/Header.js';
import Slots from './games/Slots.js';
import Blackjack from './games/Blackjack.js';
import { topUp } from './store.js';
import { nextPrizeTier } from './prizes.js';

const MENU_ITEMS = ['slots', 'blackjack', 'prizes', 'quit'] as const;

function Menu({ state, onChange }: { state: GameState; onChange: (s: GameState) => void; onSelect: (s: Screen | 'quit') => void }) {
  return null; // handled inline in App
}

export default function App({ initialState }: { initialState: GameState }) {
  const { exit } = useApp();
  const [screen, setScreen] = useState<Screen>('menu');
  const [cursor, setCursor] = useState(0);
  const [state, setState] = useState<GameState>(() => topUp(initialState));

  const handleChange = useCallback((s: GameState) => {
    setState(topUp(s));
  }, []);

  useInput(useCallback((input, key) => {
    if (screen !== 'menu') return;
    if (key.upArrow) setCursor(c => (c - 1 + MENU_ITEMS.length) % MENU_ITEMS.length);
    if (key.downArrow) setCursor(c => (c + 1) % MENU_ITEMS.length);
    if (key.return || input === ' ') {
      const selected = MENU_ITEMS[cursor]!;
      if (selected === 'quit') exit();
      else setScreen(selected as Screen);
    }
    if (key.escape || input === 'q') exit();
  }, [screen, cursor, exit]));

  if (screen === 'slots') {
    return <Slots state={state} onChange={handleChange} onBack={() => setScreen('menu')} />;
  }
  if (screen === 'blackjack') {
    return <Blackjack state={state} onChange={handleChange} onBack={() => setScreen('slots')} />;
  }
  if (screen === 'prizes') {
    return <PrizesScreen state={state} onBack={() => setScreen('menu')} />;
  }

  const next = nextPrizeTier(state.credits);

  return (
    <Box flexDirection="column" paddingLeft={2}>
      <Header title="claude casino" />

      <Text dimColor>play while claude code is working  ·  ·  ·</Text>

      <Box marginTop={1} flexDirection="column">
        <Text dimColor>{'─'.repeat(42)}</Text>
        {MENU_ITEMS.map((item, i) => (
          <Box key={item} marginTop={i === 0 ? 1 : 0}>
            <Text dimColor>{cursor === i ? '› ' : '  '}</Text>
            <Text dimColor={cursor !== i}>{item}</Text>
          </Box>
        ))}
        <Box marginTop={1}>
          <Text dimColor>{'─'.repeat(42)}</Text>
        </Box>
      </Box>

      <Box marginTop={1} flexDirection="column">
        <Box>
          <Text dimColor>credits  ·  </Text>
          <Text>{state.credits}</Text>
        </Box>
        {next && (
          <Box>
            <Text dimColor>next prize  ·  {next.needed} more for {next.prize}</Text>
          </Box>
        )}
        {state.claimCodes.length > 0 && (
          <Box>
            <Text dimColor>unclaimed codes  ·  {state.claimCodes.filter(c => !c.redeemed).length}</Text>
          </Box>
        )}
      </Box>

      <Box marginTop={1}>
        <Text dimColor>↑↓ navigate  ·  enter select  ·  q quit</Text>
      </Box>
    </Box>
  );
}

function PrizesScreen({ state, onBack }: { state: GameState; onBack: () => void }) {
  useInput(useCallback((input, key) => {
    if (key.escape || input === 'q') onBack();
  }, [onBack]));

  const codes = state.claimCodes;

  return (
    <Box flexDirection="column" paddingLeft={2}>
      <Header title="claude casino  ·  prizes" />
      <Text dimColor>{'─'.repeat(42)}</Text>

      {codes.length === 0 ? (
        <Box marginTop={1}><Text dimColor>no prizes yet  ·  keep playing</Text></Box>
      ) : (
        <Box marginTop={1} flexDirection="column">
          {codes.map((c, i) => (
            <Box key={i} flexDirection="column" marginBottom={1}>
              <Box>
                <Text dimColor>code  ·  </Text>
                <Text>{c.code}</Text>
                {c.redeemed && <Text dimColor>  ·  redeemed</Text>}
              </Box>
              <Box>
                <Text dimColor>prize  ·  {c.prize}</Text>
              </Box>
              <Box>
                <Text dimColor>won at  ·  {c.creditsAtWin} credits</Text>
              </Box>
            </Box>
          ))}
          <Text dimColor>{'─'.repeat(42)}</Text>
          <Text dimColor>redeem at  ·  github.com/louislndr/claudecasino</Text>
        </Box>
      )}

      <Box marginTop={1}><Text dimColor>q back</Text></Box>
    </Box>
  );
}
