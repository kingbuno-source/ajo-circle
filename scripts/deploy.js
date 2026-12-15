// Deploy AjoCircle.
// Usage:
//   npx hardhat run scripts/deploy.js --network localhost
//   npx hardhat run scripts/deploy.js --network meTestnet   (after NETWORK.md
//   open questions 1-2 are confirmed and .env is filled in)
//
// The deployer key must be in .env as DEPLOYER_PRIVATE_KEY. Never commit it.
// For testnet, fund the deployer address with test MEC from the faucet:
// https://www.mec.me/en-US/faucet

const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const network = hre.network.name;

  if (network === "meTestnet") {
    const rpc = hre.network.config.url;
    const chainId = hre.network.config.chainId;
    if (!rpc || rpc.includes("REPLACE") || !chainId) {
      throw new Error(
        "ME testnet EVM values are not confirmed yet (see NETWORK.md open " +
          "questions 1-2). Fill ME_TESTNET_RPC and ME_TESTNET_CHAIN_ID in .env first."
      );
    }
  }

  const [deployer] = await hre.ethers.getSigners();
  console.log("Network:", network);
  console.log("Deployer:", deployer.address);

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("Deployer balance:", hre.ethers.formatEther(balance));

  const AjoCircle = await hre.ethers.getContractFactory("AjoCircle");
  const ajo = await AjoCircle.deploy();
  await ajo.waitForDeployment();

  const address = await ajo.getAddress();
  const tx = ajo.deploymentTransaction();
  console.log("AjoCircle deployed to:", address);
  console.log("Deployment tx:", tx ? tx.hash : "(unknown)");

  // Record the deployment for the submission run records.
  const outDir = path.join(__dirname, "..", "deployments");
  fs.mkdirSync(outDir, { recursive: true });
  const record = {
    network,
    contract: "AjoCircle",
    address,
    deploymentTx: tx ? tx.hash : null,
    deployer: deployer.address,
    deployedAt: new Date().toISOString(),
    chainId: hre.network.config.chainId,
  };
  const outFile = path.join(outDir, `${network}.json`);
  fs.writeFileSync(outFile, JSON.stringify(record, null, 2));
  console.log("Deployment record written to:", outFile);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
