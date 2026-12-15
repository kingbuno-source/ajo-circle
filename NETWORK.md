# ME Network — facts for the Ajo Circle build

Researched Nov 22, 2026. Sources are official MetaEarth pages/docs unless
noted. Anything marked **TBD** was not found in the official docs I could
read — do not guess it; confirm it from the ME team first.

## What ME Network is

- A modular multi-chain network: **Execution layer (RollApp)**,
  **Settlement layer (ME Hub)**, **Data availability layer (ME DA)**.
- **ME Hub** is the settlement chain (Cosmos SDK + Tendermint). It also runs
  smart contracts itself.
- **EVM-compatible**: ME Network V2.0.17 completed EVM compatibility
  (Ethermint). Solidity **0.6.0–0.8.17**, MetaMask supported, standard
  Ethereum tooling (Hardhat, Foundry, Remix, ethers.js) works.
- **Dual VM**: EVM and WASM side by side.
- **Native token: MEC.** 1 MEC = 10^18 smallest units (EVM wei-equivalent,
  18 decimals — verified on-chain Nov 29, 2026: a 2 MEC faucet claim landed
  as exactly 2×10^18 units). MEC is the gas token on all
  layers. Total supply 20 billion; half permanently staked (UBI backing).
- **Addresses**: Bech32, prefix `me1` (e.g. team wallets
  `me1s5jd4eplrk96yy5cyxgkztgt8k2vyuqjg2tfp7`,
  `me177cmkq9d57sw2cj8mpq8rk3pkxeh5j3dtd740f`). Coin type 118 (BIP44).
- **Block time**: ~3 seconds. Finality in seconds; fees far below major
  public chains (per MetaEarth).

## Testnet (Beta) — verified values

From the official Testnet Node Setup Guide (docs.mec.me):

| Parameter | Value |
| --- | --- |
| Cosmos chain ID | `mechain_400-1` |
| Token | MEC (1 MEC = 10^18 smallest units, 18 decimals — verified on-chain Nov 29, 2026) |
| Block time | ~3 s |
| Hub RPC (Tendermint) | https://beta-hub-26657.explorer-testnet.me |
| Hub REST | https://beta-hub-1317.explorer-testnet.me |
| **EVM chain ID (Hub testnet)** | **400 (0x190)** — confirmed by the MetaEarth Devs Group Admin, Nov 28, 2026 (relayed by Kingz in chat) |
| **EVM JSON-RPC (Hub testnet)** | **https://beta-hub-8545.explorer-testnet.me** — same source. Verified live Nov 28, 2026: `eth_chainId` → `0x190`, chain producing blocks, gas price 7 wei |
| **EVM denom / decimals** | **`umec`** (from Hub REST `/ethermint/evm/v1/params`, Nov 28, 2026); **1 MEC = 10^18 smallest units** — the `10^6 umec` figure recorded Nov 28 was WRONG (Cosmos micro convention assumed, not verified). On-chain proof Nov 29, 2026: the 2 MEC faucet claim landed as 0x1bc16d674ec80000 = 2×10^18 units, and Hardhat `formatEther` reads the balance as 2.0. Gas price (`eth_gasPrice` → 7) is in the smallest unit (wei-equivalent), not umec. The Devs Group Admin's Nov 29 correction (fee ≈ 0.099 MEC) assumed 10^8 units/MEC — also not the on-chain value, but his conclusion stands: 2 MEC is vastly more than enough. |
| **Deployment cost (measured)** | AjoCircle deploy = **1,410,760 gas** with the optimizer on (runs 200; bytecode 6,320 bytes, down from 12,133 unoptimized / 2,651,097 gas). At the network's gas price 7 = **9,875,320 smallest units ≈ 0.0000000099 MEC**. Tests pass with the optimizer on (8 passing, 3 pending, Nov 28, 2026). |
| **DEPLOYED Nov 29, 2026 ~08:39 WAT** | **AjoCircle at 0x21ef3FE87ba703A6cfAd53ce6Ffa8A13252ca02a**, tx 0x782aa2a5da54c5bdfd63b51cd9bbb14520a1d4c4b99dcbdd9d3ed50a590a6035, block 5576313, receipt status 1. Actual: 1,410,876 gas at effective price 8 = 11,287,008 units. Hardhat estimated the fee itself (no manual override in the config, as the Admin asked). Deployer 0xF0eb8Af75d07ef16b112fA22D4AD58155fFF19a5, funded with the 2 MEC faucet claim Kingz completed himself on his phone Nov 29 (code email from metaearth@mepass.vip; the browser's protected code entry failed twice for lack of approval, Kingz typed the code in himself). Funding-watch cron removed after the deploy so it cannot deploy a second copy. |
| **Faucet math** | Faucet gives **2 MEC per claim, 1 claim per address per day** — one claim covers a deployment ~200,000× over (fee ≈ 0.00000001 MEC). Faucet wants the Bech32 `me...` address, not the `0x...` form. |
| Note | `mechain_400-1` and the 26657 RPC are Cosmos/Tendermint, not EVM |
| Hub gRPC | https://beta-hub-9090.explorer-testnet.me:9091 |
| DA node | https://beta-da-26758.explorer-testnet.me |
| Explorer | https://www.explorer-testnet.me |
| Faucet | https://www.mec.me/en-US/faucet |
| Reference RollApp example | https://github.com/openmetaearth/openroll |
| Hub source | https://github.com/openmetaearth/me-hub |

## Mainnet — verified values

| Parameter | Value |
| --- | --- |
| Explorer | https://explorer.mec.me |
| Genesis block | https://explorer.mec.me/en-US/blocks/1?netType=hub |

Mainnet chain ID and EVM values were not needed for the hackathon demo
(testnet is the target) and were not pinned down here.

## Wallets

- **ME Pass** is the official mobile wallet (ME ID + assets + DApps).
  ME ID is KYC-verified on-chain identity; every verified user holds one
  permanently staked MEC.
- **MetaMask** works for the EVM side (per MetaEarth: EVM compatibility
  supports MetaMask). The web app uses MetaMask + ethers.js.
- Team members already hold ME wallets and completed advanced ME ID
  verification (required for the hackathon).

## Developer resources

- Developer Center: https://www.mec.me/en-US/developer-center
- Docs: https://docs.mec.me (Network Details, Account Details, Node
  Deployment Guide, Rollup guide, Smart Contract guide)
