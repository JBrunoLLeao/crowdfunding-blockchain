const STEPS = [
  ["01", "Conte a história", "Categoria, para quem é, onde acontece, fotos e a meta em ETH."],
  ["02", "As pessoas apoiam", "O valor fica no contrato até o fim do prazo. Ninguém segura o dinheiro no meio."],
  ["03", "Meta ou devolução", "Deu certo: o criador saca. Não deu: cada apoiador pede o próprio reembolso."],
];

export default function HowItWorks() {
  return (
    <section className="steps" aria-label="Como funciona">
      {STEPS.map(([num, title, text]) => (
        <article key={num} className="step">
          <span className="step-num">{num}</span>
          <h3>{title}</h3>
          <p className="muted">{text}</p>
        </article>
      ))}
    </section>
  );
}
