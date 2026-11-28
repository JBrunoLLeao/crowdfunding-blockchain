import { CHAINS } from "../lib/config";
import { shortAddress } from "../lib/format";

const TABS = [
  ["list", "Campanhas"],
  ["create", "Criar"],
  ["about", "Sobre"],
];

export default function Header({ route, go, isOwner, wallet, wrongNetwork, activeChainId, onConnect, onChooseChain }) {
  const tabs = isOwner ? [...TABS, ["admin", "Admin"]] : TABS;
  const chain = CHAINS[activeChainId];

  return (
    <header className="header">
      <div className="header-inner">
        <button className="brand" type="button" onClick={() => go({ name: "list" })}>
          <span className="mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="28" height="28">
              <rect width="32" height="32" rx="9" fill="#10281c" />
              <path d="M16 24.5c-5.2-3.8-8.2-7.4-8.2-11.4a8.2 8.2 0 0 1 16.4 0c0 4-3 7.6-8.2 11.4z" fill="#e7c98a" />
            </svg>
          </span>
          <span className="brand-name">Fundo Aberto</span>
        </button>
        <nav className="nav" aria-label="Seções">
          {tabs.map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`nav-btn${route === key ? " active" : ""}`}
              aria-current={route === key ? "page" : undefined}
              onClick={() => go({ name: key })}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="wallet">
          <label className="net">
            <span className="sr-only">Rede</span>
            <select
              className="net-select"
              value={activeChainId}
              aria-label="Rede das campanhas"
              onChange={(e) => onChooseChain(Number(e.target.value))}
            >
              {Object.values(CHAINS).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.short}
                  {item.persistent ? " · permanente" : " · some ao reiniciar"}
                </option>
              ))}
            </select>
          </label>
          {wrongNetwork && (
            <button className="btn btn-small btn-warn" type="button" onClick={() => onChooseChain(activeChainId)}>
              Usar carteira na {chain?.short}
            </button>
          )}
          {wallet.account ? (
            <span className="account-pill" title={wallet.account}>
              {shortAddress(wallet.account)}
            </span>
          ) : (
            <button className="btn btn-primary btn-small" type="button" onClick={onConnect}>
              Conectar carteira
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
