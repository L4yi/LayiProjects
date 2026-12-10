import React, { useState, useEffect, useCallback } from "react";
import { Zap, Copy } from "lucide-react";
import { settingsApi, marketingApi } from "../services/index.js";
import { useMerchant } from "../context/MerchantContext.jsx";
import { formatKobo } from "../utils/money.js";

export function MerchantBoosts() {
  const { activeStore, refreshBootstrap, notify } = useMerchant();
  const currency = activeStore?.currency_code || "NGN";
  const [boosts, setBoosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activating, setActivating] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await settingsApi.listBoosts();
      setBoosts(res.data?.boosts || []);
    } catch (err) {
      notify(err.message || "Failed to load boosts.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleActivate = async (key) => {
    setActivating(key);
    try {
      await settingsApi.activateBoost(key);
      notify("Boost activated for 30 days.");
      await Promise.all([load(), refreshBootstrap()]);
    } catch (err) {
      notify(err.message || "Could not activate boost.", "error");
    } finally {
      setActivating("");
    }
  };

  return (
    <>
      <div className="tf-page-head">
        <div>
          <h1 className="tf-display">Boosts Marketplace</h1>
          <p className="tf-label" style={{ marginTop: 4 }}>Activate modular 30-day power-ups without changing your base plan.</p>
        </div>
      </div>

      {loading ? (
        <div className="tf-card"><p className="tf-label">Loading boosts...</p></div>
      ) : (
        <div className="tf-grid-3">
          {boosts.map((b) => (
            <section key={b.key} className="tf-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="tf-heading">{b.name}</span>
                {b.is_active && <span className="tf-chip tf-chip-success">Active</span>}
              </div>
              <p className="tf-label" style={{ flex: 1 }}>{b.description}</p>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
                <span className="tf-body-bold">{formatKobo(b.price_minor || 0, currency)} / 30d</span>
                <button
                  type="button"
                  className={`tf-btn ${b.is_active ? "tf-btn-secondary" : "tf-btn-primary"}`}
                  disabled={b.is_active || activating === b.key}
                  onClick={() => handleActivate(b.key)}
                >
                  <Zap size={14} />
                  <span>{b.is_active ? "Enabled" : activating === b.key ? "Activating..." : "Activate"}</span>
                </button>
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

export function MerchantReferrals() {
  const { activeStore, notify } = useMerchant();
  const currency = activeStore?.currency_code || "NGN";
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    marketingApi
      .getReferrals()
      .then((res) => setData(res.data))
      .catch((err) => notify(err.message || "Failed to load referrals.", "error"))
      .finally(() => setLoading(false));
  }, [notify]);

  const shareUrl = data?.referral_code
    ? `${window.location.origin}/register?ref=${data.referral_code}`
    : data?.share_url || "";

  const copyRef = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      notify("Referral link copied.");
    } catch {
      notify(shareUrl);
    }
  };

  return (
    <>
      <div className="tf-page-head">
        <div>
          <h1 className="tf-display">Refer & Earn</h1>
          <p className="tf-label" style={{ marginTop: 4 }}>
            Earn {data?.commission_rate_pct ?? 20}% of platform transaction fees for 12 months on every merchant you invite.
          </p>
        </div>
      </div>

      <section className="tf-grid-3">
        <div className="tf-card">
          <span className="tf-label">Referral Code</span>
          <span className="tf-display">{loading ? "..." : data?.referral_code || "N/A"}</span>
        </div>
        <div className="tf-card">
          <span className="tf-label">Merchants Referred</span>
          <span className="tf-display">{loading ? "..." : (data?.referred_stores || []).length}</span>
        </div>
        <div className="tf-card">
          <span className="tf-label">Commission Earned</span>
          <span className="tf-display">{loading ? "..." : formatKobo(data?.total_commission_earned_minor || 0, currency)}</span>
        </div>
      </section>

      <section className="tf-card">
        <h2 className="tf-heading">Your Invite Link</h2>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <input className="tf-input" readOnly value={shareUrl} style={{ flex: "1 1 280px" }} />
          <button type="button" className="tf-btn tf-btn-primary" onClick={copyRef}>
            <Copy size={15} />
            <span>Copy Link</span>
          </button>
        </div>
      </section>
    </>
  );
}

export default MerchantBoosts;
