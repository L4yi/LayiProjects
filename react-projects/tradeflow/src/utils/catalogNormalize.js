import { VERIFIED_FALLBACK_CATEGORIES, VERIFIED_FALLBACK_PRODUCTS } from "../data/fallbackData.js";

export function normalizeStorefrontCatalog(rawCategories = [], rawProducts = []) {
    const validProducts = Array.isArray(rawProducts) && rawProducts.length > 0 ? rawProducts : null;
    const validCategories = Array.isArray(rawCategories) && rawCategories.length > 0 ? rawCategories : null;

    let categories = VERIFIED_FALLBACK_CATEGORIES;
    if (validCategories) {
        const productCountByCat = new Map();
        for (const p of validProducts || []) {
            const cId = p.categories_id || p.categoryId || p.category_id;
            if (cId) productCountByCat.set(cId, (productCountByCat.get(cId) || 0) + 1);
        }
        categories = validCategories.map((cat) => {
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

    let products = VERIFIED_FALLBACK_PRODUCTS;
    if (validProducts) {
        products = validProducts.map((prod) => {
            const directImg = prod.image || prod.imageUrl || prod.product_image || prod.productImage || prod.image_url;
            const numPrice = Number(prod.product_price || prod.price || 0);
            return {
                id: prod.product_id || prod.productId || prod.id,
                name: prod.product_name || prod.name || "Product",
                subtitle: prod.categories_name || prod.category_name || "Retail",
                rating: 5,
                price: `₦ ${numPrice.toLocaleString()}`,
                oldPrice: `₦ ${(numPrice * 1.15).toLocaleString()}`,
                image: directImg || "",
            };
        });
    }

    return { categories, products };
}
