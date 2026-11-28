import { useCallback, useEffect, useMemo, useState } from "react";
import AboutPage from "./components/AboutPage.jsx";
import AdminPanel from "./components/AdminPanel.jsx";
import CampaignPage from "./components/CampaignPage.jsx";
import CreateCampaignForm from "./components/CreateCampaignForm.jsx";
import Header from "./components/Header.jsx";
import HomeView from "./components/HomeView.jsx";
import SetupCard from "./components/SetupCard.jsx";
import Toasts from "./components/Toasts.jsx";
import { useCrowdfunding } from "./hooks/useCrowdfunding.js";
import { useWallet } from "./hooks/useWallet.js";
import { addressUrl, CHAINS, readPreferredChain, storePreferredChain } from "./lib/config.js";
import { friendlyError } from "./lib/errors.js";
import { sameAddress } from "./lib/format.js";
import { hrefFor, parseRoute } from "./lib/routes.js";

function useToasts() {
  const [toasts, setToasts] = useState([]);
  const dismiss = useCallback((id) => setToasts((items) => items.filter((item) => item.id !== id)), []);
  const notify = useCallback(
    (type, text) => {
      const id = Date.now() + Math.random();
      setToasts((items) => [...items.slice(-3), { id, type, text }]);
      setTimeout(() => dismiss(id), 6000);
    },
    [dismiss]
  );
  return { toasts, notify, dismiss };
}

