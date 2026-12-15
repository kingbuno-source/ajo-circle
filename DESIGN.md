# Ajo Circle — design

## Problem

Ajo/esusu circles run on trust: one person collects the money, members
remember who paid, payouts can be late or disputed, and there is no record
anyone can check. Ajo Circle puts the money and the rules in a smart
contract so the circle enforces itself.

## Users

- **Circle creators** — anyone who wants to run a savings circle with
  friends, family, a cooperative or a work group.
- **Members** — ME ID-verified people who join and contribute each round.
- **Why them:** rotating savings is already a daily habit for millions of
  Nigerians; the product digitises a behaviour that exists, it does not
  have to teach a new one.

## Smart contract — `AjoCircle.sol`

One contract holds many circles. Each circle is created with fixed rules;
the contract enforces them.

### Circle parameters (set at creation, immutable)

| Field | Meaning |
| --- | --- |
| `name` | Circle name, e.g. "December Traders" |
| `contribution` | Fixed amount per member per round (wei MEC) |
| `roundDuration` | Seconds per round (e.g. 7 days = 604800) |
| `maxMembers` | Member cap (e.g. 10) |
| `creator` | Address that created it; manages the verified allowlist |

### State per circle

- `members[]` — addresses in join order (this order is the payout order).
- `isMember` — membership lookup.
- `paidRounds[member]` — how many rounds each member has paid for.
- `currentRound` — 1-based round counter.
- `roundDeadline` — timestamp by which the current round's contributions
  are due.
- `pot` — MEC held for the current round (contract balance per circle).
- `active` — false once all rounds are complete.
- `verified[member]` — allowlist flag (creator adds ME ID-verified members).

### Functions

| Function | Who | What it does |
| --- | --- | --- |
| `createCircle(name, contribution, roundDuration, maxMembers)` | anyone | Creates a circle; creator is auto-added as member 1 and verified. Emits `CircleCreated`. |
| `addVerifiedMember(circleId, member)` | creator | Allowlist a verified person. Emits `MemberVerified`. |
| `joinCircle(circleId)` | verified, non-member | Joins before the first round starts. Emits `Joined`. |
| `contribute(circleId)` payable | member | Pays exactly `contribution` for the current round. One payment per member per round. Emits `Contributed`. |
| `payoutRound(circleId)` | anyone | When every member has paid for the current round, sends the whole pot to the member whose turn it is (`members[(currentRound-1) % members.length]`), advances the round, resets the deadline. Emits `Payout`. |
| `getCircle(circleId)` | anyone (view) | Full circle state for the app. |
| `getMembers(circleId)` | anyone (view) | Member list + who has paid this round. |
| `nextRecipient(circleId)` | anyone (view) | Who receives the current round's pot. |

### Rules enforced on-chain

- Contributions must be exactly the fixed amount — no short payments.
- One contribution per member per round — no double paying.
- Only verified members can join (allowlist).
- Nobody can join after round 1 starts.
- Payout goes only to the member whose turn it is, and only after every
  member has paid for that round.
- The creator never holds the money — the contract holds the pot between
  contribution and payout.
- The circle ends after every member has received the pot once
  (`currentRound > members.length`); after that, `active` is false.

### Deliberate simplifications (v1)

- **Late/missed payments:** v1 does not punish late payers; the round
  simply cannot pay out until everyone has paid. A deadline + forfeit rule
  is a v2 feature. (The demo uses short rounds, e.g. 1 hour, so a full
  rotation can be shown quickly.)
- **Leaving mid-circle:** not supported in v1. Members commit for the
  whole rotation.
- **Token:** native MEC on testnet. See NETWORK.md open question 3 for the
  USDT question.
- **ME ID:** the contract checks an allowlist the creator manages
  (off-chain verification that the member holds an ME ID). Full on-chain
  ME ID proof is a stretch goal — see NETWORK.md open question 4.

### Security notes (for the test milestone)

- Payout uses a checks-effects-interactions pattern (update round state
  before sending) and a simple reentrancy guard.
- No external calls except the payout transfer.
- `contribute` is payable with an exact-value check; accidental over/under
  payments revert.
- Before the demo: run the Hardhat test suite covering create/join/
  contribute/payout, double-pay revert, wrong-amount revert, unverified
  join revert, and payout-to-wrong-person impossibility.

## Web app — `app/`

Single-page app, no framework, ethers.js v6 from CDN, MetaMask only.

### Screens (one page, sections)

1. **Connect** — "Connect wallet" button; shows connected address and
   ME testnet status; "Add ME testnet to MetaMask" helper (uses the
   confirmed chain ID/RPC from NETWORK.md).
2. **Create a circle** — form: name, contribution (MEC), round length,
   max members. Submits `createCircle`.
3. **My circles** — list of circles the wallet is in, with per-circle:
   members, current round, who is next to be paid, who has paid this
   round, pot size, round deadline, and a **Contribute** button
   (enabled only if the member has not paid this round) and a
   **Trigger payout** button (enabled when everyone has paid).
4. **Circle activity** — recent events (contributions/payouts) read from
   the contract, with links to the explorer.

### App states to handle

- No MetaMask installed → message + link to install.
- Wrong network → "Switch to ME testnet" button.
- Transaction pending → disabled buttons + status text.
- Transaction confirmed → refresh circle state + explorer link.

## Demo flow (for the video)

1. Creator creates a circle (3 members, 0.1 MEC/round, 1-hour rounds).
2. Two members join (allowlisted first).
3. All three contribute round 1 → payout fires to member 1.
4. All three contribute round 2 → payout fires to member 2.
5. Show the explorer: contributions + payouts on-chain.

Short rounds keep the demo inside 3–5 minutes; the same flow works with
real 7-day rounds.
