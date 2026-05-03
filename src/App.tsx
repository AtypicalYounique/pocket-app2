import { useMemo, useRef, useState } from "react";
import "./styles.css";
import { BRAND } from "./brand";

const TITLE_PRE = "Pocket ";
const TITLE_HL = "compute unit";
const TITLE_POST = " & endpoint cost estimator";
const SUB =
  "Model your monthly compute unit consumption against Pocket's $1 per 1 billion CU wholesale rate, factor in F-Chains sponsorship for public-good projects, and compare savings versus centralized RPC alternatives.";

// Compute unit weights (Pocket protocol CU weights, simplified two-tier)
const CU_LIGHT = 1; // eth_blockNumber, eth_getBalance, eth_call
const CU_BASELINE = 5; // average mix
const CU_HEAVY = 50; // eth_getLogs, debug_traceTransaction
const PRICE_PER_BILLION_CU_USD = 1; // $1 per 1B CU wholesale

function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return "0";
  return Math.round(n).toLocaleString();
}
function fmtUSD(n: number): string {
  if (!Number.isFinite(n)) return "$0.00";
  if (n >= 1000) return "$" + Math.round(n).toLocaleString();
  if (n >= 1) return "$" + n.toFixed(2);
  return "$" + n.toFixed(4);
}

function App() {
  const [dailyReq, setDailyReq] = useState<number>(5_000_000); // 5M default, slider 10K..500M
  const [heavyPct, setHeavyPct] = useState<number>(10); // 0..50
  const [endpoints, setEndpoints] = useState<number>(3); // 1..20
  const [fChainsPct, setFChainsPct] = useState<number>(0); // 0..100
  const [currentSpend, setCurrentSpend] = useState<number>(500); // dollars
  const [showHow, setShowHow] = useState<boolean>(false);
  const [toast, setToast] = useState(false);
  const [showResult, setShowResult] = useState(true);
  const ref = useRef<HTMLDivElement | null>(null);

  // Effective CU per request (simplified model)
  const effectiveCUperReq = useMemo(() => {
    const heavy = heavyPct / 100;
    return (1 - heavy) * CU_BASELINE + heavy * CU_HEAVY;
  }, [heavyPct]);

  const monthlyRelays = useMemo(() => dailyReq * 30, [dailyReq]);
  const monthlyCU = useMemo(() => monthlyRelays * effectiveCUperReq, [monthlyRelays, effectiveCUperReq]);
  const billableCU = useMemo(() => monthlyCU * (1 - fChainsPct / 100), [monthlyCU, fChainsPct]);
  const estimatedCost = useMemo(
    () => (billableCU / 1_000_000_000) * PRICE_PER_BILLION_CU_USD,
    [billableCU]
  );
  const savings = useMemo(() => Math.max(0, currentSpend - estimatedCost), [currentSpend, estimatedCost]);
  const savingsPct = useMemo(() => {
    if (currentSpend <= 0) return 0;
    return Math.max(0, Math.min(100, Math.round((savings / currentSpend) * 100)));
  }, [savings, currentSpend]);

  const brief = useMemo(() => {
    const lines: string[] = [];
    lines.push("Pocket Compute Unit & Endpoint Cost Estimate");
    lines.push("");
    lines.push("Inputs:");
    lines.push(`  • Daily request volume: ${fmtNum(dailyReq)} req/day`);
    lines.push(`  • Heavy method share: ${heavyPct}% (eth_getLogs, debug_traceTransaction)`);
    lines.push(`  • Dedicated endpoints needed: ${endpoints}`);
    lines.push(`  • Traffic on F-Chains (sponsored, free): ${fChainsPct}%`);
    lines.push(`  • Current centralized RPC monthly spend: ${fmtUSD(currentSpend)}`);
    lines.push("");
    lines.push("Modeled values:");
    lines.push(`  • Effective CU per request: ${effectiveCUperReq.toFixed(2)} CU`);
    lines.push(`  • Monthly relay volume: ${fmtNum(monthlyRelays)} relays`);
    lines.push(`  • Monthly compute units: ${fmtNum(monthlyCU)} CU`);
    lines.push(`  • Billable CU (after F-Chains discount): ${fmtNum(billableCU)} CU`);
    lines.push(`  • Estimated monthly cost on Pocket: ${fmtUSD(estimatedCost)}`);
    lines.push(`  • Estimated savings vs current centralized spend: ${fmtUSD(savings)} (${savingsPct}%)`);
    lines.push("");
    lines.push("Notes: $1 per 1 billion CU is the protocol wholesale rate. Networking surcharges, gateway operator fees, and POKT token dynamics may apply on top. Talk to the Pocket Network Foundation or a gateway operator for production planning.");
    return lines.join("\n");
  }, [dailyReq, heavyPct, endpoints, fChainsPct, currentSpend, effectiveCUperReq, monthlyRelays, monthlyCU, billableCU, estimatedCost, savings, savingsPct]);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(brief);
      setToast(true);
      setTimeout(() => setToast(false), 1600);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = brief;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setToast(true);
      setTimeout(() => setToast(false), 1600);
    }
  };

  const onRecalc = () => {
    setShowResult(true);
    setTimeout(() => ref.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  return (
    <div className="wrap">
      <header className="brand-bar">
        <a
          href={BRAND.homepage}
          target="_blank"
          rel="noopener noreferrer"
          className="brand-logo"
          aria-label={BRAND.company}
        >
          <img src={BRAND.logoUrl} alt={BRAND.company} />
        </a>
        <span className="brand-chip">INDEPENDENT · estimator v1</span>
      </header>
      <div className="eyebrow">For teams modeling Pocket Network costs · estimator v1</div>
      <h1>
        {TITLE_PRE}
        <span className="hl">{TITLE_HL}</span>
        {TITLE_POST}
      </h1>
      <p className="lede">{SUB}</p>

      <div className="card">
        <div className="row">
          <div>
            <label>
              Daily request volume: <span className="num">{fmtNum(dailyReq)} req/day</span>
            </label>
            <input
              type="range"
              min={10_000}
              max={500_000_000}
              step={10_000}
              value={dailyReq}
              onChange={(e) => setDailyReq(+e.target.value)}
            />
          </div>
          <div>
            <label>
              Heavy method share: <span className="num">{heavyPct}%</span>
            </label>
            <input
              type="range"
              min={0}
              max={50}
              value={heavyPct}
              onChange={(e) => setHeavyPct(+e.target.value)}
            />
            <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 4 }}>
              Share of requests using eth_getLogs, debug_traceTransaction, or other archive/trace methods.
            </div>
          </div>
        </div>

        <div className="row" style={{ marginTop: 12 }}>
          <div>
            <label>
              Dedicated endpoints needed: <span className="num">{endpoints}</span>
            </label>
            <input
              type="range"
              min={1}
              max={20}
              value={endpoints}
              onChange={(e) => setEndpoints(+e.target.value)}
            />
            <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 4 }}>
              Stable per-environment URLs (e.g. dev, staging, prod across multiple chains).
            </div>
          </div>
          <div>
            <label>
              F-Chains traffic share: <span className="num">{fChainsPct}%</span>
            </label>
            <input
              type="range"
              min={0}
              max={100}
              value={fChainsPct}
              onChange={(e) => setFChainsPct(+e.target.value)}
            />
            <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 4 }}>
              Foundation-sponsored chains are free for builders. If part of your traffic targets an F-Chain, that share is not billed.
            </div>
          </div>
        </div>

        <div className="row" style={{ marginTop: 12 }}>
          <div>
            <label>
              Current centralized RPC monthly spend (USD):{" "}
              <span className="num">{fmtUSD(currentSpend)}</span>
            </label>
            <input
              type="number"
              min={0}
              step={50}
              value={currentSpend}
              onChange={(e) => setCurrentSpend(Math.max(0, +e.target.value || 0))}
              style={{
                background: "transparent",
                border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: 8,
                padding: "8px 12px",
                color: "var(--text, #fff)",
                fontFamily: "inherit",
                fontSize: 14,
                width: "100%",
                boxSizing: "border-box",
              }}
            />
          </div>
          <div>
            <label>Effective CU per request (modeled)</label>
            <div className="num" style={{ fontSize: 22, marginTop: 4 }}>
              {effectiveCUperReq.toFixed(2)} CU
            </div>
            <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 4 }}>
              {"(1 - heavy%) × " + CU_BASELINE + " CU baseline + heavy% × " + CU_HEAVY + " CU heavy"}
            </div>
          </div>
        </div>

        <div style={{ marginTop: 16, display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn" onClick={onRecalc}>
            Recalculate
          </button>
        </div>
      </div>

      {showResult && (
        <div ref={ref}>
          <div className="row3">
            <div className="card tight">
              <div className="eyebrow">Monthly relay volume</div>
              <div style={{ fontSize: 28, fontWeight: 700, marginTop: 6 }}>{fmtNum(monthlyRelays)}</div>
              <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 6 }}>
                dailyReq × 30 days. One relay = one RPC request served by a Pocket supplier node.
              </div>
            </div>
            <div className="card tight">
              <div className="eyebrow">Monthly compute units</div>
              <div style={{ fontSize: 28, fontWeight: 700, marginTop: 6 }}>{fmtNum(monthlyCU)}</div>
              <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 6 }}>
                relays × effective CU/req. CU is the protocol's per-method weight unit.
              </div>
            </div>
            <div className="card tight">
              <div className="eyebrow">Billable CU (after F-Chains)</div>
              <div style={{ fontSize: 28, fontWeight: 700, marginTop: 6 }}>{fmtNum(billableCU)}</div>
              <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 6 }}>
                F-Chains traffic is free. {fChainsPct}% of CU drops out of the bill.
              </div>
            </div>
          </div>

          <div className="row">
            <div className="card tight">
              <div className="eyebrow">Estimated monthly cost on Pocket</div>
              <div style={{ fontSize: 32, fontWeight: 800, marginTop: 6, color: "var(--accent-2, #FFD60A)" }}>
                {fmtUSD(estimatedCost)}
              </div>
              <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 6 }}>
                billableCU / 1B × $1 wholesale. Networking surcharges and gateway operator fees may apply on top.
              </div>
            </div>
            <div className="card tight">
              <div className="eyebrow">vs centralized alternative</div>
              <div style={{ fontSize: 32, fontWeight: 800, marginTop: 6, color: savings > 0 ? "#4ade80" : "var(--muted, #9DA7B8)" }}>
                {fmtUSD(savings)}/mo
              </div>
              <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 6 }}>
                {savings > 0
                  ? `Approx ${savingsPct}% saved vs current ${fmtUSD(currentSpend)}/mo spend.`
                  : "No savings at these inputs. Current spend is at or below modeled Pocket cost."}
              </div>
            </div>
          </div>

          <div className="card">
            <h2>Endpoint footprint</h2>
            <div style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.6 }}>
              You modeled <strong style={{ color: "var(--text, #fff)" }}>{endpoints}</strong> dedicated endpoints. Pocket's dedicated APIs are paid, per-environment, stable URLs that draw against the same compute unit pool. The protocol itself prices CU at $1 per 1 billion; gateway operators set their own fee schedule on top, so plan for some markup vs the wholesale rate.
            </div>
          </div>

          <div className="card">
            <button
              className="btn secondary"
              onClick={() => setShowHow((v) => !v)}
              type="button"
            >
              {showHow ? "Hide" : "Show"} how this is calculated
            </button>
            {showHow && (
              <div style={{ marginTop: 12, color: "var(--muted)", fontSize: 14, lineHeight: 1.6 }}>
                <ol style={{ paddingLeft: 18, display: "flex", flexDirection: "column", gap: 8 }}>
                  <li>
                    <strong>Effective CU per request</strong> = (1 - heavy%) × {CU_BASELINE} CU baseline + heavy% × {CU_HEAVY} CU heavy. Light methods like eth_blockNumber, eth_getBalance, eth_call are weighted at {CU_LIGHT} CU each. We use a baseline of {CU_BASELINE} CU for the average mix because most production workloads include some medium-cost reads.
                  </li>
                  <li>
                    <strong>Monthly relay volume</strong> = daily requests × 30. One relay = one RPC call served by a Pocket supplier node.
                  </li>
                  <li>
                    <strong>Monthly compute units</strong> = monthly relays × effective CU per request.
                  </li>
                  <li>
                    <strong>Billable CU</strong> = monthly CU × (1 - F-Chains share). F-Chains are foundation-sponsored chains that are free for all builders (
                    <a href="https://docs.pokt.network" target="_blank" rel="noopener noreferrer">
                      Foundation docs
                    </a>
                    ).
                  </li>
                  <li>
                    <strong>Estimated cost</strong> = (billable CU / 1,000,000,000) × $1. The $1 per 1 billion CU rate is the protocol wholesale price (
                    <a href="https://docs.pokt.network" target="_blank" rel="noopener noreferrer">
                      Pocket Network pricing
                    </a>
                    ).
                  </li>
                  <li>
                    <strong>vs centralized alternative</strong> = max(0, current spend - estimated Pocket cost). Apples-to-apples this assumes your method mix and traffic shape stay the same on both stacks.
                  </li>
                  <li>
                    Effective CU per request varies meaningfully by method. This estimator uses a simplified two-tier model (light/heavy) instead of the full per-method weight table.
                  </li>
                </ol>
              </div>
            )}
          </div>

          <div className="card">
            <h2>Disclaimer</h2>
            <div style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.6 }}>
              This is an independent estimate. Real costs depend on protocol revenue burn (PIP-41 deflationary, 97.5% mint ratio active January 2026), gateway operator fees, networking surcharges, and the current POKT token price. The protocol migrated to a Cosmos SDK consensus stack with the Shannon upgrade in June 2025, which changed parts of the supplier and gateway economics. Talk to the Pocket Network Foundation or a gateway operator for production planning.
            </div>
          </div>

          <div className="card actions-card">
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button className="btn" onClick={onCopy}>
                Copy estimate brief
              </button>
              <button className="btn secondary" onClick={() => window.print()}>
                Print this estimate
              </button>
            </div>
          </div>

          <div className="pdf-footer print-only">
            An independent tool by Ryan Lacerda. Not affiliated with Pocket Network. Visit pocket network at https://pokt.network.
          </div>
        </div>
      )}

      <div className="footer-note">
        Built around publicly documented Pocket Network surface (the $1 per 1 billion compute unit wholesale rate, F-Chains foundation-sponsored chains, dedicated API endpoints, PATH SDK gateway framework, Shannon upgrade June 2025, PIP-41 deflationary tokenomics, 60+ chains, 5,000+ supplier nodes, ~1 trillion lifetime relays). This is a directional estimator, not a quote. No data leaves your browser.
      </div>

      <footer className="attribution">{BRAND.attribution}</footer>

      <div className={"toast " + (toast ? "show" : "")}>Brief copied to clipboard</div>
    </div>
  );
}

export default App;
