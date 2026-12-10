import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { authApi } from "../services/index.js";
import { useMerchant } from "../context/MerchantContext.jsx";
import "../../styles/v2-console.css";

function toSlug(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export default function AuthRegister() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { completeAuth, notify } = useMerchant();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [storeName, setStoreName] = useState("");
  const [storeSlug, setStoreSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const referralCode = searchParams.get("ref") || "";

  const handleStoreNameChange = (val) => {
    setStoreName(val);
    if (!slugTouched) {
      setStoreSlug(toSlug(val));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const payload = {
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        store_name: storeName.trim(),
        store_slug: toSlug(storeSlug || storeName),
        password,
        ...(referralCode ? { referral_code: referralCode } : {}),
      };
      const res = await authApi.register(payload);
      const { token, user, store } = res.data || {};
      await completeAuth({ token, user, store });
      notify(`Store "${store?.name || storeName}" is live.`);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Could not create store account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="tf-v2-root tf-auth-shell">
      <div className="tf-auth-brand">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span className="tf-brand-square" style={{ background: "#FFFFFF", color: "#11372A" }}>
            TF
          </span>
          <span className="tf-heading" style={{ color: "#FFFFFF" }}>TradeFlow</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14, maxWidth: 440 }}>
          <h1 className="tf-display" style={{ color: "#FFFFFF" }}>
            Launch your storefront in under two minutes.
          </h1>
          <p className="tf-body" style={{ color: "rgba(255,255,255,0.82)" }}>
            Get an instant store URL, built-in Paystack and manual bank transfer checkout, automated inventory locking, payment links, and NUBAN wallet settlements.
          </p>
        </div>

        <div className="tf-label" style={{ color: "rgba(255,255,255,0.72)" }}>
          Free plan includes 10 products, live storefront, and AI theme setup.
        </div>
      </div>

      <div className="tf-auth-panel">
        <form className="tf-auth-form-box" onSubmit={handleSubmit}>
          <div>
            <h2 className="tf-display">Create your store</h2>
            <p className="tf-label" style={{ marginTop: 6 }}>
              Start selling online with your own TradeFlow merchant workspace.
            </p>
          </div>

          {error && (
            <div className="tf-chip tf-chip-danger" style={{ padding: "10px 12px" }}>
              {error}
            </div>
          )}

          <div className="tf-grid-2">
            <div className="tf-field">
              <label className="tf-label-bold" htmlFor="tf-reg-name">Full Name</label>
              <input
                id="tf-reg-name"
                required
                className="tf-input"
                placeholder="Amina Bello"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div className="tf-field">
              <label className="tf-label-bold" htmlFor="tf-reg-phone">Phone Number</label>
              <input
                id="tf-reg-phone"
                className="tf-input"
                placeholder="08012345678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="tf-field">
            <label className="tf-label-bold" htmlFor="tf-reg-email">Work Email</label>
            <input
              id="tf-reg-email"
              type="email"
              required
              className="tf-input"
              placeholder="amina@brand.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="tf-field">
            <label className="tf-label-bold" htmlFor="tf-reg-store">Store Name</label>
            <input
              id="tf-reg-store"
              required
              className="tf-input"
              placeholder="Lagos Linen Studio"
              value={storeName}
              onChange={(e) => handleStoreNameChange(e.target.value)}
            />
          </div>

          <div className="tf-field">
            <label className="tf-label-bold" htmlFor="tf-reg-slug">Storefront Link</label>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                id="tf-reg-slug"
                required
                className="tf-input"
                placeholder="lagos-linen"
                value={storeSlug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setStoreSlug(toSlug(e.target.value));
                }}
              />
              <span className="tf-label" style={{ whiteSpace: "nowrap" }}>.tradeflow.app</span>
            </div>
          </div>

          <div className="tf-field">
            <label className="tf-label-bold" htmlFor="tf-reg-password">Password</label>
            <input
              id="tf-reg-password"
              type="password"
              required
              minLength={6}
              className="tf-input"
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="tf-btn tf-btn-primary" disabled={submitting} style={{ padding: "12px 16px" }}>
            {submitting ? "Creating store..." : "Launch Store"}
          </button>

          <p className="tf-label">
            Already have a store?{" "}
            <Link to="/login" className="tf-label-bold" style={{ color: "var(--tf-forest)", textDecoration: "none" }}>
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
