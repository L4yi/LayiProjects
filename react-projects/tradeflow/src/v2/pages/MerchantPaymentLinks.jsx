import React, { useState, useEffect, useCallback } from "react";
import { Plus, Copy, ExternalLink } from "lucide-react";
import { channelApi } from "../services/index.js";
import { useMerchant } from "../context/MerchantContext.jsx";
import { formatKobo, nairaToKobo } from "../utils/money.js";

export default function MerchantPaymentLinks({ defaultCreate = false }) {
  const { activeStore, notify } = useMerchant();
  const currency = activeStore?.currency_code || "NGN";

  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(defaultCreate);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [mode, setMode] = useState("generic");
  const [amountType, setAmountType] = useState("fixed");
  const [amountNaira, setAmountNaira] = useState("");
  const [description, setDescription] = useState("");
  const [collectShipping, setCollectShipping] = useState(false);

  const loadLinks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await channelApi.listPaymentLinks();
      setLinks(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      notify(err.message || "Failed to load payment links.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadLinks();
  }, [loadLinks]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const finalSlug = (slug || title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      await channelApi.createPaymentLink({
        title: title.trim(),
        slug: finalSlug,
        mode,
        amount_type: amountType,
        amount_minor: amountType === "fixed" ? nairaToKobo(amountNaira) : 0,
        description: description.trim(),
        collect_shipping: collectShipping,
      });
      setTitle("");
      setSlug("");
      setAmountNaira("");
      setDescription("");
      setShowForm(false);
      notify("Payment link created.");
      loadLinks();
    } catch (err) {
      notify(err.message || "Could not create payment link.", "error");
    } finally {
      setSaving(false);
    }
  };

  const copyPayUrl = async (itemSlug) => {
    const url = `${window.location.origin}/pay/${itemSlug}`;
    try {
      await navigator.clipboard.writeText(url);
      notify("Payment link copied.");
    } catch {
      notify(url);
    }
  };

  return (
    <>
      <div className="tf-page-head">
        <div>
          <h1 className="tf-display">Payment Pages</h1>
          <p className="tf-label" style={{ marginTop: 4 }}>
            Collect instant payments via shareable links without requiring a full cart checkout.
          </p>
        </div>
        <button type="button" className="tf-btn tf-btn-primary" onClick={() => setShowForm((v) => !v)}>
          <Plus size={16} />
          <span>{showForm ? "Close Builder" : "Create Payment Link"}</span>
        </button>
      </div>

      {showForm && (
        <form className="tf-card" onSubmit={handleCreate}>
          <h2 className="tf-heading">New Payment Page</h2>
          <div className="tf-grid-2">
            <div className="tf-field">
              <label className="tf-label-bold">Page Title *</label>
              <input
                className="tf-input"
                required
                placeholder="Bespoke Consultation Deposit"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
                }}
              />
            </div>
            <div className="tf-field">
              <label className="tf-label-bold">Custom Slug</label>
              <input className="tf-input" placeholder="consultation-deposit" value={slug} onChange={(e) => setSlug(e.target.value)} />
            </div>
          </div>

          <div className="tf-grid-3">
            <div className="tf-field">
              <label className="tf-label-bold">Mode</label>
              <select className="tf-select" value={mode} onChange={(e) => setMode(e.target.value)}>
                <option value="generic">Generic Collection</option>
                <option value="product">Product Checkout</option>
              </select>
            </div>
            <div className="tf-field">
              <label className="tf-label-bold">Amount Type</label>
              <select className="tf-select" value={amountType} onChange={(e) => setAmountType(e.target.value)}>
                <option value="fixed">Fixed Amount</option>
                <option value="customer_decides">Customer Decides</option>
              </select>
            </div>
            <div className="tf-field">
              <label className="tf-label-bold">Amount (₦)</label>
              <input
                className="tf-input"
                type="number"
                min="100"
                disabled={amountType !== "fixed"}
                required={amountType === "fixed"}
                placeholder="25000"
                value={amountNaira}
                onChange={(e) => setAmountNaira(e.target.value)}
              />
            </div>
          </div>

          <div className="tf-field">
            <label className="tf-label-bold">Description</label>
            <textarea className="tf-textarea" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          <label className="tf-switch">
            <input type="checkbox" checked={collectShipping} onChange={(e) => setCollectShipping(e.target.checked)} />
            <span className="tf-switch-track" />
            <span className="tf-label-bold">Collect customer shipping address</span>
          </label>

          <button type="submit" className="tf-btn tf-btn-primary" style={{ alignSelf: "flex-start" }} disabled={saving}>
            {saving ? "Creating..." : "Publish Payment Link"}
          </button>
        </form>
      )}

      <section className="tf-card">
        {loading ? (
          <p className="tf-label">Loading payment pages...</p>
        ) : links.length === 0 ? (
          <div className="tf-empty">
            <p className="tf-body-bold">No payment links yet</p>
            <p className="tf-label">Create a link to share over WhatsApp, Instagram bio, or email.</p>
          </div>
        ) : (
          <div className="tf-table-wrap">
            <table className="tf-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>URL</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {links.map((item) => (
                  <tr key={item.id}>
                    <td className="tf-label-bold">{item.title}</td>
                    <td className="tf-label">/pay/{item.slug}</td>
                    <td className="tf-label-bold">
                      {item.amount_type === "customer_decides" ? "Flexible" : formatKobo(item.amount_minor || 0, currency)}
                    </td>
                    <td><span className={`tf-chip ${item.is_active !== false ? "tf-chip-success" : "tf-chip-neutral"}`}>{item.is_active !== false ? "Active" : "Paused"}</span></td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button type="button" className="tf-btn tf-btn-secondary" style={{ padding: "6px 10px" }} onClick={() => copyPayUrl(item.slug)}>
                          <Copy size={14} />
                          <span>Copy</span>
                        </button>
                        <a href={`/pay/${item.slug}`} target="_blank" rel="noreferrer" className="tf-btn tf-btn-secondary" style={{ padding: "6px 10px" }}>
                          <ExternalLink size={14} />
                        </a>
                      </div>
                    </td>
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
