import { CHAINS } from "../lib/config";

const OTHER = { 11155111: 31337, 31337: 11155111 };

export default function SetupCard({ chainId, onChooseChain }) {
  const chain = CHAINS[chainId];
  const other = CHAINS[OTHER[chainId]];
  const sepolia = chain?.persistent;

  return (
    <section className="sheet setup">
      <p className="kicker">{chain?.name}</p>
      <h1>{sepolia ? "A Sepolia ainda não tem o contrato." : "A rede local ainda não tem o contrato."}</h1>
      <p className="lead">
        {sepolia
          ? "Na Sepolia as campanhas ficam gravadas na blockchain de testes. Elas continuam aqui depois que você fecha o navegador. Falta implantar o contrato uma vez, com uma carteira de teste."
          : "A rede local serve para experimentar. Quando o nó Hardhat reinicia, as campanhas somem. Para guardar de verdade, use a Sepolia."}
      </p>

      {sepolia ? (
        <ol className="setup-steps">
          <li>
            Copie <code>.env.example</code> para <code>.env</code> e coloque a <code>PRIVATE_KEY</code> de uma carteira
            que você só usa em teste.
          </li>
          <li>
            Peça ETH de teste (não use a rede principal):{" "}
            <a href="https://www.alchemy.com/faucets/ethereum-sepolia" target="_blank" rel="noreferrer">
              faucet da Alchemy
            </a>{" "}
            ou{" "}
            <a href="https://cloud.google.com/application/web3/faucet/ethereum/sepolia" target="_blank" rel="noreferrer">
              faucet do Google Cloud
            </a>
            .
          </li>
          <li>
            Na pasta do projeto, rode <code>npm run sepolia:status</code> e depois <code>npm run deploy:sepolia</code>.
          </li>
          <li>Recarregue esta página. A rede no topo deve continuar em Sepolia.</li>
        </ol>
      ) : (
        <ol className="setup-steps">
          <li>
            Terminal 1: <code>npm run node</code>
          </li>
          <li>
            Terminal 2: <code>npm run deploy:local</code> e <code>npm run seed</code>
          </li>
          <li>Recarregue esta página com a rede Local selecionada.</li>
        </ol>
      )}

      {other && (
        <button className="btn" type="button" onClick={() => onChooseChain(other.id)}>
          Ver a rede {other.short}
        </button>
      )}
    </section>
  );
}
