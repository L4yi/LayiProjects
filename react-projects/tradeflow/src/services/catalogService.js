import { VERIFIED_FALLBACK_CATEGORIES, VERIFIED_FALLBACK_PRODUCTS } from "../data/fallbackData";
import categoryService from "./categoryService";
import productService from "./productService";
import { normalizeStorefrontCatalog } from "../utils/catalogNormalize";

export async function fetchNormalizedCatalog() {
    try {
        const [catRes, prodRes] = await Promise.allSettled([
            categoryService.fetchAllCategories(),
            productService.fetchAllProducts(),
        ]);

        const rawCategories =
            catRes.status === "fulfilled" && catRes.value?.success && Array.isArray(catRes.value?.data)
                ? catRes.value.data
                : [];
        const rawProducts =
            prodRes.status === "fulfilled" && prodRes.value?.success && Array.isArray(prodRes.value?.data)
                ? prodRes.value.data
                : [];

        return normalizeStorefrontCatalog(rawCategories, rawProducts);
    } catch {
        return {
            categories: VERIFIED_FALLBACK_CATEGORIES,
            products: VERIFIED_FALLBACK_PRODUCTS,
        };
    }
}
