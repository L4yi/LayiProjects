import React, { useState, useEffect, useCallback } from "react";
import { Send, Users } from "lucide-react";
import { marketingApi } from "../services/index.js";
import { useMerchant } from "../context/MerchantContext.jsx";

export default function MerchantCampaigns() {
  const { notify } = useMerchant();
  const [credits, setCredits] = useState(0);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);

  const [segment, setSegment] = useState("all");
  const [subject, setSubject] = useState("");
  const [bodyHtml, setBodyHtml] = useState("");
  const [estimate, setEstimate] = useState(null);
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await marketingApi.listCampaigns();
      setCredits(res.data?.email_credits ?? 0);
      setCampaigns(res.data?.campaigns || []);
    } catch (err) {
      notify(err.message || "Failed to load campaigns.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleEstimate = async (seg = segment) => {
    try {
      const res = await marketingApi.estimateAudience({ segment: seg });
      setEstimate(res.data);
    } catch (err) {
      notify(err.message || "Estimate failed.", "error");
    }
  };

  useEffect(() => {
    handleEstimate(segment);
  }, [segment]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !bodyHtml.trim()) return;
    setSending(true);
    try {
      await marketingApi.createCampaign({
        segment,
        subject: subject.trim(),
        body_html: bodyHtml.trim(),
      });
      setSubject("");
      setBodyHtml("");
      notify("Email campaign queued and sent.");
      load();
    } catch (err) {
      notify(err.message || "Failed to send campaign.", "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <div className="tf-page-head">
        <div>
          <h1 className="tf-display">Email Campaigns</h1>
          <p className="tf-label" style={{ marginTop: 4 }}>Send segmented broadcasts to VIPs, repeat buyers, or all customers.</p>
        </div>
        <div className="tf-chip tf-chip-success">{credits} Email Credits Available</div>
      </div>

      <div className="tf-grid-split">
        <form className="tf-card" onSubmit={handleSend}>
          <h2 className="tf-heading">Compose Campaign</h2>
          <div className="tf-field">
            <label className="tf-label-bold">Audience Segment</label>
            <select className="tf-select" value={segment} onChange={(e) => setSegment(e.target.value)}>
              <option value="all">All Customers</option>
              <option value="vip">VIP Buyers (₦100k+)</option>
              <option value="repeat">Repeat Customers (2+ orders)</option>
              <option value="abandoned_cart">Recent Cart Abandoners</option>
            </select>
          </div>
          <div className="tf-field">
            <label className="tf-label-bold">Email Subject *</label>
            <input className="tf-input" required placeholder="New Weekend Drop is Live" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div className="tf-field">
            <label className="tf-label-bold">Message Body *</label>
            <textarea className="tf-textarea" rows={5} required placeholder="Write your offer, link to your storefront, and clear call to action..." value={bodyHtml} onChange={(e) => setBodyHtml(e.target.value)} />
          </div>
          <button type="submit" className="tf-btn tf-btn-primary" style={{ alignSelf: "flex-start" }} disabled={sending}>
            <Send size={15} />
            <span>{sending ? "Sending..." : "Send Campaign"}</span>
          </button>
        </form>

        <aside className="tf-card">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Users size={18} color="var(--tf-forest)" />
            <h2 className="tf-heading">Audience & Credit Summary</h2>
          </div>
          <div className="tf-card-subtle">
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span className="tf-label">Estimated Recipients</span>
              <span className="tf-label-bold">{estimate?.audience_count ?? estimate?.recipients_count ?? 0}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span className="tf-label">Credit Cost</span>
              <span className="tf-label-bold">{estimate?.credit_cost ?? estimate?.audience_count ?? 0} credits</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span className="tf-label">Remaining After Send</span>
              <span className="tf-label-bold">{Math.max(0, credits - (estimate?.credit_cost ?? 0))} credits</span>
            </div>
          </div>
        </aside>
      </div>

      <section className="tf-card">
        <h2 className="tf-heading">Campaign History</h2>
        {loading ? (
          <p className="tf-label">Loading campaigns...</p>
        ) : campaigns.length === 0 ? (
          <p className="tf-label">No campaigns sent yet.</p>
        ) : (
          <div className="tf-table-wrap">
            <table className="tf-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Segment</th>
                  <th>Recipients</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c) => (
                  <tr key={c.id}>
                    <td className="tf-label-bold">{c.subject}</td>
                    <td>{c.segment}</td>
                    <td>{c.recipients_count || 0}</td>
                    <td><span className="tf-chip tf-chip-success">{c.status}</span></td>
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
