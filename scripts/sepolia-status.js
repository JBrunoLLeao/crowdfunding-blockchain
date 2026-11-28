/**
 * Mostra se a Sepolia está acessível, se a carteira tem ETH de teste
 * e se já existe um contrato implantado. Não gasta gás.
 *
 * Uso: npm run sepolia:status
 */
const { ethers, network } = require("hardhat");
const { loadDeployment } = require("./utils");

async function main() {
  if (network.name !== "sepolia") {
    throw new Error("Use: npm run sepolia:status");
  }

  const { chainId } = await ethers.provider.getNetwork();
  const block = await ethers.provider.getBlockNumber();
  console.log(`Sepolia acessível. chainId ${chainId}, bloco ${block}.`);
  if (Number(chainId) !== 11155111) {
    throw new Error("Esse RPC não é a Sepolia. Ajuste SEPOLIA_RPC_URL no .env.");
  }

  const signers = await ethers.getSigners();
  if (!signers.length) {
    console.log("PRIVATE_KEY ausente ou inválida. Dá para ler a rede, mas ainda não dá para implantar.");
    console.log("Copie .env.example para .env e coloque a chave de uma carteira só de teste.");
  } else {
    const balance = await ethers.provider.getBalance(signers[0].address);
    console.log(`Carteira ${signers[0].address}`);
    console.log(`Saldo    ${ethers.formatEther(balance)} ETH`);
    if (balance < ethers.parseEther("0.002")) {
      console.log("Saldo baixo para o deploy. Peça ETH de teste:");
      console.log("  https://www.alchemy.com/faucets/ethereum-sepolia");
    }
  }

  const saved = loadDeployment("sepolia");
  if (!saved?.address) {
    console.log("\nNenhum contrato salvo. Quando a carteira tiver ETH: npm run deploy:sepolia");
    return;
  }

  const code = await ethers.provider.getCode(saved.address);
  console.log(`\nContrato salvo: ${saved.address}`);
  if (code === "0x") {
    console.log("Esse endereço não tem código na Sepolia. Rode o deploy de novo.");
    return;
  }

  const cf = await ethers.getContractAt("Crowdfunding", saved.address);
  const count = await cf.campaignCount();
  console.log(`Campanhas gravadas: ${count}`);
  console.log("A interface lê este endereço. Não implante outro se quiser continuar vendo estas campanhas.");
}

main().catch((error) => {
  console.error("\nNão consegui falar com a Sepolia.");
  console.error(error.message || error);
  console.error("Confira a internet e, se precisar, troque SEPOLIA_RPC_URL no .env.");
  process.exitCode = 1;
});
