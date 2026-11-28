import { useEffect, useMemo, useState } from "react";
import {
  backerLabel,
  CATEGORIES,
  categoryById,
  excerpt,
  formatEth,
  progressPercent,
  Status,
} from "../lib/format";
import CampaignCard from "./CampaignCard";
import Cover from "./Cover";
import HowItWorks from "./HowItWorks";
import ProgressBar from "./ProgressBar";

const FILTERS = [
  ["all", "Todas"],
  ["active", "Ativas"],
  ["success", "Meta atingida"],
  ["ended", "Encerradas"],
  ["mine", "Minhas"],
  ["backed", "Apoiei"],
];

function matchesFilter(c, filter, account, backedIds) {
  switch (filter) {
    case "active":
      return c.status === Status.ACTIVE;
    case "success":
      return c.status === Status.SUCCESSFUL || c.status === Status.COMPLETED;
    case "ended":
      return c.status === Status.FAILED || c.status === Status.CANCELLED;
    case "mine":
      return account && c.creator.toLowerCase() === account.toLowerCase();
    case "backed":
      return backedIds?.has(c.id);
    default:
      return true;
  }
}

function sortCampaigns(list, sort) {
  const copy = [...list];
  if (sort === "raised") {
    copy.sort((a, b) => (a.totalRaised === b.totalRaised ? b.id - a.id : a.totalRaised > b.totalRaised ? -1 : 1));
    return copy;
  }
  if (sort === "ending") {
    copy.sort((a, b) => {
      const aLive = a.status === Status.ACTIVE ? 0 : 1;
      const bLive = b.status === Status.ACTIVE ? 0 : 1;
      if (aLive !== bLive) return aLive - bLive;
      return a.deadline - b.deadline;
    });
    return copy;
  }
  copy.sort((a, b) => b.id - a.id);
  return copy;
}

function pickFeatured(campaigns) {
  const active = campaigns.filter((c) => c.status === Status.ACTIVE);
  if (!active.length) return null;
  return [...active].sort((a, b) => {
    if (a.totalRaised === b.totalRaised) return b.id - a.id;
    return a.totalRaised > b.totalRaised ? -1 : 1;
  })[0];
}

function scrollToCampaigns() {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById("campanhas")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}

