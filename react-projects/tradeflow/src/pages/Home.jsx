import { Link } from "react-router-dom";
import { BrandLogo } from "../components/common";
import "../assets/styles/landing.css";

const WORKFLOW_STEPS = [
    {
        step: "01",
        title: "Unified account access",
        description:
            "Sign in from a single portal. Verified staff accounts load the operations workspace, and shopper accounts enter the storefront.",
        ctaLabel: "Go to Sign In",
        to: "/signin",
    },
    {
        step: "02",
        title: "Live catalog and checkout",
        description:
            "Browse active categories, save products to your wishlist, manage delivery addresses, and check out by wallet, bank transfer, or cash.",
        ctaLabel: "Browse Storefront",
        to: "/customer/dashboard",
    },
    {
        step: "03",
        title: "Milestone order tracking",
        description:
            "Follow six-step fulfillment progress by order reference, download order receipts, or submit support tickets anytime.",
        ctaLabel: "Track an Order",
        to: "/customer/track-order",
    },
];

const PREVIEW_OPERATIONS = [
    {
        title: "Product Catalog & Categories",
        detail: "Live inventory items organized by active retail categories",
        status: "Synced",
    },
    {
        title: "Cart, Wishlist & Saved Addresses",
        detail: "One-click wishlist-to-cart actions and verified delivery details",
        status: "Ready",
    },
    {
        title: "Receipts & Shipment Milestones",
        detail: "Instant order tracking and downloadable transaction history",
        status: "Active",
    },
];

const SHOPPER_FEATURES = [
    "Browse verified categories and product inventory",
    "Sync cart items, wishlist favorites, and saved addresses",
    "Pay with wallet balance, bank transfer, or cash on delivery",
    "Track active orders across six delivery milestones",
];

const OPERATIONS_FEATURES = [
    "Manage product catalog, pricing, and category status",
    "Review and fulfill incoming customer orders cleanly",
    "Monitor verified transactions, revenue totals, and reports",
    "Control team permissions with role-based route guards",
];

