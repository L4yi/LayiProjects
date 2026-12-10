import React, { useState, useEffect, useCallback } from "react";
import { Plus, Send, Copy, Trash2 } from "lucide-react";
import { channelApi } from "../services/index.js";
import { useMerchant } from "../context/MerchantContext.jsx";
import { formatKobo, nairaToKobo } from "../utils/money.js";

export default function MerchantInvoices({ defaultCreate = false }) {
  const { activeStore, notify } = useMerchant();
  const currency = activeStore?.currency_code || "NGN";

  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("all");
  const [showBuilder, setShowBuilder] = useState(defaultCreate);
  const [builderTab, setBuilderTab] = useState("customer");
  const [saving, setSaving] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [allowPartial, setAllowPartial] = useState(true);
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState([{ description: "", quantity: 1, unitPriceNaira: "" }]);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await channelApi.listInvoices({ tab });
      setInvoices(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      notify(err.message || "Failed to load invoices.", "error");
    } finally {
      setLoading(false);
    }
  }, [tab, notify]);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  const totalMinor = items.reduce(
    (sum, it) => sum + nairaToKobo(it.unitPriceNaira) * Math.max(1, parseInt(it.quantity || "1", 10)),
    0
  );

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!customerEmail.trim() || totalMinor <= 0) {
      notify("Add a customer email and at least one priced line item.", "error");
      return;
    }
    setSaving(true);
    try {
      await channelApi.createInvoice({
        customer_name: customerName.trim(),
        customer_email: customerEmail.trim(),
        customer_phone: customerPhone.trim(),
        allow_partial_payment: allowPartial,
        due_date: dueDate || undefined,
        notes: notes.trim(),
        items: items.map((it) => ({
          description: it.description.trim() || "Line item",
          quantity: Math.max(1, parseInt(it.quantity || "1", 10)),
          unit_price_minor: nairaToKobo(it.unitPriceNaira),
        })),
      });
      setCustomerName("");
      setCustomerEmail("");
      setItems([{ description: "", quantity: 1, unitPriceNaira: "" }]);
      setShowBuilder(false);
      notify("Invoice created.");
      loadInvoices();
    } catch (err) {
      notify(err.message || "Failed to create invoice.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleSend = async (id) => {
    try {
      await channelApi.sendInvoice(id);
      notify("Invoice marked as sent.");
      loadInvoices();
    } catch (err) {
      notify(err.message || "Send failed.", "error");
    }
  };

  const copyInvoiceLink = async (id) => {
    const url = `${window.location.origin}/invoices/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      notify("Invoice link copied.");
    } catch {
      notify(url);
    }
  };

  return (
    <>
      <div className="tf-page-head">
        <div>
          <h1 className="tf-display">Invoices</h1>
          <p className="tf-label" style={{ marginTop: 4 }}>
            Issue itemized invoices with full or partial deposit payments.
          </p>
        </div>
        <button type="button" className="tf-btn tf-btn-primary" onClick={() => setShowBuilder((v) => !v)}>
          <Plus size={16} />
          <span>{showBuilder ? "Close Builder" : "New Invoice"}</span>
        </button>
      </div>

      {showBuilder && (
        <form className="tf-card" onSubmit={handleCreate}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <div className="tf-tabs">
              <button type="button" className={`tf-tab ${builderTab === "customer" ? "active" : ""}`} onClick={() => setBuilderTab("customer")}>1. Customer</button>
              <button type="button" className={`tf-tab ${builderTab === "items" ? "active" : ""}`} onClick={() => setBuilderTab("items")}>2. Items & Totals</button>
              <button type="button" className={`tf-tab ${builderTab === "settings" ? "active" : ""}`} onClick={() => setBuilderTab("settings")}>3. Deposit & Settings</button>
            </div>
            <span className="tf-heading">Total: {formatKobo(totalMinor, currency)}</span>
          </div>

          {builderTab === "customer" && (
            <div className="tf-grid-3">
              <div className="tf-field">
                <label className="tf-label-bold">Customer Name</label>
                <input className="tf-input" placeholder="Tunde Adeyemi" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
              </div>
              <div className="tf-field">
                <label className="tf-label-bold">Customer Email *</label>
                <input className="tf-input" type="email" required placeholder="tunde@client.com" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} />
              </div>
              <div className="tf-field">
                <label className="tf-label-bold">Phone</label>
                <input className="tf-input" placeholder="08012345678" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
              </div>
            </div>
          )}

          {builderTab === "items" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {items.map((it, idx) => (
                <div key={idx} className="tf-grid-4" style={{ alignItems: "center" }}>
                  <input className="tf-input" placeholder="Description" value={it.description} onChange={(e) => setItems((prev) => prev.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)))} />
                  <input className="tf-input" type="number" min="1" placeholder="Qty" value={it.quantity} onChange={(e) => setItems((prev) => prev.map((x, i) => (i === idx ? { ...x, quantity: e.target.value } : x)))} />
                  <input className="tf-input" type="number" min="1" placeholder="Unit Price (₦)" value={it.unitPriceNaira} onChange={(e) => setItems((prev) => prev.map((x, i) => (i === idx ? { ...x, unitPriceNaira: e.target.value } : x)))} />
                  <button type="button" className="tf-btn tf-btn-danger" disabled={items.length === 1} onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="tf-btn tf-btn-secondary"
                style={{ alignSelf: "flex-start" }}
                onClick={() => setItems((prev) => [...prev, { description: "", quantity: 1, unitPriceNaira: "" }])}
              >
                <Plus size={14} />
                <span>Add Line Item</span>
              </button>
            </div>
          )}

          {builderTab === "settings" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <label className="tf-switch">
                <input type="checkbox" checked={allowPartial} onChange={(e) => setAllowPartial(e.target.checked)} />
                <span className="tf-switch-track" />
                <span className="tf-label-bold">Allow Partial Payments / Deposits</span>
              </label>
              <div className="tf-grid-2">
                <div className="tf-field">
                  <label className="tf-label-bold">Due Date</label>
                  <input className="tf-input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
                </div>
                <div className="tf-field">
                  <label className="tf-label-bold">Notes / Terms</label>
                  <input className="tf-input" placeholder="50% deposit before production" value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>
              </div>
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="submit" className="tf-btn tf-btn-primary" disabled={saving}>
              {saving ? "Creating..." : "Create Invoice"}
            </button>
          </div>
        </form>
      )}

      <div className="tf-tabs">
        {["all", "unpaid", "paid"].map((t) => (
          <button key={t} type="button" className={`tf-tab ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      <section className="tf-card">
        {loading ? (
          <p className="tf-label">Loading invoices...</p>
        ) : invoices.length === 0 ? (
          <div className="tf-empty">
            <p className="tf-body-bold">No invoices yet</p>
            <p className="tf-label">Send professional invoices with built-in Paystack deposit tracking.</p>
          </div>
        ) : (
          <div className="tf-table-wrap">
            <table className="tf-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Customer</th>
                  <th>Status</th>
                  <th>Paid / Due</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="tf-label-bold">{inv.invoice_number || inv.id.slice(0, 8)}</td>
                    <td>
                      <div className="tf-label-bold">{inv.customer_name || inv.customer_email}</div>
                      <div className="tf-label">{inv.customer_email}</div>
                    </td>
                    <td>
                      <span className={`tf-chip ${inv.status === "paid" ? "tf-chip-success" : inv.status === "partially_paid" ? "tf-chip-warn" : "tf-chip-neutral"}`}>
                        {inv.status}
                      </span>
                    </td>
                    <td className="tf-label-bold">
                      {formatKobo(inv.amount_paid_minor || 0, currency)} / {formatKobo(inv.amount_due_minor || 0, currency)}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        {inv.status === "draft" && (
                          <button type="button" className="tf-btn tf-btn-primary" style={{ padding: "6px 10px" }} onClick={() => handleSend(inv.id)}>
                            <Send size={14} />
                            <span>Send</span>
                          </button>
                        )}
                        <button type="button" className="tf-btn tf-btn-secondary" style={{ padding: "6px 10px" }} onClick={() => copyInvoiceLink(inv.id)}>
                          <Copy size={14} />
                          <span>Copy Link</span>
                        </button>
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
