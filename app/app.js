// Ajo Circle web app — wires MetaMask + ethers.js v6 to the AjoCircle contract.
// Wired Dec 4, 2026 (app milestone, Dec 4–9): contract address, chain ID and
// RPC filled in from the Nov 29, 2026 testnet deployment (see NETWORK.md).
// Remaining for the milestone: live MetaMask smoke test on the phone, then
// the demo video + submission packaging (Dec 10–14).

"use strict";

// ---- Config (wired to the Nov 29, 2026 testnet deployment) ------------------
const CONTRACT_ADDRESS = "0x21ef3FE87ba703A6cfAd53ce6Ffa8A13252ca02a"; // AjoCircle, ME testnet, deployed Nov 29, 2026 (tx 0x782aa2a5da54c5bdfd63b51cd9bbb14520a1d4c4b99dcbdd9d3ed50a590a6035, block 5576313)
const ME_TESTNET_CHAIN_ID = 400; // confirmed by the MetaEarth Devs Group Admin, Nov 28, 2026; verified live eth_chainId -> 0x190
const ME_TESTNET_RPC = "https://beta-hub-8545.explorer-testnet.me"; // same source, verified live Nov 28, 2026
// Note: the ME testnet explorer does not index EVM transactions (checked
// Nov 29, 2026), so activity shows transaction hashes as text, not links.

// Minimal ABI — only the functions the app calls.
const ABI = [
  "function createCircle(string name, uint256 contribution, uint256 roundDuration, uint256 maxMembers) returns (uint256)",
  "function addVerifiedMember(uint256 circleId, address member)",
  "function joinCircle(uint256 circleId)",
  "function contribute(uint256 circleId) payable",
  "function payoutRound(uint256 circleId)",
  "function getCircle(uint256 circleId) view returns (tuple(address creator, string name, uint256 contribution, uint256 roundDuration, uint256 maxMembers, address[] members, uint256 currentRound, uint256 roundDeadline, uint256 pot, bool active, uint256 createdAt))",
  "function getMembers(uint256 circleId) view returns (address[])",
  "function nextRecipient(uint256 circleId) view returns (address)",
  "function hasPaidThisRound(uint256 circleId, address member) view returns (bool)",
  "function isMember(uint256 circleId, address member) view returns (bool)",
  "function nextCircleId() view returns (uint256)",
  "event Contributed(uint256 indexed circleId, address indexed member, uint256 indexed round, uint256 amount)",
  "event Payout(uint256 indexed circleId, address indexed recipient, uint256 indexed round, uint256 amount)",
];

// ---- State -----------------------------------------------------------------
let provider = null;
let signer = null;
let contract = null;
let account = null;

const $ = (id) => document.getElementById(id);
const statusEl = (id, msg) => { $(id).textContent = msg; };

// ---- Wallet ----------------------------------------------------------------
async function connectWallet() {
  if (!window.ethereum) {
    statusEl("wallet-status", "MetaMask is not installed. Install it first, then reload this page.");
    return;
  }
  try {
    provider = new ethers.BrowserProvider(window.ethereum);
    const accounts = await provider.send("eth_requestAccounts", []);
    account = accounts[0];
    signer = await provider.getSigner();
    contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
    statusEl("wallet-status", "Connected: " + account);
    $("add-network-btn").disabled = false;
    $("create-btn").disabled = false;
    $("lookup-btn").disabled = false;
    await ensureNetwork();
    await loadActivity();
  } catch (err) {
    statusEl("wallet-status", "Connection failed: " + (err && err.message ? err.message : err));
  }
}

async function ensureNetwork() {
  if (!ME_TESTNET_CHAIN_ID) {
    statusEl("wallet-status", "Connected, but the ME testnet chain ID is not confirmed yet (see NETWORK.md).");
    return;
  }
  const net = await provider.getNetwork();
  if (Number(net.chainId) !== ME_TESTNET_CHAIN_ID) {
    statusEl("wallet-status", "Connected, but you are on the wrong network. Use the button to add/switch to ME testnet.");
  }
}

