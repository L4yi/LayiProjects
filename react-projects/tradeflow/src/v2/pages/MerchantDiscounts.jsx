import React, { useState, useEffect, useCallback } from "react";
import { Plus } from "lucide-react";
import { marketingApi } from "../services/index.js";
import { useMerchant } from "../context/MerchantContext.jsx";
import { formatKobo, nairaToKobo } from "../utils/money.js";

export default function MerchantDiscounts({ defaultCreate = false }) {
  const { activeStore, notify } = useMerchant();
  const currency = activeStore?.currency_code || "NGN";

  const [discounts, setDiscounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showBuilder, setShowBuilder] = useState(defaultCreate);
  const [modeTab, setModeTab] = useState("voucher");
  const [saving, setSaving] = useState(false);

  const [mode, setMode] = useState("voucher");
  const [code, setCode] = useState("SAVE10");
  const [type, setType] = useState("percent");
  const [value, setValue] = useState("10");
  const [minSpendNaira, setMinSpendNaira] = useState("0");
  const [maxUses, setMaxUses] = useState("100");

  const loadDiscounts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await marketingApi.listDiscounts();
      setDiscounts(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      notify(err.message || "Failed to load discounts.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadDiscounts();
  }, [loadDiscounts]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await marketingApi.createDiscount({
        mode,
        code: mode === "voucher" ? code.trim().toUpperCase() : `AUTO_${Date.now().toString(36).toUpperCase()}`,
        type,
        value: type === "fixed" ? nairaToKobo(value) : Number(value) || 0,
        min_spend_minor: nairaToKobo(minSpendNaira || 0),
        max_uses: Number(maxUses) || null,
      });
      setShowBuilder(false);
      notify("Discount rule created.");
      loadDiscounts();
    } catch (err) {
      notify(err.message || "Could not create discount.", "error");
    } finally {
      setSaving(false);
    }
  };

  const filtered = discounts.filter((d) => (d.mode || "voucher") === modeTab);

  return (
    <>
      <div className="tf-page-head">
        <div>
          <h1 className="tf-display">Discounts</h1>
          <p className="tf-label" style={{ marginTop: 4 }}>Run voucher codes and automatic checkout deals.</p>
        </div>
        <button type="button" className="tf-btn tf-btn-primary" onClick={() => setShowBuilder((v) => !v)}>
          <Plus size={16} />
          <span>{showBuilder ? "Close Builder" : "Create Discount"}</span>
        </button>
      </div>

      {showBuilder && (
        <div className="tf-grid-split">
          <form className="tf-card" onSubmit={handleCreate}>
            <h2 className="tf-heading">Discount Builder</h2>
            <div className="tf-tabs">
              <button type="button" className={`tf-tab ${mode === "voucher" ? "active" : ""}`} onClick={() => setMode("voucher")}>Voucher Code</button>
              <button type="button" className={`tf-tab ${mode === "automatic" ? "active" : ""}`} onClick={() => setMode("automatic")}>Automatic Deal</button>
            </div>

            {mode === "voucher" && (
              <div className="tf-field">
                <label className="tf-label-bold">Voucher Code</label>
                <input className="tf-input" required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
              </div>
            )}

            <div className="tf-grid-2">
              <div className="tf-field">
                <label className="tf-label-bold">Discount Type</label>
                <select className="tf-select" value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="percent">Percentage (%)</option>
                  <option value="fixed">Fixed Amount (₦)</option>
                  <option value="free_shipping">Free Shipping</option>
                </select>
              </div>
              <div className="tf-field">
                <label className="tf-label-bold">{type === "percent" ? "Percentage (%)" : "Value (₦)"}</label>
                <input className="tf-input" type="number" min="0" disabled={type === "free_shipping"} value={value} onChange={(e) => setValue(e.target.value)} />
              </div>
            </div>

            <div className="tf-grid-2">
              <div className="tf-field">
                <label className="tf-label-bold">Min Order Spend (₦)</label>
                <input className="tf-input" type="number" min="0" value={minSpendNaira} onChange={(e) => setMinSpendNaira(e.target.value)} />
              </div>
              <div className="tf-field">
                <label className="tf-label-bold">Max Redemptions</label>
                <input className="tf-input" type="number" min="1" value={maxUses} onChange={(e) => setMaxUses(e.target.value)} />
              </div>
            </div>

            <button type="submit" className="tf-btn tf-btn-primary" style={{ alignSelf: "flex-start" }} disabled={saving}>
              {saving ? "Publishing..." : "Publish Discount"}
            </button>
          </form>

          <aside className="tf-card">
            <h2 className="tf-heading">Live Checkout Preview</h2>
            <div className="tf-card-subtle" style={{ background: "#11372A", color: "#FFFFFF" }}>
              <span className="tf-label" style={{ color: "rgba(255,255,255,0.75)" }}>
                {mode === "voucher" ? `Use code ${code || "CODE"}` : "Applied automatically at checkout"}
              </span>
              <span className="tf-display" style={{ color: "#FFFFFF" }}>
                {type === "free_shipping"
                  ? "Free Delivery"
                  : type === "percent"
                  ? `${value || 0}% Off`
                  : `${formatKobo(nairaToKobo(value), currency)} Off`}
              </span>
              {Number(minSpendNaira) > 0 && (
                <span className="tf-label" style={{ color: "rgba(255,255,255,0.8)" }}>
                  Minimum spend {formatKobo(nairaToKobo(minSpendNaira), currency)}
                </span>
              )}
            </div>
          </aside>
        </div>
      )}

      <div className="tf-tabs">
        <button type="button" className={`tf-tab ${modeTab === "voucher" ? "active" : ""}`} onClick={() => setModeTab("voucher")}>Voucher Codes</button>
        <button type="button" className={`tf-tab ${modeTab === "automatic" ? "active" : ""}`} onClick={() => setModeTab("automatic")}>Automatic Deals</button>
      </div>

      <section className="tf-card">
        {loading ? (
          <p className="tf-label">Loading discounts...</p>
        ) : filtered.length === 0 ? (
          <div className="tf-empty">
            <p className="tf-body-bold">No {modeTab} discounts yet</p>
            <p className="tf-label">Launch a promotion to reward repeat buyers or clear inventory.</p>
          </div>
        ) : (
          <div className="tf-table-wrap">
            <table className="tf-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Offer</th>
                  <th>Min Spend</th>
                  <th>Uses</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((d) => (
                  <tr key={d.id}>
                    <td className="tf-label-bold">{d.code}</td>
                    <td>{d.type === "percent" ? `${d.value}%` : d.type === "free_shipping" ? "Free Shipping" : formatKobo(d.value, currency)}</td>
                    <td>{formatKobo(d.min_spend_minor || 0, currency)}</td>
                    <td>{d.uses_count || 0} / {d.max_uses || "Unlimited"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
