import deployments from "../contracts/deployments.json";
import abi from "../contracts/abi.json";

export { abi };

const env = import.meta.env;
const ETH = { name: "Ether", symbol: "ETH", decimals: 18 };
const CHAIN_KEY = "cf-chain";

/** Redes suportadas pelo app. Sepolia é o padrão: as campanhas ficam gravadas. */
export const CHAINS = {
  11155111: {
    id: 11155111,
    name: "Sepolia",
    short: "Sepolia",
    rpcUrl: env.VITE_SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com",
    currency: ETH,
    explorer: "https://sepolia.etherscan.io",
    persistent: true,
  },
  31337: {
    id: 31337,
    name: "Hardhat Local",
    short: "Local",
    rpcUrl: env.VITE_LOCAL_RPC_URL || "http://127.0.0.1:8545",
    currency: ETH,
    explorer: null,
    persistent: false,
  },
};

/** Rede usada na primeira visita, quando a carteira ainda não escolheu nada. */
export const DEFAULT_CHAIN_ID = Number(env.VITE_DEFAULT_CHAIN_ID || 11155111);

/** Assinatura da criação completa. Há também um atalho antigo, só com título e meta. */
export const CREATE_CAMPAIGN_FN =
  "createCampaign((string,string,string,string,string,string,string,string,uint8,uint256,uint256))";

/** Endereço do contrato na rede informada (variável de ambiente > deployments.json). */
export function getContractAddress(chainId) {
  if (env.VITE_CONTRACT_ADDRESS && chainId === DEFAULT_CHAIN_ID) return env.VITE_CONTRACT_ADDRESS;
  return deployments[String(chainId)]?.address ?? null;
}

export function deploymentBlock(chainId) {
  const block = deployments[String(chainId)]?.blockNumber;
  return block == null ? 0 : Number(block);
}

export function addressUrl(chainId, address) {
  const explorer = CHAINS[chainId]?.explorer;
  return explorer && address ? `${explorer}/address/${address}` : null;
}

export function readPreferredChain() {
  if (typeof localStorage === "undefined") return DEFAULT_CHAIN_ID;
  const id = Number(localStorage.getItem(CHAIN_KEY));
  return CHAINS[id] ? id : DEFAULT_CHAIN_ID;
}

export function storePreferredChain(id) {
  if (typeof localStorage === "undefined" || !CHAINS[id]) return;
  localStorage.setItem(CHAIN_KEY, String(id));
}
