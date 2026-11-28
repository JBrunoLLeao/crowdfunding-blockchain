import { useCallback, useEffect, useState } from "react";
import { parseEther } from "ethers";
import { addressUrl } from "../lib/config";
import { friendlyError } from "../lib/errors";
import {
  backerLabel,
  byteLength,
  campaignImages,
  categoryById,
  coverGradient,
  formatDate,
  formatEth,
  LIMITS,
  progressPercent,
  safeImageUrl,
  sameAddress,
  shortAddress,
  Status,
  timeLeft,
} from "../lib/format";
import ProgressBar from "./ProgressBar";
import StatusBadge from "./StatusBadge";

const PRESETS = ["0.01", "0.05", "0.1", "0.5"];

function Gallery({ campaign }) {
  const images = campaignImages(campaign);
  const [active, setActive] = useState(0);
  const [broken, setBroken] = useState({});
  const visible = images.filter((url) => !broken[url]);
  const current = visible[Math.min(active, Math.max(visible.length - 1, 0))] ?? null;
  const src = current ? safeImageUrl(current) : null;

  useEffect(() => {
    setActive(0);
    setBroken({});
  }, [campaign.id]);

  return (
    <div className="gallery">
      <div className="gallery-main" style={{ background: coverGradient(campaign.id) }}>
        {src && (
          <img
            src={src}
            alt={campaign.title}
            onError={() => setBroken((prev) => ({ ...prev, [current]: true }))}
            referrerPolicy="no-referrer"
          />
        )}
      </div>
      {visible.length > 1 && (
        <div className="thumbs" role="list">
          {visible.map((url, index) => {
            const thumb = safeImageUrl(url);
            return (
              <button
                key={url}
                type="button"
                role="listitem"
                className={`thumb${index === active ? " active" : ""}`}
                aria-label={`Foto ${index + 1}`}
                onClick={() => setActive(index)}
              >
                {thumb ? (
                  <img
                    src={thumb}
                    alt=""
                    referrerPolicy="no-referrer"
                    onError={() => setBroken((prev) => ({ ...prev, [url]: true }))}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function CampaignPage({ campaign: c, now, ctx, onBack, getUpdates, getSupporters }) {
  const { account, canTransact, connect, send, getContribution, notify, paused, chainId, persistent } = ctx;
  const [mine, setMine] = useState(0n);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [updates, setUpdates] = useState([]);
  const [supporters, setSupporters] = useState(null);
  const [note, setNote] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);

  const isCreator = sameAddress(c.creator, account);
  const pct = progressPercent(c.totalRaised, c.goal);
  const fee = (c.totalRaised * BigInt(c.feeBps)) / 10_000n;
  const creatorUrl = addressUrl(chainId, c.creator);
  const who = c.beneficiary || shortAddress(c.creator);

  const loadSide = useCallback(async () => {
    const [mineValue, notes, people] = await Promise.all([
      account ? getContribution(c.id, account) : 0n,
      getUpdates(c.id).catch(() => []),
      getSupporters(c.id).catch(() => null),
    ]);
    setMine(mineValue);
    setUpdates(notes);
    setSupporters(people);
  }, [account, c.id, getContribution, getUpdates, getSupporters]);

  useEffect(() => {
    loadSide().catch(console.error);
  }, [loadSide, c.totalRaised, c.status, c.updateCount]);

  async function run(label, method, args, overrides) {
    setBusy(true);
    notify("info", "Confirme a transação na sua carteira…");
    try {
      await send(method, args, overrides);
      notify("success", label);
      setAmount("");
      setNote("");
      setConfirmCancel(false);
      await loadSide();
    } catch (e) {
      notify("error", friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  function contribute() {
    let value;
    try {
      value = parseEther(amount || "0");
    } catch {
      notify("error", "Valor inválido.");
      return;
    }
    if (value <= 0n) {
      notify("error", "Informe um valor maior que zero.");
      return;
    }
    run("Contribuição enviada. Obrigado por apoiar.", "contribute", [c.id], { value });
  }

  async function share() {
    const url = window.location.href;
    const data = { title: c.title, text: c.title, url };
    try {
      if (navigator.share) {
        await navigator.share(data);
        return;
      }
    } catch (e) {
      if (e?.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url);
      notify("success", "Link da campanha copiado.");
    } catch {
      notify("error", "Não foi possível copiar o link.");
    }
  }

  function publish() {
    const message = note.trim();
    if (!message) {
      notify("error", "Escreva uma atualização.");
      return;
    }
    if (byteLength(message) > LIMITS.update) {
      notify("error", "A atualização passa de 280 bytes.");
      return;
    }
    run("Atualização gravada no contrato.", "postUpdate", [c.id, message]);
  }

  const canContribute = c.status === Status.ACTIVE && !paused;
  const canWithdraw = isCreator && c.status === Status.SUCCESSFUL;
  const canRefund = (c.status === Status.FAILED || c.status === Status.CANCELLED) && mine > 0n;
  const canCancel = isCreator && c.status === Status.ACTIVE;
  const canPost = isCreator && c.status !== Status.CANCELLED && updates.length < LIMITS.updates;

  return (
    <article className="campaign">
      <button className="crumb" type="button" onClick={onBack}>
        ← Todas as campanhas
      </button>
      <div className="campaign-top">
        <div className="meta-row">
          <StatusBadge status={c.status} />
          <span className="pill">{categoryById(c.category).label}</span>
          {c.location && <span className="pill">{c.location}</span>}
        </div>
        <h1>{c.title}</h1>
        <p className="byline">
          Para {who}
          {isCreator && <em> · você criou esta campanha</em>}
          {" · "}
          {creatorUrl ? (
            <a href={creatorUrl} target="_blank" rel="noreferrer">
              {shortAddress(c.creator)}
            </a>
          ) : (
            <span title={c.creator}>{shortAddress(c.creator)}</span>
          )}
        </p>
        <Gallery campaign={c} />
      </div>

      <div className="campaign-layout">
        <div className="campaign-main">
          <section>
            <h2>A história</h2>
            <p className="story">{c.description || "O criador ainda não escreveu a história."}</p>
          </section>

          <section>
            <h2>Atualizações</h2>
            <p className="muted small">
              Recados do criador ficam no contrato, junto com a campanha.
              {persistent ? " Na Sepolia, isso não some." : " Nesta rede local, somem se o nó reiniciar."}
            </p>
            {updates.length === 0 && <p className="quiet">Nenhuma atualização ainda.</p>}
            <ol className="update-list">
              {[...updates].reverse().map((item) => (
                <li key={`${item.timestamp}-${item.message}`} className="update-item">
                  <time dateTime={new Date(item.timestamp * 1000).toISOString()}>{formatDate(item.timestamp)}</time>
                  <p>{item.message}</p>
                </li>
              ))}
            </ol>
            {canPost && canTransact && (
              <div className="update-form">
                <label>
                  Nova atualização
                  <textarea
                    className="input"
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="O que aconteceu desde o último recado?"
                    disabled={busy}
                  />
                </label>
                <div className="row spread">
                  <span className={`counter${byteLength(note) > LIMITS.update ? " counter-over" : ""}`}>
                    {byteLength(note.trim())}/{LIMITS.update}
                  </span>
                  <button className="btn" type="button" onClick={publish} disabled={busy}>
                    Publicar
                  </button>
                </div>
              </div>
            )}
          </section>

          <section>
            <h2>Quem apoiou</h2>
            {supporters === null ? (
              <p className="quiet">A lista de apoios não carregou. O total da campanha continua valendo.</p>
            ) : supporters.length === 0 ? (
              <p className="quiet">{backerLabel(c.backerCount)}.</p>
            ) : (
              <ul className="supporters">
                {supporters.slice(0, 8).map((person) => (
                  <li key={person.address}>
                    <span>{shortAddress(person.address)}</span>
                    <strong>{formatEth(person.amount)} ETH</strong>
                  </li>
                ))}
              </ul>
            )}
            {supporters && supporters.length > 8 && (
              <p className="muted small">E mais {supporters.length - 8} pessoas.</p>
            )}
          </section>
        </div>

        <aside className="donate">
          <p className="donate-raised">
            <strong>{formatEth(c.totalRaised)} ETH</strong>
            <span>de {formatEth(c.goal)} ETH</span>
          </p>
          <ProgressBar percent={pct} />
          <p className="donate-sub">
            {pct.toFixed(0)}% · {backerLabel(c.backerCount)}
          </p>
          <p className="donate-sub">
            {c.status === Status.ACTIVE ? `Termina em ${timeLeft(c.deadline, now)}` : `Prazo: ${formatDate(c.deadline)}`}
          </p>

          {!account ? (
            <button className="btn btn-primary btn-block" type="button" onClick={connect}>
              Conectar carteira para apoiar
            </button>
          ) : !canTransact ? (
            <p className="notice notice-warn">Troque a carteira para esta rede, no topo da página, para participar.</p>
          ) : (
            <div className="actions">
              {c.status === Status.ACTIVE && paused && (
                <p className="notice notice-warn">O contrato está pausado: novos apoios estão bloqueados.</p>
              )}
              {canContribute && (
                <>
                  <div className="presets">
                    {PRESETS.map((value) => (
                      <button
                        key={value}
                        type="button"
                        className={`preset${amount === value ? " active" : ""}`}
                        onClick={() => setAmount(value)}
                        disabled={busy}
                      >
                        {value} ETH
                      </button>
                    ))}
                  </div>
                  <div className="row">
                    <input
                      className="input"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Outro valor"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      disabled={busy}
                      aria-label="Valor em ETH"
                    />
                    <button className="btn btn-primary" type="button" onClick={contribute} disabled={busy}>
                      Apoiar
                    </button>
                  </div>
                </>
              )}
              {canWithdraw && (
                <button
                  className="btn btn-success btn-block"
                  type="button"
                  disabled={busy}
                  onClick={() => run("Fundos recebidos.", "withdraw", [c.id])}
                >
                  Receber {formatEth(c.totalRaised - fee)} ETH
                </button>
              )}
              {canRefund && (
                <button
                  className="btn btn-warn btn-block"
                  type="button"
                  disabled={busy}
                  onClick={() => run("Reembolso recebido.", "refund", [c.id])}
                >
                  Receber reembolso de {formatEth(mine)} ETH
                </button>
              )}
              {canCancel && !confirmCancel && (
                <button className="btn btn-danger btn-block" type="button" disabled={busy} onClick={() => setConfirmCancel(true)}>
                  Cancelar campanha
                </button>
              )}
              {canCancel && confirmCancel && (
                <div className="confirm-box">
                  <p>Cancelar libera o reembolso para todo mundo. Esta ação fica gravada.</p>
                  <div className="row">
                    <button className="btn" type="button" disabled={busy} onClick={() => setConfirmCancel(false)}>
                      Voltar
                    </button>
                    <button
                      className="btn btn-danger"
                      type="button"
                      disabled={busy}
                      onClick={() => run("Campanha cancelada.", "cancelCampaign", [c.id])}
                    >
                      Confirmar
                    </button>
                  </div>
                </div>
              )}
              {c.status === Status.SUCCESSFUL && !isCreator && (
                <p className="notice">A meta fechou. O criador já pode receber os fundos.</p>
              )}
              {c.status === Status.COMPLETED && <p className="notice">Campanha concluída. O criador já recebeu.</p>}
            </div>
          )}

          {account && (
            <p className="donate-sub">
              Seu apoio nesta campanha: <strong>{formatEth(mine)} ETH</strong>
            </p>
          )}

          <div className="rule">
            <strong>Tudo ou nada.</strong>
            <p>
              O ETH fica no contrato até o prazo. Se a meta fechar, o criador saca e a plataforma retém {c.feeBps / 100}
              %. Se não fechar, o reembolso é integral.
            </p>
          </div>
          <button className="btn btn-block" type="button" onClick={share}>
            Compartilhar campanha
          </button>
        </aside>
      </div>
    </article>
  );
}