export default function HomeView({
  campaigns,
  loading,
  now,
  account,
  getContribution,
  onOpen,
  onCreate,
  onConnect,
  persistent,
  chainName,
}) {
  const [filter, setFilter] = useState("all");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recent");
  const [backedIds, setBackedIds] = useState(null);
  const backedKey = campaigns.map((c) => `${c.id}:${c.totalRaised}`).join("|");

  useEffect(() => {
    if (filter !== "backed" || !account) return undefined;
    let cancel = false;
    Promise.all(
      campaigns.map(async (c) => {
        const value = await getContribution(c.id, account);
        return value > 0n ? c.id : null;
      })
    )
      .then((ids) => {
        if (!cancel) setBackedIds(new Set(ids.filter((id) => id != null)));
      })
      .catch(() => {
        if (!cancel) setBackedIds(new Set());
      });
    return () => {
      cancel = true;
    };
    // backedKey resume a lista quando um apoio muda, sem depender da identidade do array.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, account, backedKey, getContribution]);

  const stats = useMemo(() => {
    const raised = campaigns.reduce((sum, c) => sum + c.totalRaised, 0n);
    return {
      total: campaigns.length,
      active: campaigns.filter((c) => c.status === Status.ACTIVE).length,
      raised,
    };
  }, [campaigns]);

  const q = query.trim().toLowerCase();
  const visible = sortCampaigns(
    campaigns.filter((c) => {
      if (!matchesFilter(c, filter, account, backedIds)) return false;
      if (category !== "all" && c.category !== Number(category)) return false;
      if (!q) return true;
      const blob = `${c.title} ${c.description} ${c.location} ${c.beneficiary} ${categoryById(c.category).label}`.toLowerCase();
      return blob.includes(q);
    }),
    sort
  );

  const relaxed = filter === "all" && category === "all" && !q;
  const featured = relaxed ? pickFeatured(campaigns) : null;
  const grid = featured ? visible.filter((c) => c.id !== featured.id) : visible;

  return (
    <>
      <section className="hero-band">
        <p className="kicker">Fundo Aberto</p>
        <h1>
          Ideias boas merecem <em>um lugar para crescer</em>.
        </h1>
        <p className="hero-lead">
          Você abre a campanha, as pessoas apoiam com ETH e o contrato guarda o valor até o prazo. Se a meta não
          fecha, cada pessoa pede o próprio dinheiro de volta.
        </p>
        <div className="hero-actions">
          <button className="btn btn-primary" type="button" onClick={scrollToCampaigns}>
            Ver campanhas
          </button>
          <button className="btn btn-ghost" type="button" onClick={onCreate}>
            Começar uma campanha
          </button>
        </div>
        <ul className="trust">
          <li>Meta ou reembolso, sem intermediário</li>
          <li>História, fotos e recados no contrato</li>
          <li>
            {persistent
              ? `Na ${chainName}, a campanha continua depois que você fecha o navegador`
              : "Nesta rede local, reiniciar o nó apaga as campanhas"}
          </li>
        </ul>
        {campaigns.length > 0 && (
          <div className="stats-row">
            <div className="stat">
              <strong>{stats.total}</strong>
              <span className="muted small">campanhas</span>
            </div>
            <div className="stat">
              <strong>{stats.active}</strong>
              <span className="muted small">ativas</span>
            </div>
            <div className="stat">
              <strong>{formatEth(stats.raised)} ETH</strong>
              <span className="muted small">arrecadados</span>
            </div>
          </div>
        )}
      </section>

      {featured && (
        <article className="featured" onClick={() => onOpen(featured.id)} role="link" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onOpen(featured.id)}>
          <Cover id={featured.id} imageUrl={featured.imageUrl} className="featured-cover" alt="" />
          <div className="featured-copy">
            <p className="kicker">Em destaque · {categoryById(featured.category).label}</p>
            <h2>{featured.title}</h2>
            <p>{excerpt(featured.description, 220) || "Uma campanha esperando o primeiro apoio."}</p>
            <ProgressBar percent={progressPercent(featured.totalRaised, featured.goal)} />
            <p className="featured-meta">
              <strong>{formatEth(featured.totalRaised)} ETH</strong>
              <span className="muted"> de {formatEth(featured.goal)} ETH · {backerLabel(featured.backerCount)}</span>
            </p>
            <span className="btn btn-primary">Apoiar esta campanha</span>
          </div>
        </article>
      )}

      {relaxed && <HowItWorks />}

      <div className="section-head" id="campanhas">
        <h2>Campanhas</h2>
        <p className="muted">Escolha uma causa ou busque pelo nome, pelo lugar ou por quem recebe.</p>
      </div>

      <div className="cats" role="tablist" aria-label="Categorias">
        <button type="button" className={`cat${category === "all" ? " active" : ""}`} onClick={() => setCategory("all")}>
          Todas
        </button>
        {CATEGORIES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`cat${category === String(item.id) ? " active" : ""}`}
            onClick={() => setCategory(String(item.id))}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="toolbar">
        <div className="tabs">
          {FILTERS.map(([key, label]) => (
            <button key={key} type="button" className={`tab${filter === key ? " active" : ""}`} onClick={() => setFilter(key)}>
              {label}
            </button>
          ))}
        </div>
        <div className="toolbar-tools">
          <select className="input" aria-label="Ordenar" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="recent">Mais recentes</option>
            <option value="raised">Maior arrecadação</option>
            <option value="ending">Perto do fim</option>
          </select>
          <input
            className="input search"
            placeholder="Buscar campanha…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Buscar campanha"
          />
        </div>
      </div>

      {(filter === "backed" || filter === "mine") && !account ? (
        <div className="empty">
          <p>{filter === "mine" ? "Conecte a carteira para ver as campanhas que você criou." : "Conecte a carteira para ver as campanhas que você apoiou."}</p>
          <button className="btn btn-primary" type="button" onClick={onConnect}>
            Conectar carteira
          </button>
        </div>
      ) : loading && campaigns.length === 0 ? (
        <p className="muted center">Lendo as campanhas na {chainName}…</p>
      ) : filter === "backed" && account && !backedIds ? (
        <p className="muted center">Procurando seus apoios…</p>
      ) : grid.length === 0 && !featured ? (
        <div className="empty">
          <p>Nenhuma campanha por aqui.</p>
          <button className="btn btn-primary" type="button" onClick={onCreate}>
            Criar a primeira campanha
          </button>
        </div>
      ) : (
        <div className="grid">
          {grid.map((c) => (
            <CampaignCard key={c.id} campaign={c} now={now} onOpen={onOpen} />
          ))}
        </div>
      )}
    </>
  );
}
