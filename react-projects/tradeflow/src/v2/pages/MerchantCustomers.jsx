import React, { useState, useEffect, useCallback } from "react";
import { Download } from "lucide-react";
import { crmApi, triggerCsvDownload } from "../services/index.js";
import { useMerchant } from "../context/MerchantContext.jsx";
import { formatKobo } from "../utils/money.js";

export default function MerchantCustomers() {
  const { activeStore, notify } = useMerchant();
  const currency = activeStore?.currency_code || "NGN";

  const [customers, setCustomers] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [tier, setTier] = useState("");
  const [freq, setFreq] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await crmApi.listCustomers({
        tier: tier || undefined,
        freq: freq || undefined,
      });
      setCustomers(Array.isArray(res.data) ? res.data : []);
      setSummary(res.meta?.crm_summary || {});
    } catch (err) {
      notify(err.message || "Failed to load customers.", "error");
    } finally {
      setLoading(false);
    }
  }, [tier, freq, notify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleExport = async () => {
    try {
      const blob = await crmApi.exportCustomersCsv();
      triggerCsvDownload(blob, `tradeflow-customers-${Date.now()}.csv`);
      notify("Customers CSV exported.");
    } catch (err) {
      notify(err.message || "Export failed.", "error");
    }
  };

  return (
    <>
      <div className="tf-page-head">
        <div>
          <h1 className="tf-display">Customers</h1>
          <p className="tf-label" style={{ marginTop: 4 }}>Segment buyers by lifetime spend tier and repeat purchase behavior.</p>
        </div>
        <button type="button" className="tf-btn tf-btn-secondary" onClick={handleExport}>
          <Download size={15} />
          <span>Export CSV</span>
        </button>
      </div>

      <section className="tf-grid-4">
        <div className="tf-card">
          <span className="tf-label">Total Customers</span>
          <span className="tf-display">{summary.total_customers ?? customers.length}</span>
        </div>
        <div className="tf-card">
          <span className="tf-label">VIP Buyers (₦100k+)</span>
          <span className="tf-display">{summary.vip_count ?? 0}</span>
        </div>
        <div className="tf-card">
          <span className="tf-label">Average LTV</span>
          <span className="tf-display">{formatKobo(summary.average_ltv_minor || 0, currency)}</span>
        </div>
        <div className="tf-card">
          <span className="tf-label">Repeat Rate</span>
          <span className="tf-display">{summary.repeat_rate_pct ?? 0}%</span>
        </div>
      </section>

      <section className="tf-card">
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "space-between" }}>
          <div className="tf-tabs">
            {[
              { k: "", l: "All Tiers" },
              { k: "vip", l: "VIP" },
              { k: "regular", l: "Regular" },
              { k: "low", l: "Low Spend" },
            ].map((t) => (
              <button key={t.k} type="button" className={`tf-tab ${tier === t.k ? "active" : ""}`} onClick={() => setTier(t.k)}>
                {t.l}
              </button>
            ))}
          </div>
          <div className="tf-tabs">
            {[
              { k: "", l: "All Frequencies" },
              { k: "repeat", l: "Repeat (2+)" },
              { k: "one_time", l: "Single Order" },
            ].map((f) => (
              <button key={f.k} type="button" className={`tf-tab ${freq === f.k ? "active" : ""}`} onClick={() => setFreq(f.k)}>
                {f.l}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="tf-label">Loading customers...</p>
        ) : customers.length === 0 ? (
          <div className="tf-empty">
            <p className="tf-body-bold">No matching customers</p>
            <p className="tf-label">Customer profiles populate automatically on storefront and payment link orders.</p>
          </div>
        ) : (
          <div className="tf-table-wrap">
            <table className="tf-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Orders</th>
                  <th>Total Spend</th>
                  <th>Last Order</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div className="tf-label-bold">{c.name || "Customer"}</div>
                      <div className="tf-label">{c.email} {c.phone ? `(${c.phone})` : ""}</div>
                    </td>
                    <td>{c.orders_count || 0}</td>
                    <td className="tf-label-bold">{formatKobo(c.total_spent_minor || 0, currency)}</td>
                    <td className="tf-label">{c.last_order_at?.slice(0, 10) || "None"}</td>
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
