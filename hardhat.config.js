require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

// ---------------------------------------------------------------------------
// ME Network testnet values — confirmed Nov 28-29, 2026 (see NETWORK.md).
// EVM chain ID 400 (0x190), RPC https://beta-hub-8545.explorer-testnet.me.
// Override via .env if they change; the deployer key stays in .env only.
// ---------------------------------------------------------------------------

const ME_TESTNET_RPC =
  process.env.ME_TESTNET_RPC || "https://beta-hub-8545.explorer-testnet.me";
const ME_TESTNET_CHAIN_ID = process.env.ME_TESTNET_CHAIN_ID
  ? Number(process.env.ME_TESTNET_CHAIN_ID)
  : 400;

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.17",
    // Optimizer on: shrinks the 12.1 KB bytecode, which cuts the
    // deployment gas (init code costs 200 gas/byte). Measured without
    // it: 2,651,097 gas (~0.0000000186 MEC at gas price 7; 1 MEC =
    // 10^18 smallest units, verified on-chain Nov 29, 2026).
    settings: { optimizer: { enabled: true, runs: 200 } },
  },
  networks: {
    hardhat: {},
    localhost: {
      url: "http://127.0.0.1:8545",
    },
    meTestnet: {
      url: ME_TESTNET_RPC,
      chainId: ME_TESTNET_CHAIN_ID,
      // Deployer key comes from the environment only. Never commit it.
      accounts: process.env.DEPLOYER_PRIVATE_KEY
        ? [process.env.DEPLOYER_PRIVATE_KEY]
        : [],
    },
  },
};