- API reference: api-docs.mechain.io
- GitHub org: https://github.com/openmetaearth (me-hub, openroll)
- Dev community Telegram: https://t.me/metaearthdevs
- Dev support email: devsupport@mec.me
- HARBOR page: https://www.mec.me/en-US/hackathon/harbor

## HARBOR submission requirements (from the official page)

- Deadline: **Dec 21, 2026, 15:59 UTC (16:59 WAT)**.
- Registration editable until Nov 27, 2026, 15:59 UTC.
- Needs: (1) project description; (2) code repo + final commit + run
  instructions; (3) demo video 3–5 min, English narration or subtitles;
  (4) online demo entry or local run instructions; (5) run records —
  contract/transaction/call records on ME Network (or Rollapp/Hub info).
- At least one core feature must run on ME Network.
- Judging: Technical 30 / ME Application 25 / Product Value 20 /
  Innovation 15 / UX 10.
- Prizes (unified ranking, one award per team): 1st $40,000; 2nd $30,000;
  3rd 2× $10,000; Outstanding 1× $4,000, 1× $3,000, 3× $1,000.
  Total pool $100,000 USDT.
- Prize paid to the captain's MEC-linked wallet within 15 working days
  after Demo Day.

## OPEN QUESTIONS — confirm before deploying

1. **EVM chain ID (numeric, for MetaMask/Hardhat). ANSWERED Nov 28, 2026: 400 (0x190).**
   Confirmed by the MetaEarth Devs Group Admin (relayed by Kingz in chat),
   and verified live via `eth_chainId` → `0x190`. Filled into `.env` as
   `ME_TESTNET_CHAIN_ID=400` and `hardhat.config.js` reads it from there.
   The V2.0.16 upgrade announcement's "EVM Chain ID adjustment" was this value.
2. **EVM JSON-RPC endpoint URL. ANSWERED Nov 28, 2026:
   https://beta-hub-8545.explorer-testnet.me.**
   Same source as (1); verified live Nov 28, 2026 (chain live, gas price
   7 wei). Filled into `.env` as `ME_TESTNET_RPC`. The docs' "typically
   port 8545" hint matches this endpoint.
3. **USDT on ME Network.** The registration text promises USDT
   contributions. No USDT token contract address on ME Network was found.
   If none exists, the demo uses native MEC (faucet-funded, no real
   value). Decide at the contract milestone: keep MEC, or integrate a
   real USDT/MRC token if one is confirmed.
4. **ME ID on-chain check.** Full on-chain ME ID verification would need
   the ME ID protocol/SDK. The design uses an owner-managed allowlist of
   verified member addresses instead (see DESIGN.md). Confirm whether the
   judges expect deeper ME ID integration; if so, that becomes a stretch
   goal, not a blocker.
5. **Demo hosting.** The submission wants an online demo entry. No hosting
   is chosen yet (options: static hosting for the app; contract is the
   on-chain part). Decide at the app milestone — free static hosting is
   preferred (no spend).
