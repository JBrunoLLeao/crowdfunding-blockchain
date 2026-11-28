import { backerLabel, categoryById, excerpt, formatEth, progressPercent, shortAddress, Status, timeLeft } from "../lib/format";
import Cover from "./Cover";
import ProgressBar from "./ProgressBar";
import StatusBadge from "./StatusBadge";

export default function CampaignCard({ campaign: c, now, onOpen }) {
  const pct = progressPercent(c.totalRaised, c.goal);
  const who = c.beneficiary || shortAddress(c.creator);
  return (
    <article
      className="card"
      role="button"
      tabIndex={0}
      onClick={() => onOpen(c.id)}
      onKeyDown={(e) => e.key === "Enter" && onOpen(c.id)}
    >
      <div className="cover-wrap">
        <Cover id={c.id} imageUrl={c.imageUrl} className="cover-card" />
        <span className="cover-cat">{categoryById(c.category).label}</span>
      </div>
      <div className="card-body">
        <div className="card-top">
          <StatusBadge status={c.status} />
          <span className="muted small">{c.location || "Sem local"}</span>
        </div>
        <h3 className="card-title">{c.title}</h3>
        <p className="card-excerpt muted">{excerpt(c.description, 110) || "Sem história ainda."}</p>
        <p className="muted small">para {who}</p>
        <ProgressBar percent={pct} />
        <div className="card-stats">
          <div>
            <strong>{formatEth(c.totalRaised)} ETH</strong>
            <div className="muted small">de {formatEth(c.goal)} ETH</div>
          </div>
          <div className="right">
            <strong>{pct.toFixed(0)}%</strong>
            <div className="muted small">{c.status === Status.ACTIVE ? timeLeft(c.deadline, now) : backerLabel(c.backerCount)}</div>
          </div>
        </div>
      </div>
    </article>
  );
}
