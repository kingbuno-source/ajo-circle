# Ajo Circle — on-chain rotating savings (ajo / esusu) on ME Network

Team **Kingz Harbor** — MetaEarth HARBOR Hackathon 2026.
Track: **On-chain finance and trading**.

## What it is

Ajo (esusu) is how millions of Nigerians save together: a trusted group
contributes a fixed amount each round, and one member takes the whole pot in
turn. It runs on trust and memory — contributions get missed, payouts get
delayed, and there is no transparent record when a dispute comes up.

Ajo Circle moves the circle on-chain. Members join a circle and contribute a
fixed amount each round; a smart contract on ME Network holds the pool and
pays the pot to the next member in rotation, so nobody holds the money in
between. Every contribution, rotation order and payout is an on-chain event.

## Core features

1. **Create a circle** — name, fixed contribution per round, round length,
   maximum members. The creator is member 1.
2. **Join a circle** — only ME ID-verified members are admitted. The circle
   creator allowlists verified members (`addVerifiedMember`) after checking
   ME ID off-chain; allowlisted members then join (`joinCircle`). Join order
   is the payout order.
3. **Contribute** — each member pays exactly the fixed amount, once per round.
4. **Automatic rotation payout** — once every member has paid for the round,
   anyone can trigger the payout; the contract sends the whole pot only to
   the member whose turn it is.
5. **Transparent records** — every contribution and payout is an on-chain
   event (`Contributed`, `Payout`).

## Tech

- **Chain:** ME Network testnet (ME Hub, EVM-compatible). EVM chain ID **400**
  (0x190), JSON-RPC `https://beta-hub-8545.explorer-testnet.me`.
  See `NETWORK.md` for sources and confirmed values.
- **Contract:** Solidity `^0.8.17`, developed and tested with Hardhat.
- **App:** plain HTML/CSS/JS + ethers.js v6, MetaMask for wallet connection.
  No build step for the app itself.
- **Token:** contributions are in the native token **MEC** on testnet
  (free from the faucet). The registration text said USDT; no USDT token was
  confirmed on ME testnet, so the demo honestly uses native MEC. The contract
  logic is token-agnostic in structure and can be adapted to an ERC-20.

## Deployed on ME testnet

- **Contract:** `0x21ef3FE87ba703A6cfAd53ce6Ffa8A13252ca02a`
- **Deployment tx:** `0x782aa2a5da54c5bdfd63b51cd9bbb14520a1d4c4b99dcbdd9d3ed50a590a6035`
  (block 5576313, Nov 29, 2026)
- **Full demo rotation executed Nov 29, 2026:** circle 0 ("Kingz Harbor
  Demo"), 3 members, 0.01 MEC per round, 3 rounds; each member received the
  0.03 MEC pot once and the circle closed. 19 transactions, all receipts
  status 1, blocks 5576380–5576398. Full record:
  `deployments/demo-rotation-2026-11-29.json`.
- **Explorer note:** the ME testnet explorer does not index EVM transactions
  (checked Nov 29, 2026), so there are no clickable explorer links for these
  hashes. Proof is the RPC-verified receipts and final contract state in the
  deployment records.

## Repo layout

```
ajo-circle/
├── README.md            — this file
├── NETWORK.md           — ME Network facts and confirmed values
├── DESIGN.md            — contract + app design
├── BUILD_PLAN.md        — milestones working back from Dec 21
├── LICENSE              — MIT
├── contracts/
│   └── AjoCircle.sol    — the circle contract (as deployed Nov 29, 2026)
├── scripts/
│   ├── deploy.js        — deploy script (Hardhat)
│   └── demo-rotation.js — scripted full rotation on testnet
├── test/
│   └── AjoCircle.test.js
├── deployments/
│   ├── meTestnet.json   — contract address + deployment tx
│   └── demo-rotation-2026-11-29.json — 19-tx rotation record
├── app/
│   ├── index.html       — web app
│   ├── app.js           — wallet + contract calls
│   └── style.css
└── hardhat.config.js    — networks (ME testnet chain ID 400)
```

## Run it

```bash
npm install
npx hardhat compile
npx hardhat test          # local tests (Hardhat network)
```

Try the app against the deployed testnet contract: serve `app/` with any
static server, e.g. `npx serve app/` or `python3 -m http.server` inside
`app/`, then open it in a browser with MetaMask:

1. Click **Connect wallet**, then **Add ME testnet to MetaMask**
   (chain ID 400, RPC `https://beta-hub-8545.explorer-testnet.me`,
   native currency MEC, 18 decimals).
2. Get test MEC from the faucet: https://www.mec.me/en-US/faucet
3. Create a circle, or look up circle **0** (the completed demo rotation).
4. To add members: the creator pastes a verified member's address in the
   circle view and clicks **Add verified member**; that member then connects
   with their own wallet and clicks **Join this circle** (before any
   round-1 contribution).
5. Each member clicks **Contribute** once per round; when everyone has
   paid, anyone clicks **Trigger payout**.

## Deploy your own copy to ME testnet

1. Copy `.env.example` to `.env` and set `DEPLOYER_PRIVATE_KEY` to a
   testnet wallet funded with faucet MEC. Never commit `.env`.
2. `npx hardhat run scripts/deploy.js --network meTestnet`
   (RPC and chain ID default to the confirmed testnet values in
   `hardhat.config.js`; override via `.env` if needed.)

## Status

- Nov 29, 2026: deployed to ME testnet; full 3-member demo rotation
  executed and recorded (see `deployments/`).
- Dec 2026: web app wired to the deployed contract (create, allowlist,
  join, contribute, payout, activity).
- Testnet demo only; not audited. Do not use with real funds.
