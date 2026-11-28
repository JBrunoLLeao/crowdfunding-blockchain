require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

const { SEPOLIA_RPC_URL, PRIVATE_KEY, ETHERSCAN_API_KEY, REPORT_GAS } = process.env;

/** Aceita a chave com ou sem 0x. Placeholder do .env.example não vira conta. */
function sepoliaAccounts() {
  const raw = (PRIVATE_KEY || "").trim();
  if (!raw || /chave_privada|SUA_|your_key/i.test(raw)) return [];
  const key = raw.startsWith("0x") ? raw : `0x${raw}`;
  return /^0x[0-9a-fA-F]{64}$/.test(key) ? [key] : [];
}

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.24",
    settings: { optimizer: { enabled: true, runs: 200 } },
  },
  networks: {
    // Rede local persistente: `npm run node` (chainId 31337)
    localhost: { url: "http://127.0.0.1:8545", chainId: 31337 },
    // Sempre disponível. O deploy exige PRIVATE_KEY no .env; a leitura usa o RPC público.
    sepolia: {
      url: SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com",
      accounts: sepoliaAccounts(),
      chainId: 11155111,
      timeout: 120_000,
    },
  },
  etherscan: { apiKey: ETHERSCAN_API_KEY || "" },
  gasReporter: { enabled: REPORT_GAS === "true", currency: "USD" },
};
