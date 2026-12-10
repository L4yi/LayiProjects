import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Copy,
  ExternalLink,
  CheckCircle2,
  Circle,
  Sparkles,
  ArrowRight,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { useMerchant } from "../context/MerchantContext.jsx";
import { analyticsApi, aiApi } from "../services/index.js";
import { formatKobo } from "../utils/money.js";

const QUICK_ACTION_MAP = {
  add_product: { label: "Add Product", to: "/dashboard/products/create" },
  customize_storefront: { label: "Customize Storefront", to: "/dashboard/storefront" },
  create_payment_link: { label: "Payment Link", to: "/dashboard/payment-links/new" },
  share_store_url: { label: "Copy Store Link", action: "copy_url" },
  view_orders: { label: "View Orders", to: "/dashboard/orders" },
  create_invoice: { label: "New Invoice", to: "/dashboard/invoices/new" },
  create_discount: { label: "New Discount", to: "/dashboard/marketing/new" },
  view_analytics: { label: "Analytics", to: "/dashboard/analytics" },
  email_campaign: { label: "Email Campaign", to: "/dashboard/marketing/campaigns" },
  refer_earn: { label: "Refer & Earn", to: "/dashboard/referrals" },
};

const ONBOARDING_STEPS_META = [
  { key: "account_created", label: "Create merchant account", to: "/dashboard/settings" },
  { key: "first_category_added", label: "Add your first category", to: "/dashboard/categories" },
  { key: "first_product_added", label: "Add your first product", to: "/dashboard/products/create" },
  { key: "storefront_customized", label: "Customize your storefront theme", to: "/dashboard/storefront" },
  { key: "storefront_published", label: "Publish storefront live", to: "/dashboard/storefront" },
];

