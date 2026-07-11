import React from 'react';
import { Box, Text } from 'ink';

const WIDTH = 44;

export default function Header({ title }: { title: string }) {
  const inner = `  ·  ·  ·  ${title}  ·  ·  ·`;
  const pad = Math.max(0, WIDTH - 2 - inner.length);
  const left = Math.floor(pad / 2);
  const right = pad - left;

  return (
    <Box flexDirection="column" marginBottom={1}>
      <Text dimColor>{'╭' + '─'.repeat(WIDTH - 2) + '╮'}</Text>
      <Text dimColor>{'│'}<Text>{' '.repeat(left) + inner + ' '.repeat(right)}</Text><Text dimColor>{'│'}</Text></Text>
      <Text dimColor>{'╰' + '─'.repeat(WIDTH - 2) + '╯'}</Text>
    </Box>
  );
}
