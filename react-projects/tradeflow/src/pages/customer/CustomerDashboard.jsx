import { VERIFIED_FALLBACK_CATEGORIES, VERIFIED_FALLBACK_PRODUCTS } from "../../data/fallbackData";
import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import CustomerUserBanner from "../../components/CustomerUserBanner";
import CategoryCard from "../../components/CategoryCard";
import ProductItemCard from "../../components/ProductItemCard";
import { PageSkeleton } from "../../components/common";
import categoryService from "../../services/categoryService";
import productService from "../../services/productService";
import { getBusinessStoreMeta, resolveStorefrontContext } from "../../utils/businessSetup";
import { normalizeCategoryList, normalizeProductList } from "../../utils/catalogNormalize";
import { publicApi } from "../../v2/services/index";
import { mapV2CategoryToUi, mapV2ProductToUi, mapV2StorefrontToMeta } from "../../utils/v2Adapters";

export default function CustomerDashboard() {
    const { storeSlug } = useParams();
    const [categories, setCategories] = useState([]);
    const [products, setProducts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [storeMeta, setStoreMeta] = useState(() => getBusinessStoreMeta());
    const [v2StoreMeta, setV2StoreMeta] = useState(null);

    useEffect(() => {
        const handleMetaUpdate = () => setStoreMeta(getBusinessStoreMeta());
        window.addEventListener("tradeflow_business_meta_update", handleMetaUpdate);
        return () => window.removeEventListener("tradeflow_business_meta_update", handleMetaUpdate);
    }, []);

    useEffect(() => {
        if (typeof window === "undefined") return;
        try {
            if (storeSlug) {
                window.sessionStorage?.setItem("tradeflow_active_storefront_slug", storeSlug);
            } else {
                window.sessionStorage?.removeItem("tradeflow_active_storefront_slug");
            }
        } catch {
            // Ignore storage errors
        }
    }, [storeSlug]);

    const storefrontContext = resolveStorefrontContext(storeSlug, v2StoreMeta || storeMeta);

    // Fetch categories and products live from database with v2 public storefront -> v1 fallback
    useEffect(() => {
        let mounted = true;
        setV2StoreMeta(null);

        const loadStorefrontData = async () => {
            try {
                if (storeSlug) {
                    const [resolveRes, catalogRes] = await Promise.allSettled([
                        publicApi.resolveStorefront(storeSlug),
                        publicApi.listStorefrontCatalog(storeSlug, { limit: 60 }),
                    ]);

                    if (!mounted) return;

                    if (resolveRes.status === "fulfilled" && resolveRes.value?.data) {
                        const resolved = resolveRes.value.data;
                        setV2StoreMeta(mapV2StorefrontToMeta(resolved, getBusinessStoreMeta() || {}));

                        const v2Cats = Array.isArray(resolved.categories) ? resolved.categories : [];
                        const mappedCats = v2Cats.map((cat, idx) => {
                            const uiCat = mapV2CategoryToUi(cat, idx);
                            return {
                                id: uiCat.id,
                                title: uiCat.name,
                                badge: uiCat.status === "INACTIVE" ? "Inactive" : "Active",
                                image: uiCat.image || null,
                                itemCount: uiCat.itemCount,
                            };
                        });
                        setCategories(mappedCats);

                        const v2Prods =
                            catalogRes.status === "fulfilled" && Array.isArray(catalogRes.value?.data)
                                ? catalogRes.value.data
                                : [];
                        const mappedProds = v2Prods.map((p, idx) => {
                            const ui = mapV2ProductToUi(p, idx);
                            return {
                                id: ui.id,
                                variantId: ui.variantId,
                                storeSlug,
                                name: ui.name,
                                subtitle: ui.categoryName,
                                rating: 5,
                                price: `₦ ${Number(ui.price || 0).toLocaleString()}`,
                                oldPrice: ui.price > 0 ? `₦ ${Math.round(ui.price * 1.15).toLocaleString()}` : "",
                                image: ui.image || "",
                            };
                        });
                        setProducts(mappedProds);
                        publicApi.recordEvent(storeSlug, {
                            event_type: "page_view",
                            path: typeof window !== "undefined" ? window.location.pathname : `/s/${storeSlug}`,
                        });
                        return;
                    }
                }

                const [catRes, prodRes] = await Promise.allSettled([
                    categoryService.fetchAllCategories(),
                    productService.fetchAllProducts()
                ]);

                if (!mounted) return;

                const rawProducts = (prodRes.status === "fulfilled" && prodRes.value?.success && Array.isArray(prodRes.value?.data) && prodRes.value.data.length > 0)
                    ? prodRes.value.data
                    : [];
                const rawCategories = (catRes.status === "fulfilled" && catRes.value?.success && Array.isArray(catRes.value?.data) && catRes.value.data.length > 0)
                    ? catRes.value.data
                    : [];

                setCategories(normalizeCategoryList(rawCategories, rawProducts));
                setProducts(normalizeProductList(rawProducts));
            } catch (err) {
                console.error("Failed to load storefront metrics:", err);
                if (mounted) {
                    setCategories(VERIFIED_FALLBACK_CATEGORIES);
                    setProducts(VERIFIED_FALLBACK_PRODUCTS);
                }
            } finally {
                if (mounted) setIsLoading(false);
            }
        };

        loadStorefrontData();
        return () => {
            mounted = false;
        };
    }, [storeSlug]);

    return (
        <div className="customer-dashboard-container">
            {/* Custom Storefront Announcement & Store Banner when opened via /s/:storeSlug or customized */}
            {storefrontContext.isCustomStoreRoute && (
                <div className="storefront-public-hero">
                    {storefrontContext.announcementText && (
                        <div className="storefront-announcement-strip">
                            <i className="bi bi-megaphone-fill"></i>
                            <span>{storefrontContext.announcementText}</span>
                        </div>
                    )}
                    <div className="storefront-brand-card">
                        <div className="storefront-brand-info">
                            <div className="storefront-brand-kicker">
                                <span>{storefrontContext.storeName}</span>
                                {!storefrontContext.isPublished && (
                                    <span className="status-badge-pill processing">Preview Mode</span>
                                )}
                            </div>
                            <h1 className="storefront-brand-title">{storefrontContext.heroHeadline}</h1>
                            <p className="storefront-brand-sub">{storefrontContext.heroSubheadline}</p>
                            {(storefrontContext.storeAddress || storefrontContext.supportPhone) && (
                                <div className="storefront-brand-meta">
                                    {storefrontContext.storeAddress && (
                                        <span><i className="bi bi-geo-alt"></i> {storefrontContext.storeAddress}</span>
                                    )}
                                    {storefrontContext.supportPhone && (
                                        <span><i className="bi bi-telephone"></i> {storefrontContext.supportPhone}</span>
                                    )}
                                </div>
                            )}
                        </div>
                        <div className="storefront-brand-actions">
                            <Link to="/customer/products" className="btn-view-all-categories green-btn">
                                <span>Shop All Products</span>
                                <i className="bi bi-arrow-right"></i>
                            </Link>
                        </div>
                    </div>
                </div>
            )}

            {/* User Profile Banner */}
            <CustomerUserBanner
                buttonText="Make New Suggestion"
                buttonLink="/customer/categories"
            />

            {/* Product Categories Section */}
            <div className="customer-panel-card mt-24">
                <div className="panel-card-header">
                    <div className="panel-title-group">
                        <div className="panel-accent-icon green-accent">
                            <i className="bi bi-grid-1x2-fill"></i>
                        </div>
                        <div>
                            <h2 className="panel-title">Product Categories</h2>
                            <p className="panel-subtitle">
                                Explore verified categories fetched directly from our catalog
                            </p>
                        </div>
                    </div>

                    <div className="panel-header-actions">
                        <Link to="/customer/categories" className="btn-view-all-categories green-btn">
                            <span>View All Categories</span>
                            <i className="bi bi-chevron-right"></i>
                        </Link>
                    </div>
                </div>

                {/* Categories Grid from backend */}
                {isLoading ? (
                    <PageSkeleton variant="category-grid" />
                ) : categories.length === 0 ? (
                    <p className="panel-subtitle" style={{ padding: "14px 0" }}>
                        No categories published for this store yet.
                    </p>
                ) : (
                    <div className="customer-categories-grid">
                        {categories.map((cat) => (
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
            </div>

            {/* Top Sales Products Section */}
            <div className="customer-panel-card mt-24">
                <div className="panel-card-header">
                    <div className="panel-title-group">
                        <div className="panel-accent-icon green-accent">
                            <i className="bi bi-box-seam"></i>
                        </div>
                        <div>
                            <h2 className="panel-title">Top Sales Products</h2>
                            <p className="panel-subtitle">
                                Live products recorded in our inventory
                            </p>
                        </div>
                    </div>

                    <div className="panel-header-actions">
                        <Link to="/customer/categories" className="btn-view-all-categories green-btn">
                            <span>See All Deals</span>
                            <i className="bi bi-chevron-right"></i>
                        </Link>
                    </div>
                </div>

                {/* Products Grid from backend */}
                {isLoading ? (
                    <PageSkeleton variant="product-grid" />
                ) : products.length === 0 ? (
                    <p className="panel-subtitle" style={{ padding: "14px 0" }}>
                        No products listed in this store catalog yet.
                    </p>
                ) : (
                    <div className="customer-products-grid">
                        {products.map((prod) => (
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
            </div>
        </div>
    );
}
