import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { publicApi } from "../services/index.js";
import { formatKobo, nairaToKobo } from "../utils/money.js";
import "../../styles/v2-console.css";

export function PublicPaymentLink() {
  const { slug } = useParams();
  const [linkData, setLinkData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [customNaira, setCustomNaira] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    publicApi
      .getPaymentLink(slug)
      .then((res) => setLinkData(res.data))
      .catch((err) => setError(err.message || "Payment link not found."))
      .finally(() => setLoading(false));
  }, [slug]);

  const handlePay = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await publicApi.checkoutPaymentLink(slug, {
        customer: { name: name.trim(), email: email.trim() },
        ...(linkData?.amount_type === "customer_decides" ? { amount_minor: nairaToKobo(customNaira) } : {}),
      });
      setResult(res.data);
    } catch (err) {
      alert(err.message || "Payment initialization failed.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="tf-v2-root" style={{ padding: 40, textAlign: "center" }}>Loading payment page...</div>;
  if (error) return <div className="tf-v2-root" style={{ padding: 40, textAlign: "center" }}>{error}</div>;

  return (
    <div className="tf-v2-root" style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <form className="tf-card" style={{ width: "100%", maxWidth: 460 }} onSubmit={handlePay}>
        <div className="tf-brand-square">TF</div>
        <h1 className="tf-display">{linkData?.title}</h1>
        {linkData?.description && <p className="tf-label">{linkData.description}</p>}

        {result ? (
          <div className="tf-card-subtle">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <CheckCircle2 size={18} color="var(--tf-emerald)" />
              <span className="tf-body-bold">Checkout Ready</span>
            </div>
            {result.payment?.authorization_url && (
              <a href={result.payment.authorization_url} target="_blank" rel="noreferrer" className="tf-btn tf-btn-primary">
                Proceed to Paystack
              </a>
            )}
          </div>
        ) : (
          <>
            {linkData?.amount_type === "customer_decides" ? (
              <div className="tf-field">
                <label className="tf-label-bold">Amount (₦)</label>
                <input className="tf-input" type="number" min="100" required value={customNaira} onChange={(e) => setCustomNaira(e.target.value)} />
              </div>
            ) : (
              <div className="tf-heading">{formatKobo(linkData?.amount_minor || 0, "NGN")}</div>
            )}

            <div className="tf-field">
              <label className="tf-label-bold">Your Name</label>
              <input className="tf-input" required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="tf-field">
              <label className="tf-label-bold">Email Address</label>
              <input className="tf-input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <button type="submit" className="tf-btn tf-btn-primary" disabled={submitting}>
              {submitting ? "Initializing..." : "Pay Now"}
            </button>
          </>
        )}
      </form>
    </div>
  );
}

export function PublicInvoicePage() {
  const { id } = useParams();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [payNaira, setPayNaira] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    publicApi
      .getPublicInvoice(id)
      .then((res) => {
        const inv = res.data;
        setInvoice(inv);
        const remaining = Math.max(0, (inv?.amount_due_minor || 0) - (inv?.amount_paid_minor || 0));
        setPayNaira(String(remaining / 100));
      })
      .catch((err) => setError(err.message || "Invoice not found."))
      .finally(() => setLoading(false));
  }, [id]);

  const handlePay = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await publicApi.payPublicInvoice(id, {
        amount_minor: nairaToKobo(payNaira),
      });
      setResult(res.data);
    } catch (err) {
      alert(err.message || "Payment failed.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="tf-v2-root" style={{ padding: 40, textAlign: "center" }}>Loading invoice...</div>;
  if (error) return <div className="tf-v2-root" style={{ padding: 40, textAlign: "center" }}>{error}</div>;

  const remainingMinor = Math.max(0, (invoice?.amount_due_minor || 0) - (invoice?.amount_paid_minor || 0));

  return (
    <div className="tf-v2-root" style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <form className="tf-card" style={{ width: "100%", maxWidth: 520 }} onSubmit={handlePay}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h1 className="tf-display">Invoice {invoice?.invoice_number || id.slice(0, 8)}</h1>
          <span className={`tf-chip ${invoice?.status === "paid" ? "tf-chip-success" : "tf-chip-warn"}`}>
            {invoice?.status}
          </span>
        </div>

        <p className="tf-label">Billed to {invoice?.customer_name || invoice?.customer_email}</p>

        <div className="tf-card-subtle">
          {(invoice?.items || invoice?.items_json || []).map((it, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between" }}>
              <span>{it.description} x {it.quantity}</span>
              <span className="tf-label-bold">{formatKobo((it.unit_price_minor || 0) * (it.quantity || 1), "NGN")}</span>
            </div>
          ))}
          <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 8 }}>
            <span className="tf-label">Paid so far</span>
            <span>{formatKobo(invoice?.amount_paid_minor || 0, "NGN")}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span className="tf-body-bold">Balance Due</span>
            <span className="tf-heading">{formatKobo(remainingMinor, "NGN")}</span>
          </div>
        </div>

        {result ? (
          <div className="tf-card-subtle">
            <span className="tf-body-bold">Payment initialized</span>
            {result.payment?.authorization_url && (
              <a href={result.payment.authorization_url} target="_blank" rel="noreferrer" className="tf-btn tf-btn-primary">
                Complete Payment on Paystack
              </a>
            )}
          </div>
        ) : remainingMinor > 0 ? (
          <>
            {invoice?.allow_partial_payment && (
              <div className="tf-field">
                <label className="tf-label-bold">Payment / Deposit Amount (₦)</label>
                <input className="tf-input" type="number" min="100" max={remainingMinor / 100} required value={payNaira} onChange={(e) => setPayNaira(e.target.value)} />
              </div>
            )}
            <button type="submit" className="tf-btn tf-btn-primary" disabled={submitting}>
              {submitting ? "Processing..." : `Pay ${formatKobo(nairaToKobo(payNaira), "NGN")}`}
            </button>
          </>
        ) : (
          <div className="tf-chip tf-chip-success">Invoice Fully Paid</div>
        )}
      </form>
    </div>
  );
}

export default PublicPaymentLink;
