import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Lock } from "lucide-react";
import { analyticsApi } from "../services/index.js";
import { useMerchant } from "../context/MerchantContext.jsx";
import { formatKobo } from "../utils/money.js";

export default function MerchantAnalytics() {
  const { activeStore, hasFeature, notify } = useMerchant();
  const currency = activeStore?.currency_code || "NGN";

  const [range, setRange] = useState("30d");
  const [tab, setTab] = useState("overview");
  const [overview, setOverview] = useState(null);
  const [funnel, setFunnel] = useState(null);
  const [funnelLocked, setFunnelLocked] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await analyticsApi.getAnalyticsOverview(range);
      setOverview(res.data);
    } catch (err) {
      notify(err.message || "Failed to load analytics.", "error");
    } finally {
      setLoading(false);
    }
  }, [range, notify]);

  const loadFunnel = useCallback(async () => {
    setFunnelLocked(false);
    try {
      const res = await analyticsApi.getFunnel(range);
      setFunnel(res.data);
    } catch (err) {
      if (err.status === 403 || err.errorCode === "ENTITLEMENT_REQUIRED") {
        setFunnelLocked(true);
      } else {
        notify(err.message || "Could not load funnel data.", "error");
      }
    }
  }, [range, notify]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (tab !== "overview") {
      loadFunnel();
    }
  }, [tab, loadFunnel]);

  const series = overview?.daily_series || [];
  const channels = overview?.payment_channels || [];
  const maxRev = Math.max(1, ...series.map((d) => Number(d.revenue_minor || 0)));

  return (
    <>
      <div className="tf-page-head">
        <div>
          <h1 className="tf-display">Analytics</h1>
          <p className="tf-label" style={{ marginTop: 4 }}>Track revenue trends, payment channels, and storefront conversion funnels.</p>
        </div>
        <select className="tf-select" style={{ width: "auto" }} value={range} onChange={(e) => setRange(e.target.value)}>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
          <option value="90d">Last 90 days</option>
        </select>
      </div>

      <div className="tf-tabs">
        <button type="button" className={`tf-tab ${tab === "overview" ? "active" : ""}`} onClick={() => setTab("overview")}>
          Overview
        </button>
        <button type="button" className={`tf-tab ${tab === "funnel" ? "active" : ""}`} onClick={() => setTab("funnel")}>
          <span>Sales Funnel & Search</span>
          {!hasFeature("advanced_analytics") && <span className="tf-pro-tag">Pro</span>}
        </button>
      </div>

      {tab === "overview" ? (
        <div className="tf-grid-split">
          <section className="tf-card">
            <h2 className="tf-heading">Revenue Over Time</h2>
            {loading ? (
              <p className="tf-label">Loading chart...</p>
            ) : series.length === 0 ? (
              <div className="tf-empty">
                <p className="tf-body-bold">No revenue data in this period</p>
                <p className="tf-label">Completed orders will populate your daily revenue chart here.</p>
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 180, paddingTop: 12 }}>
                {series.map((pt, idx) => {
                  const pct = Math.max(6, Math.round((Number(pt.revenue_minor || 0) / maxRev) * 100));
                  return (
                    <div key={pt.metric_date || idx} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, height: "100%", justifyContent: "flex-end" }}>
                      <div
                        title={`${pt.metric_date}: ${formatKobo(pt.revenue_minor || 0, currency)}`}
                        style={{ width: "100%", maxWidth: 28, height: `${pct}%`, background: "#11372A", borderRadius: 6 }}
                      />
                      <span className="tf-label" style={{ fontSize: 11 }}>{(pt.metric_date || "").slice(5)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="tf-card">
            <h2 className="tf-heading">Payment Channels</h2>
            {channels.length === 0 ? (
              <p className="tf-label">No paid orders recorded in this window.</p>
            ) : (
              channels.map((ch, idx) => (
                <div key={ch.channel || idx} className="tf-card-subtle" style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <span className="tf-label-bold">{ch.channel || ch.payment_channel}</span>
                  <span className="tf-label-bold">{formatKobo(ch.revenue_minor || 0, currency)} ({ch.orders_count || 0})</span>
                </div>
              ))
            )}
          </section>
        </div>
      ) : funnelLocked ? (
        <section className="tf-card">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Lock size={20} color="var(--tf-forest)" />
            <h2 className="tf-heading">Pro Funnel & Search Analytics</h2>
          </div>
          <p className="tf-label">
            Upgrade to Pro or activate the Pro Funnel Analytics Boost to inspect conversion drop-offs, top search queries, and traffic sources.
          </p>
          <div style={{ display: "flex", gap: 10 }}>
            <Link to="/dashboard/settings/billing" className="tf-btn tf-btn-primary">Upgrade to Pro</Link>
            <Link to="/dashboard/boosts" className="tf-btn tf-btn-secondary">Activate Boost</Link>
          </div>
        </section>
      ) : (
        <div className="tf-grid-2">
          <section className="tf-card">
            <h2 className="tf-heading">Conversion Funnel</h2>
            {Object.entries(funnel?.funnel || funnel?.stages || { page_views: 0, add_to_cart: 0, checkout_started: 0, order_paid: 0 }).map(([k, v]) => (
              <div key={k} className="tf-card-subtle" style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <span className="tf-label-bold">{k.replace(/_/g, " ")}</span>
                <span className="tf-body-bold">{typeof v === "object" ? v.count ?? 0 : v}</span>
              </div>
            ))}
          </section>

          <section className="tf-card">
            <h2 className="tf-heading">Top Searches & Traffic Sources</h2>
            {(funnel?.top_searches || []).length === 0 ? (
              <p className="tf-label">No storefront searches tracked yet.</p>
            ) : (
              funnel.top_searches.map((s, i) => (
                <div key={i} className="tf-card-subtle" style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <span className="tf-label-bold">{s.query || s.term}</span>
                  <span className="tf-label">{s.count} searches</span>
                </div>
              ))
            )}
          </section>
        </div>
      )}
    </>
  );
}
