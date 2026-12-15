// Demo rotation on ME Hub testnet — full AjoCircle proof run.
// Usage: npx hardhat run scripts/demo-rotation.js --network meTestnet
//
// Flow: create circle (creator = deployer, member 1) -> verify + join
// 2 fresh members -> 3 rounds of [everyone contributes -> payout].
// After round 3 every member has received the pot once and the circle
// closes. Every tx hash is logged and written to
// deployments/demo-rotation-2026-11-29.json with explorer links.
//
// Demo amounts are tiny on purpose: contribution 0.01 MEC, members
// funded with 0.1 MEC each from the deployer (fees are ~0.00000001 MEC).

const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

const EXPLORER = "https://www.explorer-testnet.me";
const CONTRIBUTION = hre.ethers.parseEther("0.01");
const MEMBER_FUNDING = hre.ethers.parseEther("0.1");

async function main() {
  const record = JSON.parse(
    fs.readFileSync(path.join(__dirname, "..", "deployments", "meTestnet.json"), "utf8")
  );
  const contractAddress = record.address;
  console.log("Contract:", contractAddress);

  const [deployer] = await hre.ethers.getSigners();
  console.log("Creator/deployer:", deployer.address);
  console.log("Deployer balance:", hre.ethers.formatEther(await hre.ethers.provider.getBalance(deployer.address)), "MEC");

  const AjoCircle = await hre.ethers.getContractFactory("AjoCircle");
  const ajo = AjoCircle.attach(contractAddress);

  const txs = [];
  const logTx = async (label, tx) => {
    const receipt = await tx.wait();
    console.log(`${label}: ${tx.hash} (block ${receipt.blockNumber}, gas ${receipt.gasUsed}, status ${receipt.status})`);
    if (receipt.status !== 1) throw new Error(`${label} FAILED: ${tx.hash}`);
    txs.push({ label, hash: tx.hash, blockNumber: Number(receipt.blockNumber), explorer: `${EXPLORER}/tx/${tx.hash}` });
    return receipt;
  };

  // --- 1. Create the circle (creator = member 1, verified) ---
  const createTx = await ajo.createCircle("Kingz Harbor Demo", CONTRIBUTION, 3600, 3);
  const createReceipt = await logTx("createCircle", createTx);
  const createdEvent = createReceipt.logs
    .map((l) => { try { return ajo.interface.parseLog(l); } catch { return null; } })
    .find((e) => e && e.name === "CircleCreated");
  const circleId = Number(createdEvent.args.circleId);
  console.log("Circle id:", circleId);

  // --- 2. Two fresh member wallets, funded by the deployer ---
  const members = [];
  for (let i = 0; i < 2; i++) {
    const wallet = hre.ethers.Wallet.createRandom().connect(hre.ethers.provider);
    const fundTx = await deployer.sendTransaction({ to: wallet.address, value: MEMBER_FUNDING });
    await logTx(`fund member ${i + 2} (${wallet.address})`, fundTx);
    members.push(wallet);
  }

  // --- 3. Verify + join (before any contribution) ---
  for (let i = 0; i < members.length; i++) {
    await logTx(`addVerifiedMember ${members[i].address}`, await ajo.addVerifiedMember(circleId, members[i].address));
    await logTx(`joinCircle member ${i + 2}`, await ajo.connect(members[i]).joinCircle(circleId));
  }
  const allMembers = [deployer, ...members];
  console.log("Members:", await ajo.getMembers(circleId));

  // --- 4. Three rounds: everyone contributes, then payout ---
  const payouts = [];
  for (let round = 1; round <= 3; round++) {
    const recipient = await ajo.nextRecipient(circleId);
    console.log(`--- Round ${round}: next recipient ${recipient} ---`);
    for (let i = 0; i < allMembers.length; i++) {
      const signer = allMembers[i];
      const c = ajo.connect(signer);
      await logTx(`round ${round} contribute member ${i + 1}`, await c.contribute(circleId, { value: CONTRIBUTION }));
    }
    const before = await hre.ethers.provider.getBalance(recipient);
    const payoutReceipt = await logTx(`round ${round} payoutRound -> ${recipient}`, await ajo.payoutRound(circleId));
    const after = await hre.ethers.provider.getBalance(recipient);
    const payoutEvent = payoutReceipt.logs
      .map((l) => { try { return ajo.interface.parseLog(l); } catch { return null; } })
      .find((e) => e && e.name === "Payout");
    const amount = payoutEvent ? payoutEvent.args.amount : after - before;
    console.log(`Round ${round} paid ${hre.ethers.formatEther(amount)} MEC to ${recipient}`);
    payouts.push({ round, recipient, amountMEC: hre.ethers.formatEther(amount) });
  }

  // --- 5. Final state ---
  const c = await ajo.getCircle(circleId);
  console.log("Final: active =", c.active, "| currentRound =", Number(c.currentRound), "| pot =", hre.ethers.formatEther(c.pot));
  if (c.active) throw new Error("Circle should be closed after 3 rounds");

  const out = {
    network: "meTestnet",
    contract: contractAddress,
    circleId,
    name: "Kingz Harbor Demo",
    contributionMEC: "0.01",
    roundDurationSeconds: 3600,
    maxMembers: 3,
    creator: deployer.address,
    members: members.map((m) => m.address),
    payouts,
    transactions: txs,
    finalState: { active: c.active, currentRound: Number(c.currentRound), potMEC: hre.ethers.formatEther(c.pot) },
    ranAt: new Date().toISOString(),
  };
  const outFile = path.join(__dirname, "..", "deployments", "demo-rotation-2026-11-29.json");
  fs.writeFileSync(outFile, JSON.stringify(out, null, 2));
  console.log("Rotation record written to:", outFile);
  console.log("DONE — full rotation complete, circle closed.");
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