export default function App() {
  const [preferredChainId, setPreferredChainId] = useState(readPreferredChain);
  const wallet = useWallet();
  const cf = useCrowdfunding({ chainId: wallet.chainId, signer: wallet.signer, preferredChainId });
  const { toasts, notify, dismiss } = useToasts();
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));
  const [, setTick] = useState(0);

  useEffect(() => {
    const onHash = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setTick((value) => value + 1), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route.name, route.id]);

  const now = cf.chainNow ? cf.chainNow + Math.floor((Date.now() - cf.fetchedAt) / 1000) : Math.floor(Date.now() / 1000);
  const chain = CHAINS[cf.activeChainId];
  const wrongNetwork = Boolean(wallet.account) && wallet.chainId !== cf.activeChainId;
  const canTransact = Boolean(wallet.account) && !wrongNetwork && Boolean(cf.address);
  const isOwner = Boolean(cf.meta) && sameAddress(cf.meta.owner, wallet.account);
  const selected = route.name === "campaign" ? (cf.campaigns.find((item) => item.id === route.id) ?? null) : null;

  useEffect(() => {
    const base = "Fundo Aberto";
    if (route.name === "about") document.title = `Sobre · ${base}`;
    else if (route.name === "create") document.title = `Criar campanha · ${base}`;
    else if (route.name === "campaign" && selected) document.title = `${selected.title} · ${base}`;
    else document.title = `${base} · crowdfunding na Ethereum`;
  }, [route.name, selected]);

  const connect = useCallback(async () => {
    try {
      await wallet.connect();
    } catch (e) {
      notify("error", friendlyError(e));
    }
  }, [wallet, notify]);

  const go = useCallback((next) => {
    const href = hrefFor(next);
    if ((window.location.hash || "#/") !== href) window.location.hash = href;
    setRoute(parseRoute(href));
  }, []);

  const chooseChain = useCallback(
    async (id) => {
      storePreferredChain(id);
      setPreferredChainId(id);
      if (wallet.account && wallet.chainId !== id) {
        try {
          await wallet.switchChain(id);
        } catch (e) {
          notify("error", friendlyError(e));
        }
      }
    },
    [wallet, notify]
  );

  const ctx = useMemo(
    () => ({
      account: wallet.account,
      canTransact,
      connect,
      send: cf.send,
      getContribution: cf.getContribution,
      notify,
      paused: cf.meta?.paused ?? false,
      chainId: cf.activeChainId,
      persistent: Boolean(chain?.persistent),
    }),
    [wallet.account, canTransact, connect, cf.send, cf.getContribution, notify, cf.meta, cf.activeChainId, chain]
  );

  const showSetup = route.name !== "about" && !cf.loading && !cf.address;
  const contractUrl = addressUrl(cf.activeChainId, cf.address);

  return (
    <>
      <Header
        route={route.name}
        go={go}
        isOwner={isOwner}
        wallet={wallet}
        wrongNetwork={wrongNetwork}
        activeChainId={cf.activeChainId}
        onConnect={connect}
        onChooseChain={chooseChain}
      />

      <main className="container">
        {!wallet.hasWallet && route.name !== "about" && (
          <p className="notice">
            Dá para olhar as campanhas sem carteira. Para criar ou apoiar, instale a{" "}
            <a href="https://metamask.io" target="_blank" rel="noreferrer">
              MetaMask
            </a>
            .
          </p>
        )}
        {wallet.account && wallet.chainId !== null && !CHAINS[wallet.chainId] && (
          <p className="notice notice-warn">
            A carteira está numa rede que este app não usa. Escolha Sepolia ou Local no topo.
          </p>
        )}
        {cf.error && (
          <p className="notice notice-error">
            {cf.error}{" "}
            <button className="link" type="button" onClick={() => cf.refresh()}>
              Tentar novamente
            </button>
          </p>
        )}
        {cf.meta?.paused && (
          <p className="notice notice-warn">O contrato está pausado: novas campanhas e apoios estão bloqueados.</p>
        )}

        {showSetup && <SetupCard chainId={cf.activeChainId} onChooseChain={chooseChain} />}

        {!showSetup && route.name === "list" && (
          <HomeView
            campaigns={cf.campaigns}
            loading={cf.loading}
            now={now}
            account={wallet.account}
            getContribution={cf.getContribution}
            onOpen={(id) => go({ name: "campaign", id })}
            onCreate={() => go({ name: "create" })}
            onConnect={connect}
            persistent={Boolean(chain?.persistent)}
            chainName={chain?.name ?? "rede"}
          />
        )}

        {!showSetup && route.name === "create" && (
          <CreateCampaignForm
            ctx={ctx}
            feeBps={cf.meta?.feeBps}
            onCreated={(id) => go(id ? { name: "campaign", id } : { name: "list" })}
          />
        )}

        {!showSetup && route.name === "campaign" &&
          (cf.loading && !selected ? (
            <p className="muted center">Abrindo a campanha…</p>
          ) : !selected ? (
            <div className="empty">
              <p>Essa campanha não está neste contrato.</p>
              <button className="btn btn-primary" type="button" onClick={() => go({ name: "list" })}>
                Ver campanhas
              </button>
            </div>
          ) : (
            <CampaignPage
              campaign={selected}
              now={now}
              ctx={ctx}
              onBack={() => go({ name: "list" })}
              getUpdates={cf.getUpdates}
              getSupporters={cf.getSupporters}
            />
          ))}

        {route.name === "about" && (
          <AboutPage persistent={Boolean(chain?.persistent)} onCreate={() => go({ name: "create" })} />
        )}

        {!showSetup && route.name === "admin" &&
          (isOwner && cf.meta ? (
            <AdminPanel key={cf.meta.feeBps} meta={cf.meta} ctx={ctx} />
          ) : (
            <div className="empty">
              <p>Só a carteira administradora do contrato entra aqui.</p>
            </div>
          ))}
      </main>

      <Toasts toasts={toasts} onDismiss={dismiss} />

      <footer className="footer">
        <div className="footer-inner">
          <div>
            <strong className="brand-name">Fundo Aberto</strong>
            <p>
              Projeto educacional, não auditado. Use a Sepolia ou a rede local. Não envie ETH da rede principal.
            </p>
          </div>
          <div className="footer-links">
            <button className="link" type="button" onClick={() => go({ name: "about" })}>
              Sobre
            </button>
            <span className="muted">{chain?.name}</span>
            {cf.address &&
              (contractUrl ? (
                <a href={contractUrl} target="_blank" rel="noreferrer">
                  Ver contrato
                </a>
              ) : (
                <code>{cf.address}</code>
              ))}
          </div>
        </div>
      </footer>
    </>
  );
}