async function addNetwork() {
  if (!ME_TESTNET_CHAIN_ID || !ME_TESTNET_RPC) {
    alert("ME testnet values are not confirmed yet — see NETWORK.md.");
    return;
  }
  try {
    await window.ethereum.request({
      method: "wallet_addEthereumChain",
      params: [{
        chainId: "0x" + ME_TESTNET_CHAIN_ID.toString(16),
        chainName: "ME Network Testnet",
        nativeCurrency: { name: "MEC", symbol: "MEC", decimals: 18 },
        rpcUrls: [ME_TESTNET_RPC],
        blockExplorerUrls: ["https://www.explorer-testnet.me"],
      }],
    });
  } catch (err) {
    alert("Could not add the network: " + (err && err.message ? err.message : err));
  }
}

// ---- Circles ---------------------------------------------------------------
async function createCircle() {
  if (!contract) return;
  const name = $("circle-name").value.trim();
  const contribution = $("circle-contribution").value;
  const roundDuration = Number($("circle-round").value);
  const maxMembers = Number($("circle-max").value);
  if (!name || !contribution || maxMembers < 2) {
    statusEl("create-status", "Fill in a name, a contribution, and at least 2 members.");
    return;
  }
  try {
    statusEl("create-status", "Sending transaction…");
    const tx = await contract.createCircle(
      name,
      ethers.parseEther(contribution),
      roundDuration,
      maxMembers
    );
    statusEl("create-status", "Waiting for confirmation… " + tx.hash);
    await tx.wait();
    const newId = Number(await contract.nextCircleId()) - 1;
    statusEl("create-status", "Circle #" + newId + " created. Tx: " + tx.hash);
    $("lookup-id").value = newId;
    await loadCircle();
    await loadActivity();
  } catch (err) {
    statusEl("create-status", "Failed: " + (err && err.message ? err.message : err));
  }
}

async function loadCircle() {
  if (!contract) return;
  const id = Number($("lookup-id").value);
  const list = $("circle-list");
  list.textContent = "Loading circle " + id + "…";
  try {
    const c = await contract.getCircle(id);
    const members = await contract.getMembers(id);
    let recipient = "—";
    try { recipient = await contract.nextRecipient(id); } catch (e) { /* no members yet */ }
    let paid = null;
    if (account) {
      try { paid = await contract.hasPaidThisRound(id, account); } catch (e) { /* ignore */ }
    }
    const deadline = c.roundDeadline > 0
      ? new Date(Number(c.roundDeadline) * 1000).toLocaleString()
      : "not started";
    const memberLines = [];
    for (let i = 0; i < members.length; i++) {
      let paidMark = "";
      try {
        paidMark = (await contract.hasPaidThisRound(id, members[i]))
          ? " — paid this round" : " — not paid yet";
      } catch (e) { /* ignore */ }
      memberLines.push((i + 1) + ". " + members[i] + paidMark);
    }
    list.innerHTML = "";
    const box = document.createElement("div");
    box.innerHTML =
      "<h3>" + escapeHtml(c.name) + " (#" + id + ")</h3>" +
      "<p>Creator: " + escapeHtml(c.creator) + "</p>" +
      "<p>Contribution: " + ethers.formatEther(c.contribution) + " MEC / round</p>" +
      "<p>Round: " + c.currentRound + " of " + members.length + " members (max " + c.maxMembers + ")</p>" +
      "<p>Pot: " + ethers.formatEther(c.pot) + " MEC · Deadline: " + escapeHtml(deadline) + "</p>" +
      "<p>Next recipient: " + escapeHtml(recipient) + "</p>" +
      "<p>Members (join order = payout order):<br>" +
      (memberLines.length ? memberLines.map(escapeHtml).join("<br>") : "none yet") + "</p>" +
      (paid === null ? "" : "<p>You have " + (paid ? "paid" : "NOT paid") + " this round.</p>") +
      "<p>" + (c.active ? "Active" : "Finished") + "</p>";
    const joinBtn = document.createElement("button");
    joinBtn.textContent = "Join this circle";
    joinBtn.addEventListener("click", () => sendCircleTx("join", id, 0n));
    box.appendChild(joinBtn);
    const allowInput = document.createElement("input");
    allowInput.type = "text";
    allowInput.placeholder = "Verified member address to allowlist (creator only)";
    allowInput.id = "allowlist-address";
    box.appendChild(allowInput);
    const allowBtn = document.createElement("button");
    allowBtn.textContent = "Add verified member";
    allowBtn.addEventListener("click", () => {
      const addr = allowInput.value.trim();
      if (!ethers.isAddress(addr)) {
        statusEl("circle-tx-status", "Enter a valid 0x address to allowlist.");
        return;
      }
      sendCircleTx("allowlist", id, 0n, addr);
    });
    box.appendChild(allowBtn);
    const contributeBtn = document.createElement("button");
    contributeBtn.textContent = "Contribute " + ethers.formatEther(c.contribution) + " MEC";
    contributeBtn.addEventListener("click", () => sendCircleTx("contribute", id, c.contribution));
    const payoutBtn = document.createElement("button");
    payoutBtn.textContent = "Trigger payout";
    payoutBtn.addEventListener("click", () => sendCircleTx("payout", id, 0n));
    box.appendChild(contributeBtn);
    box.appendChild(payoutBtn);
    const txStatus = document.createElement("p");
    txStatus.id = "circle-tx-status";
    txStatus.className = "status";
    box.appendChild(txStatus);
    list.appendChild(box);
  } catch (err) {
    list.textContent = "Could not load circle " + id + ": " + (err && err.message ? err.message : err);
  }
}

