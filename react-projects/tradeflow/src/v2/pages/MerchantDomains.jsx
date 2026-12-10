import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Globe, CheckCircle2, Trash2, RefreshCw } from "lucide-react";
import { settingsApi } from "../services/index.js";
import { useMerchant } from "../context/MerchantContext.jsx";

export default function MerchantDomains() {
  const { hasFeature, notify } = useMerchant();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [domainInput, setDomainInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [verifyingId, setVerifyingId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await settingsApi.listDomains();
      setData(res.data);
    } catch (err) {
      notify(err.message || "Failed to load domains.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!domainInput.trim()) return;
    setSubmitting(true);
    try {
      await settingsApi.addDomain(domainInput.trim().toLowerCase());
      setDomainInput("");
      notify("Custom domain added. Configure the DNS records below to verify.");
      load();
    } catch (err) {
      notify(err.message || "Could not add domain.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify = async (id) => {
    setVerifyingId(id);
    try {
      await settingsApi.verifyDomain(id);
      notify("Domain verified and active with SSL.");
      load();
    } catch (err) {
      notify(err.message || "DNS verification still propagating.", "error");
    } finally {
      setVerifyingId("");
    }
  };

  const handleDelete = async (id) => {
    try {
      await settingsApi.deleteDomain(id);
      notify("Domain removed.");
      load();
    } catch (err) {
      notify(err.message || "Failed to remove domain.", "error");
    }
  };

  const domains = data?.domains || [];

  return (
    <>
      <div className="tf-page-head">
        <div>
          <h1 className="tf-display">Domains</h1>
          <p className="tf-label" style={{ marginTop: 4 }}>Manage your free TradeFlow subdomain and connect custom branded domains.</p>
        </div>
      </div>

      <section className="tf-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Globe size={18} color="var(--tf-emerald)" />
            <div>
              <div className="tf-body-bold">{loading ? "..." : data?.subdomain}</div>
              <div className="tf-label">Default TradeFlow Subdomain</div>
            </div>
          </div>
          <span className="tf-chip tf-chip-success">Active & Primary</span>
        </div>
      </section>

      <form className="tf-card" onSubmit={handleAdd}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 className="tf-heading">Connect Custom Domain</h2>
          {!hasFeature("custom_domain") && <span className="tf-pro-tag">Pro or Boost</span>}
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <input
            className="tf-input"
            style={{ flex: "1 1 260px" }}
            placeholder="shop.yourbrand.com"
            value={domainInput}
            onChange={(e) => setDomainInput(e.target.value)}
          />
          <button type="submit" className="tf-btn tf-btn-primary" disabled={submitting}>
            {submitting ? "Adding..." : "Add Domain"}
          </button>
          {!hasFeature("custom_domain") && (
            <Link to="/dashboard/boosts" className="tf-btn tf-btn-secondary">
              Unlock Domain Boost
            </Link>
          )}
        </div>
      </form>

      {domains.length > 0 && (
        <section className="tf-card">
          <h2 className="tf-heading">Connected Custom Domains</h2>
          {domains.map((d) => (
            <div key={d.id} className="tf-card-subtle">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <div>
                  <div className="tf-body-bold">{d.domain}</div>
                  <div className="tf-label">
                    CNAME: {data?.cname_target || "shops.tradeflow.app"} | TXT: _tradeflow-verify={d.verify_token}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span className={`tf-chip ${d.ssl_status === "active" || d.status === "active" ? "tf-chip-success" : "tf-chip-warn"}`}>
                    {d.ssl_status || d.status || "pending"}
                  </span>
                  <button type="button" className="tf-btn tf-btn-secondary" disabled={verifyingId === d.id} onClick={() => handleVerify(d.id)}>
                    {d.ssl_status === "active" ? <CheckCircle2 size={14} /> : <RefreshCw size={14} />}
                    <span>{verifyingId === d.id ? "Checking..." : "Verify DNS"}</span>
                  </button>
                  <button type="button" className="tf-btn tf-btn-danger" style={{ padding: "8px" }} onClick={() => handleDelete(d.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
