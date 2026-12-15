# Ajo Circle — build plan

Team: Kingz Harbor (Kingsley Ibuno — captain; Adejumobi Ireoluwa
Teninlanimi — teammate). Track: On-chain finance and trading.
**Submission deadline: Dec 21, 2026, 16:59 WAT** (15:59 UTC).
Registration details editable until Nov 27, 2026, 15:59 UTC.

All dates are WAT. The plan works back from Dec 21 with a buffer day.

## Milestones

### M0 — Research + scaffold — Nov 22 ✅ DONE
- [x] HARBOR page + ME Network docs studied (NETWORK.md).
- [x] Design written (DESIGN.md).
- [x] Scaffold: contract skeleton, Hardhat config, deploy script, test
      outline, app skeleton, README, BUILD_PLAN.
- [x] Open questions logged (EVM chain ID + EVM RPC + USDT + ME ID
      depth + demo hosting).

### M1 — Confirm the EVM connection — Nov 23–24
- [ ] Ask in the ME dev community (https://t.me/metaearthdevs) and/or
      check the ME docs smart-contract section for:
      - numeric EVM chain ID (testnet) for MetaMask/Hardhat;
      - public EVM JSON-RPC endpoint URL;
      - whether a USDT token exists on ME Network (contract address).
- [ ] Fill the confirmed values into `hardhat.config.js`, `.env`,
      `app/app.js`, and NETWORK.md (mark them confirmed with source + date).
- [ ] Add ME testnet to MetaMask with the confirmed values; get test MEC
      from https://www.mec.me/en-US/faucet; verify the faucet works.
- **Exit test:** `eth_chainId` via the EVM RPC returns the confirmed ID,
  and the faucet funds a test wallet.
- **Owner:** Muse (Kingz/Adejumobi only if the community needs a human
  to ask — the dev Telegram can be joined from Kingz's account if needed).

### M2 — Contract implementation + local tests — Nov 25–28
- [ ] Finish `contracts/AjoCircle.sol` (review the skeleton against
      DESIGN.md; decide the USDT question from M1).
- [ ] `npm install`, `npx hardhat compile` clean.
- [ ] Fill in the pending tests in `test/AjoCircle.test.js` and get the
      full suite green, including the revert cases.
- [ ] Decide: keep native-MEC contributions, or switch to an ERC-20
      token if a USDT address was confirmed.
- **Exit test:** `npx hardhat test` all green on a local Hardhat network.

### M3 — Deploy to ME testnet + verify — Nov 29–Dec 3
- [x] Deploy with `scripts/deploy.js --network meTestnet`. **DONE Nov 29, 2026 ~08:39 WAT** — AjoCircle at 0x21ef3FE87ba703A6cfAd53ce6Ffa8A13252ca02a, tx 0x782aa2a5da54c5bdfd63b51cd9bbb14520a1d4c4b99dcbdd9d3ed50a590a6035.
- [x] Record contract address + deployment tx in `deployments/meTestnet.json`.
- [x] Verify the contract on https://www.explorer-testnet.me and confirm
      the deployment + a full demo rotation (3 members, 1-hour rounds)
      appear on-chain. **DONE Nov 29, 2026 ~08:46 WAT** — full rotation in
      `deployments/demo-rotation-2026-11-29.json`: circle 0, 3 members,
      3 rounds, every member paid 0.03 MEC once, circle closed
      (active=false, currentRound=4, pot=0). 19 txs, all receipts status 1,
      blocks 5576380–5576398. **Caveat:** the ME explorer does NOT index
      EVM transactions (its tx API returns empty for these hashes), so
      there are no clickable explorer links — proof is the RPC-verified
      receipts + final contract state (see the record's `explorer_note`).
- [ ] Fix any deployment or gas issues found. (None found — gas was
      negligible, ~0.00000001 MEC per tx.)
- **Exit test:** a complete rotation (create → join → contribute →
  payout ×2) executed on testnet with explorer links for every tx. **PASSED
  with 3 payouts (full close); explorer links replaced by RPC-verified
  receipts — see caveat above.**

### M4 — Web app — Dec 4–9
- [ ] Fill in `CONTRACT_ADDRESS` in `app/app.js`; finish `loadCircle()`
      and `loadActivity()` (circle view, contribute/payout buttons,
      event history with explorer links).
- [ ] Handle wallet states: no MetaMask, wrong network, pending tx,
      confirmed tx.
- [ ] Test the full demo flow end-to-end in a real browser with MetaMask
      on testnet.
- [ ] Choose demo hosting (free static hosting preferred) — or submit
      with local run instructions if hosting is not ready.
- **Exit test:** the whole demo flow works from the app in a browser,
  start to finish, with no console errors.

### M5 — Polish + submission package — Dec 10–14
- [ ] README run instructions finalised; screenshots of the app +
      explorer records taken.
- [ ] Project description written (target users, problem, core features,
      ME access methods).
- [ ] Code pushed to a repo; final commit noted (submission needs the
      repo link + final commit).
- [ ] Update the registration (edit link) with the project link.
- **Exit test:** a stranger can clone the repo, follow the README, and
  run the app + tests.

### M6 — Demo video — Dec 15–19
- [ ] Record the 3–5 minute demo (English narration or subtitles):
      create circle → members join → contribute → payout → explorer proof.
- [ ] Review the video; re-record if the flow is unclear.
- **Owner note:** recording is a human step (screen + voice). Muse
  prepares the script and the exact click-by-click flow; Kingz records,
  or Adejumobi narrates if he is available.

### M7 — Freeze + submit — Dec 20–21
- [ ] Dec 20: final review of every submission item against the HARBOR
      checklist; no new features after this point.
- [ ] Dec 21 (before 16:59 WAT): submit via the registration edit link.
- [ ] Confirm the submission is accepted and record the confirmation.
- **Exit test:** submission acknowledged; confirmation saved in
  `hidden_files/`.

## Roles

- **Muse:** research, contract, app, tests, deployment, docs, video script.
- **Kingz (captain):** ME community questions if a human voice is
  needed, faucet/wallet steps on his own wallet, demo video recording,
  final submission via the registration edit link.
- **Adejumobi (teammate):** suggested — test the app as a second member
  in the demo rotation, and narrate the video if available. (To confirm
  with him.)

## Risks

1. **EVM chain ID / RPC not published** — the docs describe the Cosmos
   side well but the EVM values are not listed. Mitigation: ask the dev
   community early (M1); fallback is deploying on the Hub via the
   Cosmos path, which would need a different contract approach.
2. **No USDT on ME Network** — demo stays on native MEC; the
   registration text says USDT, so the project description must explain
   the testnet choice honestly.
3. **ME ID depth** — full on-chain ME ID verification may be out of
   reach in 4 weeks; the allowlist design covers the "verified members"
   claim without it.
4. **Demo video** — needs a human to record; schedule it early (Dec 15)
   so there is time to re-record.
