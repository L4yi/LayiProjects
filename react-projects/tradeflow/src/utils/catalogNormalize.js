import { VERIFIED_FALLBACK_CATEGORIES, VERIFIED_FALLBACK_PRODUCTS } from "../data/fallbackData.js";

/**
 * Normalize raw backend categories alongside product counts for storefront grids.
 */
export function normalizeCategoryList(rawCategories = [], rawProducts = []) {
    if (!Array.isArray(rawCategories) || rawCategories.length === 0) {
        return VERIFIED_FALLBACK_CATEGORIES;
    }

    const productCountByCat = new Map();
    if (Array.isArray(rawProducts)) {
        for (const p of rawProducts) {
            const cId = p.categories_id || p.categoryId || p.category_id;
            if (cId) {
                productCountByCat.set(cId, (productCountByCat.get(cId) || 0) + 1);
            }
        }
    }

    return rawCategories.map((cat) => {
        const catId = cat.categories_id || cat.categoryId || cat.id;
        const catName = cat.categories_name || cat.category_name || cat.name || "Category";
        const matchCount = productCountByCat.get(catId) || 0;
        return {
            id: catId,
            title: catName,
            badge: cat.status_name || (String(cat.status_id) === "2" ? "Inactive" : "Active"),
            image: cat.image || cat.imageUrl || cat.category_image || cat.categoryImage || cat.image_url || null,
            itemCount: matchCount > 0 ? `${matchCount} ${matchCount === 1 ? "Item" : "Items"}` : "0 Items",
        };
    });
}

/**
 * Normalize raw backend products into Customer Storefront ProductItemCard props.
 */
export function normalizeProductList(rawProducts = []) {
    if (!Array.isArray(rawProducts) || rawProducts.length === 0) {
        return VERIFIED_FALLBACK_PRODUCTS;
    }

    return rawProducts.map((prod) => {
        const directImg = prod.image || prod.imageUrl || prod.product_image || prod.productImage || prod.image_url;
        const priceNum = Number(prod.product_price || prod.price || 0);
        return {
            id: prod.product_id || prod.productId || prod.id,
            name: prod.product_name || prod.name || "Product",
            subtitle: prod.categories_name || prod.category_name || "Retail",
            rating: 5,
            price: `₦ ${priceNum.toLocaleString()}`,
            oldPrice: priceNum > 0 ? `₦ ${Math.round(priceNum * 1.15).toLocaleString()}` : "",
            image: directImg || "",
        };
    });
}
