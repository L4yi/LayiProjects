import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BrandLogo, PageSkeleton } from "../components/common";
import CategoryCard from "../components/CategoryCard";
import ProductItemCard from "../components/ProductItemCard";
import categoryService from "../services/categoryService";
import productService from "../services/productService";
import { normalizeCategoryList, normalizeProductList } from "../utils/catalogNormalize";
import { getCartCount } from "../utils/cart";
import { getSessionUser } from "../utils/session";
import "../assets/styles/landing.css";

const SHOPPER_FEATURES = [
    "Browse verified categories and real-time stock counts",
    "Sync cart items, wishlist favorites, and saved addresses",
    "Pay with wallet balance, bank transfer, or cash on delivery",
    "Follow six-step delivery milestones and order receipts",
];

const MERCHANT_FEATURES = [
    "Manage product inventory, pricing, and active categories",
    "Track fulfillment and payment status per customer order",
    "Customize your shareable storefront page and announcement bar",
    "Access unified role-verified tools from one sign-in portal",
];

export default function Home() {
    const navigate = useNavigate();
    const [categories, setCategories] = useState([]);
    const [products, setProducts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [catalogSearch, setCatalogSearch] = useState("");
    const [orderRef, setOrderRef] = useState("");
    const [cartCount, setCartCount] = useState(() => getCartCount());
    const [featuredImgFailed, setFeaturedImgFailed] = useState(false);

    const sessionUser = getSessionUser();
    const isSignedIn = Boolean(sessionUser?.isAuthenticated);

    useEffect(() => {
        const handleCartSync = () => setCartCount(getCartCount());
        window.addEventListener("tradeflow_cart_update", handleCartSync);
        return () => window.removeEventListener("tradeflow_cart_update", handleCartSync);
    }, []);

    useEffect(() => {
        let isMounted = true;

        const loadPublicStorefront = async () => {
            try {
                const [catRes, prodRes] = await Promise.allSettled([
                    categoryService.fetchAllCategories(),
                    productService.fetchAllProducts(),
                ]);

                if (!isMounted) return;

                const rawProducts =
                    prodRes.status === "fulfilled" &&
                    prodRes.value?.success &&
                    Array.isArray(prodRes.value?.data) &&
                    prodRes.value.data.length > 0
                        ? prodRes.value.data
                        : [];

                const rawCategories =
                    catRes.status === "fulfilled" &&
                    catRes.value?.success &&
                    Array.isArray(catRes.value?.data) &&
                    catRes.value.data.length > 0
                        ? catRes.value.data
                        : [];

                setCategories(normalizeCategoryList(rawCategories, rawProducts));
                setProducts(normalizeProductList(rawProducts));
            } catch {
                if (isMounted) {
                    setCategories(normalizeCategoryList());
                    setProducts(normalizeProductList());
                }
            } finally {
                if (isMounted) setIsLoading(false);
            }
        };

        loadPublicStorefront();
        return () => {
            isMounted = false;
        };
    }, []);

    const handleCatalogSearch = (e) => {
        e.preventDefault();
        const term = catalogSearch.trim();
        if (term) {
            navigate(`/customer/products?search=${encodeURIComponent(term)}`);
        } else {
            navigate("/customer/products");
        }
    };

    const handleTrackSubmit = (e) => {
        e.preventDefault();
        const term = orderRef.trim();
        if (term) {
            navigate(`/customer/track-order?orderId=${encodeURIComponent(term)}`);
        } else {
            navigate("/customer/track-order");
        }
    };

    const spotlightProduct = products[0] || null;
    const featuredCategories = categories.slice(0, 4);
    const featuredProducts = products.slice(0, 8);

    return (
        <div className="tf-landing customer-portal-section">
            <header className="tf-landing-header">
                <div className="tf-landing-shell tf-landing-header-inner">
                    <div className="tf-header-brand-group">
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
                    </div>

                    <form className="tf-landing-search" onSubmit={handleCatalogSearch}>
                        <input
                            type="text"
                            className="tf-landing-search-input"
                            placeholder="Search products, brands and categories..."
                            value={catalogSearch}
                            onChange={(e) => setCatalogSearch(e.target.value)}
                            aria-label="Search storefront products"
                        />
                        <button type="submit" className="tf-landing-search-btn" aria-label="Search catalog">
                            <i className="bi bi-search" aria-hidden="true"></i>
                        </button>
                    </form>

                    <div className="tf-landing-actions">
                        <Link to="/customer/cart" className="tf-header-cart-link" aria-label="Shopping Cart">
                            <i className="bi bi-cart3" aria-hidden="true"></i>
                            {cartCount > 0 && <span className="tf-header-cart-badge">{cartCount}</span>}
                        </Link>
                        <Link to="/signin" className="tf-btn tf-btn-secondary">
                            {isSignedIn ? "Workspace" : "Sign In"}
                        </Link>
                        <Link to="/business/signup" className="tf-btn tf-btn-primary">
                            Open a Store
                        </Link>
                    </div>
                </div>

                <div className="tf-landing-mobile-bar tf-landing-shell">
                    <form className="tf-landing-mobile-search" onSubmit={handleCatalogSearch}>
                        <input
                            type="text"
                            className="tf-landing-search-input"
                            placeholder="Search catalog products..."
                            value={catalogSearch}
                            onChange={(e) => setCatalogSearch(e.target.value)}
                            aria-label="Search storefront products"
                        />
                        <button type="submit" className="tf-landing-search-btn" aria-label="Search catalog">
                            <i className="bi bi-search" aria-hidden="true"></i>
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
                        <Link to="/customer/cart" className="tf-landing-nav-link">
                            Cart{cartCount > 0 ? ` (${cartCount})` : ""}
                        </Link>
                        <Link to="/customer/signup" className="tf-landing-nav-link">
                            Customer Sign Up
                        </Link>
                    </nav>
                </div>
            </header>

            <main className="tf-landing-main tf-landing-shell">
                {/* Customer-Matched Storefront Hero Panel */}
                <section className="customer-panel-card tf-hero-panel" aria-labelledby="tf-hero-heading">
                    <div className="tf-hero-grid">
                        <div className="tf-hero-copy">
                            <span className="tf-hero-kicker">TradeFlow Retail &amp; Storefront Workspace</span>
                            <h1 id="tf-hero-heading" className="tf-hero-title">
                                Shop verified catalog inventory or open your own storefront.
                            </h1>
                            <p className="tf-hero-subtitle">
                                Browse live product categories, save favorites to your wishlist, track delivery milestones, or run your store inventory from one workspace.
                            </p>
                            <div className="tf-hero-cta-row">
                                <Link to="/customer/dashboard" className="tf-btn tf-btn-primary">
                                    <span>Explore Storefront</span>
                                    <i className="bi bi-arrow-right" aria-hidden="true"></i>
                                </Link>
                                <Link to="/business/signup" className="tf-btn tf-btn-secondary">
                                    Open a Store
                                </Link>
                                <Link to="/customer/signup" className="tf-btn tf-btn-secondary">
                                    Create Shopper Account
                                </Link>
                            </div>

                            <form className="tf-track-inline-box" onSubmit={handleTrackSubmit}>
                                <div className="tf-track-inline-input-wrap">
                                    <i className="bi bi-truck" aria-hidden="true"></i>
                                    <input
                                        type="text"
                                        value={orderRef}
                                        onChange={(e) => setOrderRef(e.target.value)}
                                        placeholder="Track order by ID (e.g. ORD20261111143445)"
                                        aria-label="Order reference number"
                                    />
                                </div>
                                <button type="submit" className="tf-btn tf-btn-secondary tf-track-btn">
                                    Track Order
                                </button>
                            </form>
                        </div>

                        <div className="tf-hero-spotlight" aria-label="Featured Storefront Item">
                            {spotlightProduct ? (
                                <div className="tf-spotlight-card">
                                    <div className="tf-spotlight-top">
                                        <span className="tf-spotlight-label">Featured Storefront Item</span>
                                        <span className="tf-spotlight-cat">{spotlightProduct.subtitle}</span>
                                    </div>
                                    <Link to={`/customer/product/${spotlightProduct.id}`} className="tf-spotlight-media">
                                        {spotlightProduct.image && !featuredImgFailed ? (
                                            <img
                                                src={spotlightProduct.image}
                                                alt={spotlightProduct.name}
                                                onError={() => setFeaturedImgFailed(true)}
                                            />
                                        ) : (
                                            <div className="tf-spotlight-placeholder">
                                                <i className="bi bi-box-seam" aria-hidden="true"></i>
                                            </div>
                                        )}
                                    </Link>
                                    <div className="tf-spotlight-body">
                                        <h2 className="tf-spotlight-name">{spotlightProduct.name}</h2>
                                        <div className="tf-spotlight-pricing">
                                            <span className="current-price">{spotlightProduct.price}</span>
                                            {spotlightProduct.oldPrice && (
                                                <span className="old-price">{spotlightProduct.oldPrice}</span>
                                            )}
                                        </div>
                                        <Link
                                            to={`/customer/product/${spotlightProduct.id}`}
                                            className="btn-view-details"
                                        >
                                            View Details
                                        </Link>
                                    </div>
                                </div>
                            ) : (
                                <PageSkeleton variant="card" />
                            )}
                        </div>
                    </div>
                </section>

                {/* Live Product Categories Panel (matches CustomerDashboard) */}
                <section className="customer-panel-card" aria-labelledby="tf-categories-heading">
                    <div className="panel-card-header">
                        <div className="panel-title-group">
                            <div className="panel-accent-icon green-accent">
                                <i className="bi bi-grid-1x2-fill" aria-hidden="true"></i>
                            </div>
                            <div>
                                <h2 id="tf-categories-heading" className="panel-title">
                                    Product Categories
                                </h2>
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

                    {isLoading ? (
                        <PageSkeleton variant="category-grid" />
                    ) : (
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
                    )}
                </section>

                {/* Live Top Sales Products Panel (matches CustomerDashboard) */}
                <section className="customer-panel-card" aria-labelledby="tf-products-heading">
                    <div className="panel-card-header">
                        <div className="panel-title-group">
                            <div className="panel-accent-icon green-accent">
                                <i className="bi bi-box-seam" aria-hidden="true"></i>
                            </div>
                            <div>
                                <h2 id="tf-products-heading" className="panel-title">
                                    Top Sales Products
                                </h2>
                                <p className="panel-subtitle">
                                    Live products ready for wishlist, cart, and verified checkout
                                </p>
                            </div>
                        </div>
                        <div className="panel-header-actions">
                            <Link to="/customer/products" className="btn-view-all-categories green-btn">
                                <span>Browse Full Catalog</span>
                                <i className="bi bi-chevron-right" aria-hidden="true"></i>
                            </Link>
                        </div>
                    </div>

                    {isLoading ? (
                        <PageSkeleton variant="product-grid" />
                    ) : (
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
                    )}
                </section>

                {/* Customer & Merchant Workspaces */}
                <section className="customer-panel-card" aria-labelledby="tf-workspaces-heading">
                    <div className="panel-card-header">
                        <div className="panel-title-group">
                            <div className="panel-accent-icon green-accent">
                                <i className="bi bi-shop" aria-hidden="true"></i>
                            </div>
                            <div>
                                <h2 id="tf-workspaces-heading" className="panel-title">
                                    Built for Shoppers and Store Owners
                                </h2>
                                <p className="panel-subtitle">
                                    Unified sign-in routes each account straight to the right workspace
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="tf-cards-grid-2">
                        <div className="tf-pathway-card">
                            <h3 className="tf-card-title">Customer Storefront</h3>
                            <p className="tf-card-body">
                                Everything shoppers need from catalog browsing to six-step delivery tracking.
                            </p>
                            <ul className="tf-feature-list">
                                {SHOPPER_FEATURES.map((feat) => (
                                    <li key={feat}>
                                        <i className="bi bi-check-circle-fill" aria-hidden="true"></i>
                                        <span>{feat}</span>
                                    </li>
                                ))}
                            </ul>
                            <div className="tf-pathway-actions">
                                <Link to="/customer/dashboard" className="tf-btn tf-btn-primary">
                                    Enter Storefront
                                </Link>
                                <Link to="/customer/signup" className="tf-btn tf-btn-secondary">
                                    Customer Sign Up
                                </Link>
                            </div>
                        </div>

                        <div className="tf-pathway-card">
                            <h3 className="tf-card-title">Merchant Workspace</h3>
                            <p className="tf-card-body">
                                Launch a store, organize product stock, fulfill orders, and customize your storefront URL.
                            </p>
                            <ul className="tf-feature-list">
                                {MERCHANT_FEATURES.map((feat) => (
                                    <li key={feat}>
                                        <i className="bi bi-check-circle-fill" aria-hidden="true"></i>
                                        <span>{feat}</span>
                                    </li>
                                ))}
                            </ul>
                            <div className="tf-pathway-actions">
                                <Link to="/business/signup" className="tf-btn tf-btn-primary">
                                    Open a Store
                                </Link>
                                <Link to="/signin" className="tf-btn tf-btn-secondary">
                                    Sign In
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Bottom Storefront / Merchant Callout */}
                <section className="tf-cta-banner" aria-labelledby="tf-cta-heading">
                    <div className="tf-cta-copy">
                        <h2 id="tf-cta-heading" className="tf-cta-title">
                            Ready to shop or launch your store?
                        </h2>
                        <p className="tf-cta-subtitle">
                            Open your merchant workspace in two quick steps, or create a shopper account to save favorites and track deliveries.
                        </p>
                    </div>
                    <div className="tf-cta-actions">
                        <Link to="/business/signup" className="tf-btn tf-btn-light">
                            Open a Store
                        </Link>
                        <Link to="/customer/dashboard" className="tf-btn tf-btn-outline-light">
                            Browse Storefront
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
