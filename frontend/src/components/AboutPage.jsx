import HowItWorks from "./HowItWorks";

export default function AboutPage({ onCreate, persistent }) {
  return (
    <article className="about">
      <p className="kicker">Sobre</p>
      <h1>Um caixa compartilhado, com a regra escrita antes.</h1>
      <p className="lead">
        Fundo Aberto é uma plataforma de financiamento coletivo na Ethereum. Não há uma empresa no meio recebendo o
        dinheiro: um contrato guarda os apoios e só os entrega se a meta fechar no prazo.
      </p>

      <HowItWorks />

      <section className="about-block">
        <h2>Quem participa</h2>
        <div className="about-grid">
          <article>
            <h3>Quem cria</h3>
            <p>Qualquer carteira abre uma campanha. A história, as fotos, o lugar e para quem é o apoio ficam públicos.</p>
          </article>
          <article>
            <h3>Quem apoia</h3>
            <p>Envia ETH enquanto o prazo está aberto. Se a meta não fecha, pede o reembolso direto para a própria carteira.</p>
          </article>
          <article>
            <h3>O contrato</h3>
            <p>É o caixa. Ele não escolhe vencedor e não segura saque nem reembolso, mesmo se a plataforma for pausada.</p>
          </article>
        </div>
      </section>

      <section className="about-block">
        <h2>O que deixa a campanha mais completa</h2>
        <ul className="plain-list">
          <li>Uma ficha com categoria, local e o nome de quem recebe o benefício.</li>
          <li>Uma capa e até três fotos, guardadas como links no contrato.</li>
          <li>Até doze atualizações do criador, também no contrato, para a campanha não ficar muda depois de publicada.</li>
          <li>A conta de pessoas que apoiaram, sem contar duas vezes quem contribui de novo.</li>
        </ul>
      </section>

      <section className="about-block">
        <h2>Onde as campanhas ficam</h2>
        <p>
          {persistent
            ? "Você está na Sepolia. O que for criado aqui permanece na rede de testes, mesmo com o navegador fechado."
            : "Você está na rede local. Ela é ótima para ensaiar, e esvazia quando o nó reinicia. A Sepolia é a rede que guarda."}
        </p>
        <p className="muted">
          Implantar o contrato de novo cria um endereço novo. A interface passa a mostrar esse endereço, e as campanhas
          antigas continuam no contrato anterior, só que fora desta tela. Por isso o deploy da Sepolia pede confirmação
          se já existir um contrato.
        </p>
      </section>

      <section className="about-block">
        <h2>O que isto não promete</h2>
        <p>
          O contrato garante o caminho do dinheiro, não a história. Ele não verifica identidade, não entrega o projeto
          no mundo real e não foi auditado. É um projeto educacional. Use só a Sepolia ou a rede local, nunca ETH da
          rede principal.
        </p>
        <button className="btn btn-primary" type="button" onClick={onCreate}>
          Começar uma campanha
        </button>
      </section>
    </article>
  );
}
