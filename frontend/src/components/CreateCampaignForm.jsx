import { useState } from "react";
import { parseEther } from "ethers";
import { CREATE_CAMPAIGN_FN } from "../lib/config";
import { friendlyError } from "../lib/errors";
import { byteLength, CATEGORIES, categoryById, LIMITS, safeImageUrl } from "../lib/format";
import { createdCampaignId } from "../lib/tx";
import Cover from "./Cover";

const INITIAL = {
  title: "",
  description: "",
  imageUrl: "",
  gallery: ["", "", ""],
  category: "0",
  location: "",
  beneficiary: "",
  goal: "",
  days: "30",
};

function Counter({ value, max }) {
  const used = byteLength(value);
  return <span className={`counter${used > max ? " counter-over" : ""}`}>{used}/{max}</span>;
}

export default function CreateCampaignForm({ ctx, feeBps, onCreated }) {
  const { account, canTransact, connect, send, notify, paused, persistent } = ctx;
  const [form, setForm] = useState(INITIAL);
  const [busy, setBusy] = useState(false);

  const set = (field) => (e) => setForm((current) => ({ ...current, [field]: e.target.value }));
  const setGallery = (index) => (e) =>
    setForm((current) => {
      const gallery = [...current.gallery];
      gallery[index] = e.target.value;
      return { ...current, gallery };
    });

  function imageProblem(url, label) {
    const clean = url.trim();
    if (!clean) return null;
    if (byteLength(clean) > LIMITS.image) return `${label} passa de ${LIMITS.image} bytes.`;
    if (!safeImageUrl(clean)) return `${label} precisa começar com https://, http:// ou ipfs://.`;
    return null;
  }

  function validate() {
    if (!form.title.trim()) return "Informe um título.";
    if (byteLength(form.title.trim()) > LIMITS.title) return "O título deve ter no máximo 100 bytes.";
    if (byteLength(form.description.trim()) > LIMITS.description) return "A história deve ter no máximo 2000 bytes.";
    if (byteLength(form.location.trim()) > LIMITS.location) return "O local deve ter no máximo 80 bytes.";
    if (byteLength(form.beneficiary.trim()) > LIMITS.beneficiary) return "O nome de quem recebe deve ter no máximo 80 bytes.";
    const category = Number(form.category);
    if (!Number.isInteger(category) || category < 0 || category > 7) return "Escolha uma categoria.";
    const coverError = imageProblem(form.imageUrl, "A capa");
    if (coverError) return coverError;
    for (let i = 0; i < form.gallery.length; i += 1) {
      const problem = imageProblem(form.gallery[i], `A foto ${i + 1}`);
      if (problem) return problem;
    }
    try {
      if (parseEther(form.goal || "0") <= 0n) return "A meta deve ser maior que zero.";
    } catch {
      return "Meta inválida.";
    }
    const days = Number(form.days);
    if (!Number.isInteger(days) || days < 1 || days > 90) return "A duração deve ser de 1 a 90 dias.";
    return null;
  }

  async function submit(e) {
    e.preventDefault();
    const problem = validate();
    if (problem) {
      notify("error", problem);
      return;
    }

    setBusy(true);
    notify("info", "Confirme a transação na sua carteira…");
    try {
      const gallery = form.gallery.map((url) => url.trim());
      const receipt = await send(CREATE_CAMPAIGN_FN, [
        {
          title: form.title.trim(),
          description: form.description.trim(),
          imageUrl: form.imageUrl.trim(),
          location: form.location.trim(),
          beneficiary: form.beneficiary.trim(),
          gallery1: gallery[0] || "",
          gallery2: gallery[1] || "",
          gallery3: gallery[2] || "",
          category: Number(form.category),
          goal: parseEther(form.goal),
          durationInSeconds: BigInt(form.days) * 86400n,
        },
      ]);
      notify("success", "Campanha gravada.");
      setForm(INITIAL);
      onCreated(createdCampaignId(receipt));
    } catch (err) {
      notify("error", friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  const previewImage = safeImageUrl(form.imageUrl.trim()) ? form.imageUrl.trim() : "";

  return (
    <div className="create-layout">
      <form className="sheet form" onSubmit={submit}>
        <p className="kicker">Nova campanha</p>
        <h1>Conte o que você quer tirar do papel.</h1>
        <p className="muted">
          {persistent
            ? "Ao confirmar, a campanha fica na Sepolia. Ela continua aqui mesmo depois que você fecha o navegador."
            : "Você está na rede local. Esta campanha some se o nó reiniciar. Para guardar, troque para a Sepolia no topo."}
          {feeBps != null && ` A taxa de ${feeBps / 100}% só entra no saque, e fica congelada nesta campanha.`}
        </p>

        <fieldset className="form-section">
          <legend>A história</legend>
          <label>
            Título
            <input className="input" value={form.title} onChange={set("title")} placeholder="Ex.: Horta comunitária do bairro" />
            <Counter value={form.title} max={LIMITS.title} />
          </label>
          <label>
            Categoria
            <select className="input" value={form.category} onChange={set("category")}>
              {CATEGORIES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label} — {item.blurb}
                </option>
              ))}
            </select>
          </label>
          <label>
            História
            <textarea
              className="input"
              rows={7}
              value={form.description}
              onChange={set("description")}
              placeholder="O que é, por que importa e o que o valor vai fazer."
            />
            <Counter value={form.description} max={LIMITS.description} />
          </label>
        </fieldset>

        <fieldset className="form-section">
          <legend>Para quem e onde</legend>
          <div className="row">
            <label className="grow">
              Quem recebe o benefício
              <input className="input" value={form.beneficiary} onChange={set("beneficiary")} placeholder="Ex.: Associação do Bairro" />
              <Counter value={form.beneficiary} max={LIMITS.beneficiary} />
            </label>
            <label className="grow">
              Local
              <input className="input" value={form.location} onChange={set("location")} placeholder="Ex.: Olinda, PE" />
              <Counter value={form.location} max={LIMITS.location} />
            </label>
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend>Fotos</legend>
          <p className="muted small">
            Cole links estáveis (https ou ipfs). O contrato guarda o endereço da imagem, não o arquivo. Uma capa e até
            três fotos extras.
          </p>
          <label>
            Capa
            <input className="input" value={form.imageUrl} onChange={set("imageUrl")} placeholder="https://…" />
          </label>
          {form.gallery.map((url, index) => (
            <label key={index}>
              Foto extra {index + 1}
              <input className="input" value={url} onChange={setGallery(index)} placeholder="https://… (opcional)" />
            </label>
          ))}
        </fieldset>

        <fieldset className="form-section">
          <legend>A meta</legend>
          <div className="row">
            <label className="grow">
              Meta (ETH)
              <input className="input" type="number" min="0" step="0.01" value={form.goal} onChange={set("goal")} placeholder="5" />
            </label>
            <label className="grow">
              Duração (dias)
              <input className="input" type="number" min="1" max="90" step="1" value={form.days} onChange={set("days")} />
            </label>
          </div>
          <p className="muted small">De 1 a 90 dias. Se a meta não fechar nesse prazo, cada apoiador pede o reembolso.</p>
        </fieldset>

        {!account ? (
          <button type="button" className="btn btn-primary btn-block" onClick={connect}>
            Conectar carteira
          </button>
        ) : (
          <button className="btn btn-primary btn-block" type="submit" disabled={busy || !canTransact || paused}>
            {busy ? "Aguardando a carteira…" : paused ? "Contrato pausado" : canTransact ? "Gravar campanha" : "Troque de rede"}
          </button>
        )}
      </form>

      <aside className="preview-card">
        <p className="kicker">Prévia</p>
        <Cover id={1} imageUrl={previewImage} className="cover-preview" />
        <p className="pill">{categoryById(form.category).label}</p>
        <h2>{form.title.trim() || "Sua campanha"}</h2>
        <p className="muted">{form.beneficiary.trim() ? `Para ${form.beneficiary.trim()}` : "Diga para quem é o apoio"}</p>
        <p className="muted small">{form.location.trim() || "Sem local"}</p>
        <p className="preview-goal">
          <strong>{form.goal || "0"} ETH</strong>
          <span className="muted"> em {form.days || "—"} dias</span>
        </p>
      </aside>
    </div>
  );
}
