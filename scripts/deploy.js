const { ethers, network, run } = require("hardhat");
const { exportAbi, loadDeployment, saveDeployment } = require("./utils");

function signerProblem() {
  const raw = (process.env.PRIVATE_KEY || "").trim();
  if (!raw) return "Crie um .env a partir do .env.example e coloque a PRIVATE_KEY de uma carteira só de teste.";
  if (!/^(0x)?[0-9a-fA-F]{64}$/.test(raw)) {
    return "PRIVATE_KEY precisa ter 64 caracteres hexadecimais, com ou sem o prefixo 0x.";
  }
  return "Não foi possível carregar a carteira de deploy.";
}

async function main() {
  const feeBps = BigInt(process.env.FEE_BPS ?? 250); // 250 = 2,5%
  const { chainId } = await ethers.provider.getNetwork();
  const [deployer] = await ethers.getSigners();
  if (!deployer) {
    console.error(`\n${signerProblem()}`);
    if (network.name === "sepolia") {
      console.error("Depois peça ETH de teste: https://www.alchemy.com/faucets/ethereum-sepolia");
    }
    process.exit(1);
  }

  if (network.name === "sepolia") {
    if (Number(chainId) !== 11155111) {
      throw new Error(`O RPC respondeu chainId ${chainId}, mas a Sepolia é 11155111. Confira SEPOLIA_RPC_URL.`);
    }
    const existing = loadDeployment("sepolia");
    if (existing?.address && process.env.CONFIRM_REDEPLOY !== "sim") {
      console.error(`\nJá existe um contrato na Sepolia: ${existing.address}`);
      console.error("A interface usa esse endereço. Outro deploy esconderia as campanhas já gravadas.");
      console.error("Elas continuariam na blockchain, só que fora desta tela.");
      console.error("\nPara implantar outro mesmo assim, no PowerShell:");
      console.error('  $env:CONFIRM_REDEPLOY="sim"; npm run deploy:sepolia');
      process.exit(1);
    }
    const balance = await ethers.provider.getBalance(deployer.address);
    console.log(`Saldo:    ${ethers.formatEther(balance)} ETH`);
    if (balance < ethers.parseEther("0.002")) {
      console.error("\nSaldo baixo demais para implantar na Sepolia.");
      console.error("Peça ETH de teste. Não use a carteira da rede principal:");
      console.error("  https://www.alchemy.com/faucets/ethereum-sepolia");
      console.error("  https://cloud.google.com/application/web3/faucet/ethereum/sepolia");
      process.exit(1);
    }
  }

  console.log(`Rede:     ${network.name} (chainId ${chainId})`);
  console.log(`Deployer: ${deployer.address}`);
  console.log(`Taxa:     ${Number(feeBps) / 100}%`);

  const Crowdfunding = await ethers.getContractFactory("Crowdfunding");
  const crowdfunding = await Crowdfunding.deploy(feeBps);
  const isLocal = network.name === "hardhat" || network.name === "localhost";
  // Redes locais geram 1 bloco por transação; em redes públicas esperamos 5 confirmações
  const receipt = await crowdfunding.deploymentTransaction().wait(isLocal ? 1 : 5);
  const address = await crowdfunding.getAddress();

  console.log(`\n✅ Crowdfunding implantado em: ${address}`);

  // Redes efêmeras (testes) não precisam persistir nada
  if (network.name === "hardhat") return;

  saveDeployment({
    network: network.name,
    chainId: Number(chainId),
    address,
    feeBps: Number(feeBps),
    deployer: deployer.address,
    blockNumber: receipt.blockNumber,
    deployedAt: new Date().toISOString(),
  });
  const abiPath = await exportAbi();
  console.log(`📄 Deploy salvo em deployments/${network.name}.json`);
  console.log(`📄 ABI e endereço exportados para o frontend (${abiPath})`);
  if (network.name === "sepolia") {
    console.log("\nAs campanhas criadas neste contrato ficam na Sepolia.");
    console.log("Abra a interface com npm run frontend:dev e deixe a rede em Sepolia.");
  }

  // Verificação automática no Etherscan (apenas redes públicas)
  if (network.name !== "localhost" && process.env.ETHERSCAN_API_KEY) {
    try {
      console.log("\nVerificando no Etherscan...");
      await run("verify:verify", { address, constructorArguments: [feeBps] });
    } catch (e) {
      console.log("Falha na verificação (você pode tentar novamente depois):", e.message);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
