/**
 * Popula a rede LOCAL com campanhas de demonstração.
 * Uso: npm run node (terminal 1) -> npm run deploy:local -> npm run seed
 */
const { ethers, network } = require("hardhat");
const { getDeployedAddress } = require("./utils");

const DAY = 24 * 60 * 60;
const FULL = "createCampaign((string,string,string,string,string,string,string,string,uint8,uint256,uint256))";
const eth = (v) => ethers.parseEther(String(v));
const photo = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1400&q=70`;

async function main() {
  if (network.name !== "localhost" && network.name !== "hardhat") {
    throw new Error("O seed só pode ser executado em redes locais.");
  }
  const cf = await ethers.getContractAt("Crowdfunding", getDeployedAddress());
  const [, creatorA, creatorB, b1, b2, b3, b4] = await ethers.getSigners();

  const demos = [
    {
      by: creatorA,
      title: "Horta comunitária no bairro",
      description:
        "Um terreno baldio no fim da rua virou promessa de horta. O valor compra irrigação, mudas e um tanque de água da chuva.\n\nQuem mora no quarteirão colhe. O que sobra vai para a cozinha da escola ao lado.",
      imageUrl: photo("photo-1416879595882-3373a0480b5b"),
      gallery: [photo("photo-1464226184884-fa280b87c399"), photo("photo-1591857177580-dc82b9ac4e1e")],
      category: 4,
      location: "Recife, PE",
      beneficiary: "Associação do Bairro",
      goal: 5,
      days: 30,
      pledges: [[b1, 1.5], [b2, 0.8]],
      update: "O terreno já foi limpo. O próximo passo é a irrigação.",
    },
    {
      by: creatorB,
      title: "Jogo indie de plataforma",
      description:
        "Um jogo curto, desenhado à mão, sobre uma menina que atravessa uma cidade alagada. Falta a trilha e o último mundo.\n\nQuem apoia entra nos créditos e recebe o jogo quando ele sair.",
      imageUrl: photo("photo-1550745165-9bc0b252726f"),
      gallery: [],
      category: 3,
      location: "Remoto",
      beneficiary: "Estúdio Lume",
      goal: 10,
      days: 45,
      pledges: [[b1, 4], [b3, 3.5], [b4, 2]],
    },
    {
      by: creatorA,
      title: "Documentário sobre manguezais",
      description:
        "Três semanas de gravação no litoral norte. O filme acompanha quem pesca, quem pesquisa e quem tenta segurar o mangue de pé.",
      imageUrl: photo("photo-1507525428034-b723cf961d3e"),
      gallery: [],
      category: 3,
      location: "Litoral norte",
      beneficiary: "Coletivo Maré",
      goal: 20,
      days: 60,
      pledges: [[b2, 1]],
    },
    {
      by: creatorB,
      title: "Biblioteca de bicicleta",
      description:
        "Uma bicicleta-biblioteca para levar livro até a porta de quem não chega na biblioteca da cidade. O valor compra a bike, as caixas e o primeiro lote de livros.",
      imageUrl: photo("photo-1481627834876-b7833e8f5570"),
      gallery: [photo("photo-1524995997946-a1c2e315a42f")],
      category: 1,
      location: "Olinda, PE",
      beneficiary: "Biblioteca de Rua",
      goal: 2,
      days: 7,
      pledges: [[b3, 2.2], [b4, 0.3]],
    },
    {
      by: creatorA,
      title: "Casinha para cães resgatados",
      description:
        "Oito cães esperam um abrigo coberto antes da chuva. O valor paga madeira, telha e o veterinário da primeira semana.\n\nSeja o primeiro apoio desta campanha.",
      imageUrl: photo("photo-1450778869180-41d0601e046e"),
      gallery: [],
      category: 6,
      location: "Belém, PA",
      beneficiary: "Abrigo da Esquina",
      goal: 3,
      days: 15,
      pledges: [],
    },
  ];

  for (const d of demos) {
    const create = cf.connect(d.by).getFunction(FULL);
    const tx = await create({
      title: d.title,
      description: d.description,
      imageUrl: d.imageUrl,
      location: d.location,
      beneficiary: d.beneficiary,
      gallery1: d.gallery[0] ?? "",
      gallery2: d.gallery[1] ?? "",
      gallery3: d.gallery[2] ?? "",
      category: d.category,
      goal: eth(d.goal),
      durationInSeconds: d.days * DAY,
    });
    await tx.wait();
    const id = await cf.campaignCount();
    for (const [backer, value] of d.pledges) {
      await (await cf.connect(backer).contribute(id, { value: eth(value) })).wait();
    }
    if (d.update) {
      await (await cf.connect(d.by).postUpdate(id, d.update)).wait();
    }
    console.log(`#${id} "${d.title}" criada com ${d.pledges.length} apoio(s)`);
  }

  console.log("\n✅ Seed concluído. Dica: `npm run time-travel` avança 31 dias para testar saques e reembolsos.");
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
