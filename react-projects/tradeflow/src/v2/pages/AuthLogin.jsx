import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { authApi } from "../services/index.js";
import { useMerchant } from "../context/MerchantContext.jsx";
import "../../styles/v2-console.css";

export default function AuthLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const { completeAuth, notify } = useMerchant();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await authApi.login({ email: email.trim(), password });
      const { token, user, store, stores } = res.data || {};
      const active = store || stores?.[0];
      await completeAuth({ token, user, store: active });
      notify("Signed in to your merchant workspace.");
      const target = location.state?.from || "/dashboard";
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.message || "Invalid email or password.");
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
            Your store, orders, and payouts in one console.
          </h1>
          <p className="tf-body" style={{ color: "rgba(255,255,255,0.82)" }}>
            Manage physical and digital products, customize your live storefront, collect Paystack or bank transfer payments, and settle directly to your NUBAN account.
          </p>
        </div>

        <div className="tf-label" style={{ color: "rgba(255,255,255,0.72)" }}>
          TradeFlow Commerce SaaS v2
        </div>
      </div>

      <div className="tf-auth-panel">
        <form className="tf-auth-form-box" onSubmit={handleSubmit}>
          <div>
            <h2 className="tf-display">Welcome back</h2>
            <p className="tf-label" style={{ marginTop: 6 }}>
              Sign in to manage your TradeFlow store.
            </p>
          </div>

          {error && (
            <div className="tf-chip tf-chip-danger" style={{ padding: "10px 12px" }}>
              {error}
            </div>
          )}

          <div className="tf-field">
            <label className="tf-label-bold" htmlFor="tf-login-email">Email Address</label>
            <input
              id="tf-login-email"
              type="email"
              required
              className="tf-input"
              placeholder="you@store.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="tf-field">
            <label className="tf-label-bold" htmlFor="tf-login-password">Password</label>
            <input
              id="tf-login-password"
              type="password"
              required
              className="tf-input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="tf-btn tf-btn-primary" disabled={submitting} style={{ padding: "12px 16px" }}>
            {submitting ? "Signing in..." : "Sign In"}
          </button>

          <p className="tf-label">
            New merchant?{" "}
            <Link to="/register" className="tf-label-bold" style={{ color: "var(--tf-forest)", textDecoration: "none" }}>
              Create your online store
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
