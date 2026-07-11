# claude casino

play slots and blackjack while claude code is building.
win credits · unlock prize codes · redeem for claude pro.

---

## install

```bash
git clone https://github.com/louislndr/claudecasino
cd claudecasino
npm install
npm run build
npm link          # makes `claudecasino` available globally
```

---

## play

```bash
claudecasino
```

or in dev mode:

```bash
npm run dev
```

---

## wire up to claude code

add this hook to `~/.claude/settings.json` so the casino auto-launches
whenever claude code starts running a tool:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "/path/to/claudecasino/hooks/launch.sh"
          }
        ]
      }
    ]
  }
}
```

replace `/path/to/claudecasino` with the actual path.

---

## prizes

| credits | prize              |
|---------|--------------------|
| 300     | 1 week claude pro  |
| 500     | 2 weeks claude pro |
| 1000    | 1 month claude pro |
| 2000    | 3 months claude pro|

when you hit a threshold, the app generates a claim code like `CC-4A3F9B12`.

**to redeem:** open an issue on this repo titled `claim: CC-XXXXXXXX`
and i'll manually gift you the subscription.

---

## games

### slots
- symbols: BAR (15×) · SEV (100×) · DIA (40×) · WLD (25×) · CHR/LEM/ORG (8–10×)
- 3 of a kind = big payout · 2 of a kind = 2× bet
- bets: 5 · 10 · 20 · 50 credits
- `space` spin · `+/-` change bet · `q` quit

### blackjack
- standard rules · dealer hits soft 16 · stands on 17
- win 1:1 · blackjack 1.5× · push returns bet
- `d` deal · `h` hit · `s` stand · `d` double down · `q` quit

---

credits saved at `~/.claudecasino/state.json` · persist across sessions
