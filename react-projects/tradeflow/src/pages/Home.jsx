import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BrandLogo } from "../components/common";
import CategoryCard from "../components/CategoryCard";
import ProductItemCard from "../components/ProductItemCard";
import { VERIFIED_FALLBACK_CATEGORIES, VERIFIED_FALLBACK_PRODUCTS } from "../data/fallbackData";
import { fetchNormalizedCatalog } from "../services/catalogService";
import "../assets/styles/landing.css";

const SHOPPER_FEATURES = [
    "Browse verified categories and live product inventory",
    "Save favorites to your wishlist and move items to cart in one tap",
    "Pay securely via wallet balance, bank transfer, or cash on delivery",
    "Follow six-step shipment milestones and download receipts",
];

const OPERATIONS_FEATURES = [
    "Open a store and publish your custom /s/store-name catalog link",
    "Organize retail categories, stock levels, and product pricing",
    "Customize storefront announcements, hero headlines, and contact details",
    "Fulfill customer orders and monitor verified transaction revenue",
];

export default function Home() {
    const navigate = useNavigate();
    const [searchQuery, setSearchQuery] = useState("");
    const [categories, setCategories] = useState(VERIFIED_FALLBACK_CATEGORIES);
    const [products, setProducts] = useState(VERIFIED_FALLBACK_PRODUCTS);

    useEffect(() => {
        let isMounted = true;
        fetchNormalizedCatalog().then(({ categories: nextCats, products: nextProds }) => {
            if (!isMounted) return;
            if (nextCats.length > 0) setCategories(nextCats);
            if (nextProds.length > 0) setProducts(nextProds);
        });
        return () => {
            isMounted = false;
        };
    }, []);

    const handleCatalogSearch = (e) => {
        e.preventDefault();
        const trimmed = searchQuery.trim();
        if (trimmed) {
            navigate(`/customer/products?search=${encodeURIComponent(trimmed)}`);
        } else {
            navigate("/customer/products");
        }
    };

    const heroProducts = products.slice(0, 2);
    const featuredCategories = categories.slice(0, 4);
    const featuredProducts = products.slice(0, 4);

    return (
        <div className="tf-landing">
            <header className="tf-landing-header">
                <div className="tf-landing-shell tf-landing-header-inner">
                    <div className="tf-landing-header-left">
                        <BrandLogo to="/" height={30} />

                        <nav className="tf-landing-nav" aria-label="Primary navigation">
                            <Link to="/customer/dashboard" className="header-pill-btn tf-pill-nav">
                                <i className="bi bi-shop"></i>
                                <span>Storefront</span>
                            </Link>
                            <Link to="/customer/categories" className="header-pill-btn tf-pill-nav">
                                <i className="bi bi-tags"></i>
                                <span>Categories</span>
                            </Link>
                            <Link to="/customer/track-order" className="header-pill-btn tf-pill-nav">
                                <i className="bi bi-truck"></i>
                                <span>Track Order</span>
                            </Link>
                        </nav>
                    </div>

                    <form className="header-search cust-search-bar tf-landing-search" onSubmit={handleCatalogSearch}>
                        <input
                            type="text"
                            className="search-input"
                            placeholder="Search products, brands and categories..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            aria-label="Search storefront products"
                        />
                        <button type="submit" className="search-submit-btn" title="Search catalog" aria-label="Search catalog">
                            <i className="bi bi-search search-icon"></i>
                        </button>
                    </form>

                    <div className="tf-landing-actions">
                        <Link to="/signin" className="tf-btn tf-btn-secondary">
                            Sign In
                        </Link>
                        <Link to="/business/signup" className="tf-btn tf-btn-primary">
                            Open a Store
                        </Link>
                    </div>
                </div>

                <div className="tf-landing-mobile-bar tf-landing-shell">
                    <form className="header-search cust-search-bar tf-landing-mobile-search" onSubmit={handleCatalogSearch}>
                        <input
                            type="text"
                            className="search-input"
                            placeholder="Search products and categories..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            aria-label="Search storefront products on mobile"
                        />
                        <button type="submit" className="search-submit-btn" title="Search catalog" aria-label="Search catalog">
                            <i className="bi bi-search search-icon"></i>
                        </button>
                    </form>
                    <nav className="tf-landing-mobile-nav" aria-label="Mobile navigation">
                        <Link to="/customer/dashboard" className="tf-landing-nav-link">
                            Storefront
                        </Link>
                        <Link to="/customer/categories" className="tf-landing-nav-link">
                            Categories
                        </Link>
                        <Link to="/customer/products" className="tf-landing-nav-link">
                            Products
                        </Link>
                        <Link to="/customer/track-order" className="tf-landing-nav-link">
                            Track Order
                        </Link>
                        <Link to="/customer/signup" className="tf-landing-nav-link">
                            Customer Sign Up
                        </Link>
                    </nav>
                </div>
            </header>

            <main className="tf-landing-main tf-landing-shell">
                {/* Hero Showcase Matching Customer Portal Panel Card Vibe */}
                <section className="customer-panel-card tf-hero-panel" aria-labelledby="tf-hero-heading">
                    <div className="tf-hero-grid">
                        <div className="tf-hero-copy">
                            <h1 id="tf-hero-heading" className="tf-hero-title">
                                Shop live retail inventory or launch your TradeFlow store.
                            </h1>
                            <p className="tf-hero-subtitle">
                                Explore curated product categories, save items to your wishlist, check out with wallet, bank transfer, or cash, and track deliveries across six live milestones.
                            </p>

                            <div className="tf-hero-cta-row">
                                <Link to="/customer/dashboard" className="tf-btn tf-btn-primary">
                                    <span>Explore Storefront</span>
                                    <i className="bi bi-arrow-right" aria-hidden="true"></i>
                                </Link>
                                <Link to="/business/signup" className="tf-btn tf-btn-secondary">
                                    <i className="bi bi-shop" aria-hidden="true"></i>
                                    <span>Open a Store</span>
                                </Link>
                                <Link to="/signin" className="tf-btn tf-btn-ghost">
                                    <span>Sign In</span>
                                </Link>
                            </div>

                            <ul className="tf-hero-highlights">
                                <li>
                                    <i className="bi bi-check-circle-fill" aria-hidden="true"></i>
                                    <span>Verified catalog synced directly with live inventory</span>
                                </li>
                                <li>
                                    <i className="bi bi-check-circle-fill" aria-hidden="true"></i>
                                    <span>Instant receipts &amp; six-step delivery tracking</span>
                                </li>
                            </ul>
                        </div>

                        <div className="tf-hero-showcase" aria-label="Featured live storefront picks">
                            <div className="tf-showcase-head">
                                <div className="tf-showcase-title-wrap">
                                    <span className="panel-accent-icon green-accent tf-showcase-icon">
                                        <i className="bi bi-bag-check-fill" aria-hidden="true"></i>
                                    </span>
                                    <div>
                                        <h2 className="tf-showcase-title">Live Storefront Preview</h2>
                                        <p className="tf-showcase-sub">Ready for instant checkout</p>
                                    </div>
                                </div>
                                <Link to="/customer/products" className="tf-showcase-link">
                                    <span>All Products</span>
                                    <i className="bi bi-chevron-right" aria-hidden="true"></i>
                                </Link>
                            </div>

                            <div className="tf-showcase-grid">
                                {heroProducts.map((prod) => (
                                    <ProductItemCard
                                        key={`hero-${prod.id}`}
                                        id={prod.id}
                                        name={prod.name}
                                        subtitle={prod.subtitle}
                                        rating={prod.rating}
                                        price={prod.price}
                                        oldPrice={prod.oldPrice}
                                        image={prod.image}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                {/* Shop by Category Section (Identical Customer Card Architecture) */}
                <section className="customer-panel-card" aria-labelledby="tf-categories-heading">
                    <div className="panel-card-header">
                        <div className="panel-title-group">
                            <div className="panel-accent-icon green-accent">
                                <i className="bi bi-grid-1x2-fill" aria-hidden="true"></i>
                            </div>
                            <div>
                                <h2 id="tf-categories-heading" className="panel-title">Shop by Category</h2>
                                <p className="panel-subtitle">
                                    Explore verified categories fetched directly from our catalog
                                </p>
                            </div>
                        </div>

                        <div className="panel-header-actions">
                            <Link to="/customer/categories" className="btn-view-all-categories green-btn">
                                <span>View All Categories</span>
                                <i className="bi bi-chevron-right" aria-hidden="true"></i>
                            </Link>
                        </div>
                    </div>

                    <div className="customer-categories-grid">
                        {featuredCategories.map((cat) => (
                            <CategoryCard
                                key={cat.id}
                                id={cat.id}
                                title={cat.title}
                                badge={cat.badge}
                                image={cat.image}
                                itemCount={cat.itemCount}
                            />
                        ))}
                    </div>
                </section>

                {/* Featured Storefront Products Section */}
                <section className="customer-panel-card" aria-labelledby="tf-products-heading">
                    <div className="panel-card-header">
                        <div className="panel-title-group">
                            <div className="panel-accent-icon green-accent">
                                <i className="bi bi-bag-heart-fill" aria-hidden="true"></i>
                            </div>
                            <div>
                                <h2 id="tf-products-heading" className="panel-title">Top Storefront Products</h2>
                                <p className="panel-subtitle">
                                    Save favorites to your wishlist or open any product to view details and buy
                                </p>
                            </div>
                        </div>

                        <div className="panel-header-actions">
                            <Link to="/customer/products" className="btn-view-all-categories green-btn">
                                <span>Shop All Products</span>
                                <i className="bi bi-chevron-right" aria-hidden="true"></i>
                            </Link>
                        </div>
                    </div>

                    <div className="customer-products-grid">
                        {featuredProducts.map((prod) => (
                            <ProductItemCard
                                key={prod.id}
                                id={prod.id}
                                name={prod.name}
                                subtitle={prod.subtitle}
                                rating={prod.rating}
                                price={prod.price}
                                oldPrice={prod.oldPrice}
                                image={prod.image}
                            />
                        ))}
                    </div>
                </section>

                {/* Customer Experience vs. Business Store Setup */}
                <section className="tf-cards-grid-2" aria-labelledby="tf-workspaces-heading">
                    <h2 id="tf-workspaces-heading" className="sr-only">
                        Customer Shopping and Merchant Store Tools
                    </h2>

                    <div className="customer-panel-card tf-role-card">
                        <div className="panel-card-header tf-role-card-header">
                            <div className="panel-title-group">
                                <div className="panel-accent-icon green-accent">
                                    <i className="bi bi-cart-check-fill" aria-hidden="true"></i>
                                </div>
                                <div>
                                    <h3 className="panel-title tf-role-card-title">For Shoppers</h3>
                                    <p className="panel-subtitle">Smooth storefront browsing to delivery</p>
                                </div>
                            </div>
                        </div>

                        <ul className="tf-feature-list">
                            {SHOPPER_FEATURES.map((feat) => (
                                <li key={feat}>
                                    <i className="bi bi-check-circle-fill" aria-hidden="true"></i>
                                    <span>{feat}</span>
                                </li>
                            ))}
                        </ul>

                        <div className="tf-role-card-actions">
                            <Link to="/customer/dashboard" className="btn-view-all-categories green-btn">
                                <span>Open Storefront</span>
                                <i className="bi bi-arrow-right" aria-hidden="true"></i>
                            </Link>
                            <Link to="/customer/signup" className="tf-card-link">
                                <span>Create Customer Account</span>
                            </Link>
                        </div>
                    </div>

                    <div className="customer-panel-card tf-role-card">
                        <div className="panel-card-header tf-role-card-header">
                            <div className="panel-title-group">
                                <div className="panel-accent-icon green-accent">
                                    <i className="bi bi-shop-window" aria-hidden="true"></i>
                                </div>
                                <div>
                                    <h3 className="panel-title tf-role-card-title">For Business Owners</h3>
                                    <p className="panel-subtitle">Launch your catalog &amp; fulfill orders</p>
                                </div>
                            </div>
                        </div>

                        <ul className="tf-feature-list">
                            {OPERATIONS_FEATURES.map((feat) => (
                                <li key={feat}>
                                    <i className="bi bi-check-circle-fill" aria-hidden="true"></i>
                                    <span>{feat}</span>
                                </li>
                            ))}
                        </ul>

                        <div className="tf-role-card-actions">
                            <Link to="/business/signup" className="btn-view-all-categories green-btn">
                                <span>Open a Store</span>
                                <i className="bi bi-arrow-right" aria-hidden="true"></i>
                            </Link>
                            <Link to="/signin" className="tf-card-link">
                                <span>Merchant Sign In</span>
                            </Link>
                        </div>
                    </div>
                </section>

                {/* Bottom Storefront & Merchant CTA */}
                <section className="tf-cta-banner" aria-labelledby="tf-cta-heading">
                    <div className="tf-cta-copy">
                        <h2 id="tf-cta-heading" className="tf-cta-title">
                            Ready to shop or launch your store on TradeFlow?
                        </h2>
                        <p className="tf-cta-subtitle">
                            Enter the customer storefront immediately or register your business to customize products, categories, and live fulfillment.
                        </p>
                    </div>
                    <div className="tf-cta-actions">
                        <Link to="/customer/dashboard" className="tf-btn tf-btn-light">
                            Explore Storefront
                        </Link>
                        <Link to="/business/signup" className="tf-btn tf-btn-outline-light">
                            Open a Store
                        </Link>
                    </div>
                </section>
            </main>

            <footer className="tf-landing-footer">
                <div className="tf-landing-shell tf-landing-footer-inner">
                    <BrandLogo to="/" height={24} />
                    <div className="tf-footer-links">
                        <Link to="/customer/dashboard">Storefront</Link>
                        <Link to="/customer/categories">Categories</Link>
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