export default function MerchantOverview() {
  const { activeStore, onboarding, quickActions, entitlements, hasFeature, notify } = useMerchant();

  const [range, setRange] = useState("30d");
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [guideOpen, setGuideOpen] = useState(true);
  const [insights, setInsights] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState("");

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await analyticsApi.getOverview(range);
      setOverview(res.data);
    } catch (err) {
      notify(err.message || "Failed to load overview.", "error");
    } finally {
      setLoading(false);
    }
  }, [range, notify]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const storeSlug = activeStore?.slug || "";
  const liveLocalUrl = typeof window !== "undefined" ? `${window.location.origin}/s/${storeSlug}` : `/s/${storeSlug}`;

  const copyStoreLink = async () => {
    try {
      await navigator.clipboard.writeText(liveLocalUrl);
      notify("Storefront URL copied to clipboard.");
    } catch {
      notify(liveLocalUrl);
    }
  };

  const handleRefreshAi = async () => {
    setAiLoading(true);
    setAiMessage("");
    try {
      const res = await aiApi.refreshInsights(1);
      const cards = res.data?.insights || res.data?.cards || (Array.isArray(res.data) ? res.data : []);
      setInsights(cards);
      if (cards.length === 0) {
        setAiMessage("Store analysis updated.");
      }
      notify("AI store intelligence refreshed.");
    } catch (err) {
      setAiMessage(err.message || "Upgrade to Pro or Elite to unlock AI Store Intelligence.");
    } finally {
      setAiLoading(false);
    }
  };

  const kpis = overview?.kpis || {};
  const pending = overview?.pending_orders || {};
  const bestSellers = overview?.best_sellers || [];
  const lowStock = overview?.low_stock_alerts || [];
  const currency = activeStore?.currency_code || "NGN";

  return (
    <>
      <div className="tf-page-head">
        <div>
          <h1 className="tf-display">Overview</h1>
          <p className="tf-label" style={{ marginTop: 4 }}>
            {activeStore?.name} ({activeStore?.subdomain_url || `${storeSlug}.tradeflow.app`})
          </p>
        </div>

        <div className="tf-page-actions">
          <select
            className="tf-select"
            style={{ width: "auto" }}
            value={range}
            onChange={(e) => setRange(e.target.value)}
            aria-label="Date range"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </select>
          <Link to="/dashboard/products/create" className="tf-btn tf-btn-primary">
            <Plus size={16} />
            <span>Add Product</span>
          </Link>
        </div>
      </div>

      {onboarding && onboarding.percent_complete < 100 && guideOpen && (
        <section className="tf-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div>
              <h2 className="tf-heading">Storefront Setup Guide</h2>
              <p className="tf-label" style={{ marginTop: 2 }}>
                {onboarding.completed_count} of {onboarding.total_steps} steps completed ({onboarding.percent_complete}%)
              </p>
            </div>
            <button type="button" className="tf-btn tf-btn-ghost" onClick={() => setGuideOpen(false)}>
              Dismiss
            </button>
          </div>

          <div className="tf-progress-track">
            <div className="tf-progress-fill" style={{ width: `${onboarding.percent_complete}%` }} />
          </div>

          <div className="tf-grid-3">
            {ONBOARDING_STEPS_META.map((step) => {
              const done = Boolean(onboarding.steps?.[step.key]);
              return (
                <Link
                  key={step.key}
                  to={step.to}
                  className="tf-card-subtle"
                  style={{
                    textDecoration: "none",
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "12px 14px",
                  }}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                    {done ? (
                      <CheckCircle2 size={17} color="var(--tf-emerald)" />
                    ) : (
                      <Circle size={17} color="var(--tf-muted)" />
                    )}
                    <span className={done ? "tf-label" : "tf-label-bold"} style={done ? { textDecoration: "line-through" } : undefined}>
                      {step.label}
                    </span>
                  </span>
                  {!done && <ArrowRight size={15} color="var(--tf-muted)" />}
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 4 Business KPI Cards */}
      <section className="tf-grid-4">
        <div className="tf-card">
          <span className="tf-label">Total Sales</span>
          <span className="tf-display">{loading ? "..." : formatKobo(kpis.total_revenue_minor || 0, currency)}</span>
        </div>
        <div className="tf-card">
          <span className="tf-label">Total Orders</span>
          <span className="tf-display">{loading ? "..." : kpis.orders_count || 0}</span>
        </div>
        <div className="tf-card">
          <span className="tf-label">Avg. Order Value</span>
          <span className="tf-display">{loading ? "..." : formatKobo(kpis.average_order_value_minor || 0, currency)}</span>
        </div>
        <div className="tf-card">
          <span className="tf-label">Customers</span>
          <span className="tf-display">{loading ? "..." : kpis.customers_count || 0}</span>
        </div>
      </section>

      {/* Quick Actions */}
      <section className="tf-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 className="tf-heading">Quick Actions</h2>
          <Link to="/dashboard/settings/dashboard" className="tf-label-bold" style={{ color: "var(--tf-forest)", textDecoration: "none" }}>
            Reorder
          </Link>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {(quickActions.length ? quickActions : ["add_product", "customize_storefront", "create_payment_link", "share_store_url", "view_orders"]).map((key) => {
            const meta = QUICK_ACTION_MAP[key];
            if (!meta) return null;
            if (meta.action === "copy_url") {
              return (
                <button key={key} type="button" className="tf-btn tf-btn-secondary" onClick={copyStoreLink}>
                  <Copy size={15} />
                  <span>{meta.label}</span>
                </button>
              );
            }
            return (
              <Link key={key} to={meta.to} className="tf-btn tf-btn-secondary">
                {meta.label}
              </Link>
            );
          })}
        </div>
      </section>

      <div className="tf-grid-split">
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Pending Orders Operational Strip */}
          <section className="tf-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 className="tf-heading">Orders Needing Attention</h2>
              <Link to="/dashboard/orders" className="tf-label-bold" style={{ color: "var(--tf-forest)", textDecoration: "none" }}>
                Open Orders
              </Link>
            </div>
            <div className="tf-grid-3">
              <div className="tf-card-subtle">
                <span className="tf-label">Awaiting Payment</span>
                <span className="tf-heading">{pending.awaiting_payment || 0}</span>
              </div>
              <div className="tf-card-subtle">
                <span className="tf-label">Transfer Proofs</span>
                <span className="tf-heading">{pending.proof_submitted || 0}</span>
              </div>
              <div className="tf-card-subtle">
                <span className="tf-label">Processing</span>
                <span className="tf-heading">{pending.processing || 0}</span>
              </div>
            </div>
          </section>

          {/* Best Sellers & Low Stock */}
          <section className="tf-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 className="tf-heading">Best Sellers</h2>
              <Link to="/dashboard/products" className="tf-label-bold" style={{ color: "var(--tf-forest)", textDecoration: "none" }}>
                Manage Catalog
              </Link>
            </div>
            {bestSellers.length === 0 ? (
              <div className="tf-empty">
                <p className="tf-body-bold">No product sales recorded yet</p>
                <p className="tf-label">Publish products and share your storefront link to start tracking best sellers.</p>
                <Link to="/dashboard/products/create" className="tf-btn tf-btn-primary">Add Product</Link>
              </div>
            ) : (
              <div className="tf-table-wrap">
                <table className="tf-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Units Sold</th>
                      <th>Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bestSellers.map((item, idx) => (
                      <tr key={item.product_id || idx}>
                        <td className="tf-label-bold">{item.name || item.product_name}</td>
                        <td>{item.units_sold || item.quantity || 0}</td>
                        <td className="tf-label-bold">{formatKobo(item.revenue_minor || 0, currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Live Store Card */}
          <section className="tf-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 className="tf-heading">Your Storefront</h2>
              <span className={`tf-chip ${activeStore?.is_website_active ? "tf-chip-success" : "tf-chip-neutral"}`}>
                {activeStore?.is_website_active ? "Active" : "Paused"}
              </span>
            </div>
            <p className="tf-label">{liveLocalUrl}</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" className="tf-btn tf-btn-secondary" onClick={copyStoreLink}>
                <Copy size={15} />
                <span>Copy Link</span>
              </button>
              <Link to={`/s/${storeSlug}`} target="_blank" rel="noreferrer" className="tf-btn tf-btn-primary">
                <span>Open Store</span>
                <ExternalLink size={15} />
              </Link>
            </div>
          </section>

          {/* Low Stock Alerts */}
          {lowStock.length > 0 && (
            <section className="tf-card">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <AlertTriangle size={18} color="var(--tf-warn)" />
                <h2 className="tf-heading">Running Low</h2>
              </div>
              {lowStock.map((item, idx) => (
                <div key={item.variant_id || idx} className="tf-card-subtle" style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <span className="tf-label-bold">{item.product_name || item.sku}</span>
                  <span className="tf-chip tf-chip-warn">{item.stock_qty} left</span>
                </div>
              ))}
            </section>
          )}

          {/* Embedded AI Store Intelligence */}
          <section className="tf-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Sparkles size={18} color="var(--tf-emerald)" />
                <h2 className="tf-heading">AI Recommendations</h2>
              </div>
              <button type="button" className="tf-btn tf-btn-secondary" disabled={aiLoading} onClick={handleRefreshAi}>
                <RefreshCw size={14} />
                <span>{aiLoading ? "Analyzing..." : "Refresh AI"}</span>
              </button>
            </div>

            {insights.length > 0 ? (
              insights.map((card, i) => (
                <div key={i} className="tf-card-subtle">
                  <div className="tf-label-bold">{card.title}</div>
                  <div className="tf-label">{card.reason || card.description}</div>
                  {card.deep_link && (
                    <Link to={card.deep_link} className="tf-label-bold" style={{ color: "var(--tf-forest)", textDecoration: "none" }}>
                      {card.action_label || "Take Action"}
                    </Link>
                  )}
                </div>
              ))
            ) : (
              <div className="tf-card-subtle">
                <div className="tf-label-bold">
                  {hasFeature("ai_store_manager") || (entitlements?.plan_tier && entitlements.plan_tier !== "free")
                    ? "Ready to analyze your store metrics"
                    : "Available on Pro and Elite plans"}
                </div>
                <p className="tf-label">
                  {aiMessage || "Run AI analysis to get ranked growth recommendations based on revenue, stock, and abandoned carts."}
                </p>
                {entitlements?.plan_tier === "free" && (
                  <Link to="/dashboard/settings/billing" className="tf-btn tf-btn-primary" style={{ alignSelf: "flex-start" }}>
                    Upgrade Plan
                  </Link>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
