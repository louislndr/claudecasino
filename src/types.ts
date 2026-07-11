export type Screen = 'menu' | 'slots' | 'blackjack' | 'prizes';

export interface GameState {
  credits: number;
  totalWins: number;
  gamesPlayed: number;
  claimCodes: ClaimCode[];
}

export interface ClaimCode {
  code: string;
  prize: string;
  creditsAtWin: number;
  generatedAt: string;
  redeemed: boolean;
}

export type SlotSymbol = 'BAR' | 'SEV' | 'CHR' | 'LEM' | 'DIA' | 'ORG' | 'WLD';

export type CardSuit = '♠' | '♥' | '♦' | '♣';
export type CardRank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

export interface Card {
  rank: CardRank;
  suit: CardSuit;
  hidden: boolean;
}