// Sends contribute() / payoutRound() and shows pending → confirmed states.
async function sendCircleTx(kind, circleId, value, memberAddress) {
  const status = $("circle-tx-status");
  if (!contract) return;
  try {
    let tx;
    if (kind === "contribute") {
      statusEl("circle-tx-status", "Sending contribution…");
      tx = await contract.contribute(circleId, { value });
    } else if (kind === "join") {
      statusEl("circle-tx-status", "Sending join transaction…");
      tx = await contract.joinCircle(circleId);
    } else if (kind === "allowlist") {
      statusEl("circle-tx-status", "Allowlisting verified member…");
      tx = await contract.addVerifiedMember(circleId, memberAddress);
    } else {
      statusEl("circle-tx-status", "Sending payout trigger…");
      tx = await contract.payoutRound(circleId);
    }
    statusEl("circle-tx-status", "Waiting for confirmation… " + tx.hash);
    await tx.wait();
    statusEl("circle-tx-status", "Confirmed. Tx: " + tx.hash);
    await loadCircle();
    await loadActivity();
  } catch (err) {
    statusEl("circle-tx-status", "Failed: " + (err && err.message ? err.message : err));
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
}

async function loadActivity() {
  const ul = $("activity-list");
  if (!contract || !provider) return;
  try {
    const latest = await provider.getBlockNumber();
    const fromBlock = Math.max(0, latest - 20000);
    const contributed = await contract.queryFilter(contract.filters.Contributed(), fromBlock, latest);
    const payouts = await contract.queryFilter(contract.filters.Payout(), fromBlock, latest);
    const events = contributed.concat(payouts).sort((a, b) => a.blockNumber - b.blockNumber || a.index - b.index);
    ul.innerHTML = "";
    if (!events.length) {
      ul.textContent = "No contributions or payouts in the last 20,000 blocks.";
      return;
    }
    for (const ev of events.slice(-20)) {
      const li = document.createElement("li");
      const kind = ev.fragment.name === "Contributed" ? "Contributed" : "Payout";
      const who = ev.fragment.name === "Contributed" ? ev.args.member : ev.args.recipient;
      li.textContent = kind + " — circle #" + ev.args.circleId + ", round " + ev.args.round +
        ", " + ethers.formatEther(ev.args.amount) + " MEC, " + who +
        " (tx " + ev.transactionHash + ")";
      ul.appendChild(li);
    }
  } catch (err) {
    ul.textContent = "Could not load activity: " + (err && err.message ? err.message : err);
  }
}

// ---- Wire up ---------------------------------------------------------------
$("connect-btn").addEventListener("click", connectWallet);
$("add-network-btn").addEventListener("click", addNetwork);
$("create-btn").addEventListener("click", createCircle);
$("lookup-btn").addEventListener("click", loadCircle);

if (!CONTRACT_ADDRESS) {
  console.warn("Ajo Circle: contract address not set yet — deploy first.");
}