export default function Home() {
    return (
        <div className="tf-landing">
            <header className="tf-landing-header">
                <div className="tf-landing-shell tf-landing-header-inner">
                    <BrandLogo to="/" height={30} />

                    <nav className="tf-landing-nav" aria-label="Primary navigation">
                        <Link to="/customer/dashboard" className="tf-landing-nav-link">
                            Storefront
                        </Link>
                        <Link to="/customer/categories" className="tf-landing-nav-link">
                            Categories
                        </Link>
                        <Link to="/customer/track-order" className="tf-landing-nav-link">
                            Track Order
                        </Link>
                    </nav>

                    <div className="tf-landing-actions">
                        <Link to="/signin" className="tf-btn tf-btn-secondary">
                            Sign In
                        </Link>
                        <Link to="/business/signup" className="tf-btn tf-btn-primary">
                            Open a Store
                        </Link>
                    </div>
                </div>
                <nav className="tf-landing-mobile-nav tf-landing-shell" aria-label="Mobile navigation">
                    <Link to="/customer/dashboard" className="tf-landing-nav-link">
                        Storefront
                    </Link>
                    <Link to="/customer/categories" className="tf-landing-nav-link">
                        Categories
                    </Link>
                    <Link to="/customer/track-order" className="tf-landing-nav-link">
                        Track Order
                    </Link>
                    <Link to="/customer/signup" className="tf-landing-nav-link">
                        Customer Sign Up
                    </Link>
                </nav>
            </header>

            <main className="tf-landing-main tf-landing-shell">
                <section className="tf-hero-grid" aria-labelledby="tf-hero-heading">
                    <div className="tf-hero-copy">
                        <h1 id="tf-hero-heading" className="tf-hero-title">
                            Manage inventory, storefront shopping, and live order fulfillment in one workspace.
                        </h1>
                        <p className="tf-hero-subtitle">
                            TradeFlow connects retail catalog management, customer checkout, shipment tracking, and financial records with unified role-verified access.
                        </p>
                        <div className="tf-hero-cta-row">
                            <Link to="/business/signup" className="tf-btn tf-btn-primary">
                                Open a Store
                            </Link>
                            <Link to="/customer/dashboard" className="tf-btn tf-btn-secondary">
                                Explore Storefront
                            </Link>
                            <Link to="/signin" className="tf-btn tf-btn-secondary">
                                Sign In
                            </Link>
                        </div>
                    </div>

                    <div className="tf-preview-card" aria-label="TradeFlow platform summary">
                        <div className="tf-preview-header">
                            <span className="tf-preview-title">TradeFlow Platform Modules</span>
                            <span className="tf-live-status">
                                <span className="tf-live-dot" aria-hidden="true"></span>
                                Online
                            </span>
                        </div>
                        <div className="tf-preview-rows">
                            {PREVIEW_OPERATIONS.map((item) => (
                                <div key={item.title} className="tf-preview-row">
                                    <div>
                                        <div className="tf-preview-row-title">{item.title}</div>
                                        <div className="tf-preview-row-desc">{item.detail}</div>
                                    </div>
                                    <span className="tf-preview-tag">{item.status}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <section aria-labelledby="tf-workflow-heading">
                    <div className="tf-section-head">
                        <h2 id="tf-workflow-heading" className="tf-section-title">
                            How TradeFlow works
                        </h2>
                        <p className="tf-section-subtitle">
                            Built around direct API-backed inventory, customer checkout, and order verification.
                        </p>
                    </div>

                    <div className="tf-cards-grid-3">
                        {WORKFLOW_STEPS.map((item) => (
                            <article key={item.step} className="tf-surface-card">
                                <span className="tf-card-kicker">Step {item.step}</span>
                                <h3 className="tf-card-title">{item.title}</h3>
                                <p className="tf-card-body">{item.description}</p>
                                <Link to={item.to} className="tf-card-link">
                                    <span>{item.ctaLabel}</span>
                                    <i className="bi bi-arrow-right" aria-hidden="true"></i>
                                </Link>
                            </article>
                        ))}
                    </div>
                </section>

                <section aria-labelledby="tf-workspaces-heading">
                    <div className="tf-section-head">
                        <h2 id="tf-workspaces-heading" className="tf-section-title">
                            Built for customers and operations teams
                        </h2>
                        <p className="tf-section-subtitle">
                            Each account routes to its tailored interface after sign-in verification.
                        </p>
                    </div>

                    <div className="tf-cards-grid-2">
                        <div className="tf-surface-card">
                            <h3 className="tf-card-title">Customer Storefront</h3>
                            <p className="tf-card-body">
                                Everything shoppers need from catalog discovery to post-purchase delivery tracking.
                            </p>
                            <ul className="tf-feature-list">
                                {SHOPPER_FEATURES.map((feat) => (
                                    <li key={feat}>
                                        <i className="bi bi-check-circle-fill" aria-hidden="true"></i>
                                        <span>{feat}</span>
                                    </li>
                                ))}
                            </ul>
                            <Link to="/customer/products" className="tf-card-link">
                                <span>Open Catalog</span>
                                <i className="bi bi-arrow-right" aria-hidden="true"></i>
                            </Link>
                        </div>

                        <div className="tf-surface-card">
                            <h3 className="tf-card-title">Operations Workspace</h3>
                            <p className="tf-card-body">
                                Centralized management tools for authorized staff and store administrators.
                            </p>
                            <ul className="tf-feature-list">
                                {OPERATIONS_FEATURES.map((feat) => (
                                    <li key={feat}>
                                        <i className="bi bi-check-circle-fill" aria-hidden="true"></i>
                                        <span>{feat}</span>
                                    </li>
                                ))}
                            </ul>
                            <Link to="/business/signup" className="tf-card-link">
                                <span>Open a Store</span>
                                <i className="bi bi-arrow-right" aria-hidden="true"></i>
                            </Link>
                        </div>
                    </div>
                </section>

                <section className="tf-cta-banner" aria-labelledby="tf-cta-heading">
                    <div className="tf-cta-copy">
                        <h2 id="tf-cta-heading" className="tf-cta-title">
                            Ready to start using TradeFlow?
                        </h2>
                        <p className="tf-cta-subtitle">
                            Create a customer account to shop live products and track deliveries, or sign in with your existing credentials.
                        </p>
                    </div>
                    <div className="tf-cta-actions">
                        <Link to="/business/signup" className="tf-btn tf-btn-light">
                            Open a Store
                        </Link>
                        <Link to="/customer/signup" className="tf-btn tf-btn-outline-light">
                            Shop as Customer
                        </Link>
                    </div>
                </section>
            </main>

            <footer className="tf-landing-footer">
                <div className="tf-landing-shell tf-landing-footer-inner">
                    <BrandLogo to="/" height={24} />
                    <div className="tf-footer-links">
                        <Link to="/customer/dashboard">Storefront</Link>
                        <Link to="/customer/track-order">Track Order</Link>
                        <Link to="/customer/support">Help &amp; Support</Link>
                        <Link to="/signin">Sign In</Link>
                    </div>
                    <span className="tf-footer-copy">TradeFlow Commerce Platform</span>
                </div>
            </footer>
        </div>
    );
}
