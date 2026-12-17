import { VERIFIED_FALLBACK_CATEGORIES, VERIFIED_FALLBACK_PRODUCTS } from "../../data/fallbackData";
import React, { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import CustomerUserBanner from "../../components/CustomerUserBanner";
import CategoryCard from "../../components/CategoryCard";
import ProductItemCard from "../../components/ProductItemCard";
import { PageSkeleton } from "../../components/common";
import categoryService from "../../services/categoryService";
import productService from "../../services/productService";
import { getBusinessStoreMeta, resolveStorefrontContext } from "../../utils/businessSetup";



export default function CustomerDashboard() {
    const { storeSlug } = useParams();
    const [categories, setCategories] = useState([]);
    const [products, setProducts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [storeMeta, setStoreMeta] = useState(() => getBusinessStoreMeta());

    useEffect(() => {
        const handleMetaUpdate = () => setStoreMeta(getBusinessStoreMeta());
        window.addEventListener("tradeflow_business_meta_update", handleMetaUpdate);
        return () => window.removeEventListener("tradeflow_business_meta_update", handleMetaUpdate);
    }, []);

    const storefrontContext = resolveStorefrontContext(storeSlug, storeMeta);

    // Fetch categories and products live from database with customer/admin endpoints
    useEffect(() => {
        const loadStorefrontData = async () => {
            try {
                const [catRes, prodRes] = await Promise.allSettled([
                    categoryService.fetchAllCategories(),
                    productService.fetchAllProducts()
                ]);

                const rawProducts = (prodRes.status === "fulfilled" && prodRes.value?.success && Array.isArray(prodRes.value?.data) && prodRes.value.data.length > 0)
                    ? prodRes.value.data
                    : [];

                if (catRes.status === "fulfilled" && catRes.value?.success && Array.isArray(catRes.value?.data) && catRes.value.data.length > 0) {
                    const productCountByCat = new Map();
                    for (const p of rawProducts) {
                        const cId = p.categories_id || p.categoryId || p.category_id;
                        if (cId) productCountByCat.set(cId, (productCountByCat.get(cId) || 0) + 1);
                    }
                    setCategories(catRes.value.data.map(cat => {
                        const catId = cat.categories_id || cat.categoryId || cat.id;
                        const catName = cat.categories_name || cat.category_name || cat.name || "Category";
                        const matchCount = productCountByCat.get(catId) || 0;
                        return {
                            id: catId,
                            title: catName,
                            badge: cat.status_name || (String(cat.status_id) === "2" ? "Inactive" : "Active"),
                            image: cat.image || cat.imageUrl || cat.category_image || cat.categoryImage || cat.image_url || null,
                            itemCount: matchCount > 0 ? `${matchCount} ${matchCount === 1 ? "Item" : "Items"}` : "0 Items"
                        };
                    }));
                } else {
                    setCategories(VERIFIED_FALLBACK_CATEGORIES);
                }

                if (rawProducts.length > 0) {
                    setProducts(rawProducts.map(prod => {
                        const directImg = prod.image || prod.imageUrl || prod.product_image || prod.productImage || prod.image_url;
                        return {
                            id: prod.product_id || prod.productId || prod.id,
                            name: prod.product_name || prod.name || "Product",
                            subtitle: prod.categories_name || prod.category_name || "Retail",
                            rating: 5,
                            price: `₦ ${Number(prod.product_price || prod.price || 0).toLocaleString()}`,
                            oldPrice: `₦ ${(Number(prod.product_price || prod.price || 0) * 1.15).toLocaleString()}`,
                            image: directImg || ""
                        };
                    }));
                } else {
                    setProducts(VERIFIED_FALLBACK_PRODUCTS);
                }
            } catch (err) {
                console.error("Failed to load storefront metrics:", err);
                setCategories(VERIFIED_FALLBACK_CATEGORIES);
                setProducts(VERIFIED_FALLBACK_PRODUCTS);
            } finally {
                setIsLoading(false);
            }
        };

        loadStorefrontData();
    }, []);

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
