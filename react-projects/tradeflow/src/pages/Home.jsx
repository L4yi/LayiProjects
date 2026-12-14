import React from "react";
import { Link } from "react-router-dom";
import "../styles/v2-console.css";

const WORKFLOW_STEPS = [
    {
        step: "1",
        title: "Create business account and claim slug",
        detail: "Register once to provision your merchant console and public store link.",
    },
    {
        step: "2",
        title: "Add catalog and style your storefront",
        detail: "Upload physical or digital products, configure shipping rates, and publish your theme.",
    },
    {
        step: "3",
        title: "Accept orders and settle NUBAN payouts",
        detail: "Collect Paystack or bank transfer payments and track available balance in real time.",
    },
];

const CAPABILITIES = [
    {
        title: "Storefront and Catalog",
        detail: "Manage physical or digital products, variants, categories, and live theme presets from one catalog.",
    },
    {
        title: "Payments and NUBAN Payouts",
        detail: "Configure checkout fee-split rules, review bank transfer receipts, and withdraw to verified bank accounts.",
    },
    {
        title: "Payment Links and Invoices",
        detail: "Share direct checkout links, collect partial invoice deposits, and run discount campaigns for buyers.",
    },
];

export default function Home() {
    return (
        <div className="tf-v2-root">
            <header className="tf-landing-header">
                <Link to="/" className="tf-brand-mark">
                    <span className="tf-brand-square">TF</span>
                    <span className="tf-heading">TradeFlow</span>
                </Link>

                <nav style={{ display: "flex", alignItems: "center", gap: "10px" }} aria-label="Account Navigation">
                    <Link to="/login" className="tf-btn tf-btn-secondary">
                        Sign In
                    </Link>
                    <Link to="/register" className="tf-btn tf-btn-primary">
                        Create Store
                    </Link>
                </nav>
            </header>

            <main className="tf-landing-main">
                <section className="tf-landing-hero">
                    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                        <h1 className="tf-landing-title">
                            Your store, orders, and payouts in one console.
                        </h1>
                        <p className="tf-body" style={{ color: "var(--tf-muted)", maxWidth: "540px" }}>
                            Launch an online storefront for your business in minutes. Manage physical and digital products, accept Paystack or manual bank transfers, and withdraw directly to your NUBAN account.
                        </p>

                        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap", paddingTop: "6px" }}>
                            <Link to="/register" className="tf-btn tf-btn-primary" style={{ padding: "12px 20px" }}>
                                Create Your Online Store
                            </Link>
                            <Link to="/login" className="tf-btn tf-btn-secondary" style={{ padding: "12px 20px" }}>
                                Sign In to Console
                            </Link>
                        </div>
                    </div>

                    <div className="tf-landing-preview">
                        <div>
                            <h2 className="tf-heading" style={{ color: "#FFFFFF" }}>
                                Built for end-to-end store operations
                            </h2>
                            <p className="tf-label" style={{ color: "rgba(255,255,255,0.78)", marginTop: "4px" }}>
                                Go from merchant signup to live buyer checkout in three steps.
                            </p>
                        </div>

                        {WORKFLOW_STEPS.map((item) => (
                            <div key={item.step} className="tf-landing-step-row">
                                <span className="tf-landing-step-num">{item.step}</span>
                                <div>
                                    <div className="tf-body-bold" style={{ color: "#FFFFFF" }}>
                                        {item.title}
                                    </div>
                                    <div className="tf-label" style={{ color: "rgba(255,255,255,0.8)", marginTop: "2px" }}>
                                        {item.detail}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="tf-grid-3" aria-label="Platform Capabilities">
                    {CAPABILITIES.map((cap) => (
                        <div key={cap.title} className="tf-card">
                            <h3 className="tf-heading">{cap.title}</h3>
                            <p className="tf-body" style={{ color: "var(--tf-muted)" }}>
                                {cap.detail}
                            </p>
                        </div>
                    ))}
                </section>
            </main>

            <footer className="tf-landing-footer">
                <span className="tf-label">TradeFlow Commerce SaaS</span>
                <div style={{ display: "flex", gap: "16px" }}>
                    <Link to="/login" className="tf-label-bold" style={{ textDecoration: "none" }}>
                        Sign In
                    </Link>
                    <Link to="/register" className="tf-label-bold" style={{ textDecoration: "none", color: "var(--tf-forest)" }}>
                        Create Account
                    </Link>
                </div>
            </footer>
        </div>
    );
}
