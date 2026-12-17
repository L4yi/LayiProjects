import {
    BUSINESS_META_KEY,
    readStoredStoreMeta,
    getStoredStorefrontPath,
    markStorefrontPreviewed,
} from "./storefrontPreview.js";

const CHECKLIST_DISMISSED_KEY = "tradeflow_checklist_dismissed";

export const SELLING_CHANNELS = [
    { id: "online", label: "Online Storefront" },
    { id: "instore", label: "In-Store Sales" },
    { id: "digital", label: "Digital Catalog" },
];

export function toStoreSlug(value = "") {
    const slug = String(value || "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 48);
    return slug || "my-store";
}

export function formatStoreSlugTitle(slug = "") {
    const clean = String(slug || "").trim().replace(/-/g, " ");
    if (!clean) return "TradeFlow Store";
    return clean.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export { getStoredStorefrontPath, markStorefrontPreviewed };

export function getBusinessStoreMeta() {
    return readStoredStoreMeta();
}

export function saveBusinessStoreMeta(meta = {}) {
    if (typeof window === "undefined" || !meta) return meta;
    try {
        const existing = getBusinessStoreMeta() || {};
        const storeName = String(meta.storeName ?? existing.storeName ?? "TradeFlow Store").trim() || "TradeFlow Store";
        const storeSlug = toStoreSlug(meta.storeSlug || existing.storeSlug || storeName);
        const next = {
            ...existing,
            ...meta,
            storeName,
            storeSlug,
            announcementText: String(meta.announcementText ?? existing.announcementText ?? "").trim(),
            heroHeadline: String(meta.heroHeadline ?? existing.heroHeadline ?? "").trim(),
            heroSubheadline: String(meta.heroSubheadline ?? existing.heroSubheadline ?? "").trim(),
            supportPhone: String(meta.supportPhone ?? existing.supportPhone ?? "").trim(),
            storeAddress: String(meta.storeAddress ?? existing.storeAddress ?? "").trim(),
            isPublished: meta.isPublished !== undefined
                ? Boolean(meta.isPublished)
                : existing.isPublished !== undefined
                    ? Boolean(existing.isPublished)
                    : true,
            sellingChannels: Array.isArray(meta.sellingChannels)
                ? meta.sellingChannels
                : Array.isArray(existing.sellingChannels)
                    ? existing.sellingChannels
                    : ["online"],
            updatedAt: new Date().toISOString(),
        };
        window.localStorage?.setItem(BUSINESS_META_KEY, JSON.stringify(next));
        window.dispatchEvent(new Event("tradeflow_business_meta_update"));
        return next;
    } catch {
        return meta;
    }
}

export function resolveStorefrontContext(routeSlug = "", storedMeta = null) {
    const cleanRouteSlug = String(routeSlug || "").trim();
    const hasCustomSlug = Boolean(cleanRouteSlug);
    const metaMatchesRoute =
        Boolean(storedMeta?.storeSlug) &&
        (!cleanRouteSlug || toStoreSlug(storedMeta.storeSlug) === toStoreSlug(cleanRouteSlug));

    const effectiveSlug = cleanRouteSlug
        ? toStoreSlug(cleanRouteSlug)
        : (storedMeta?.storeSlug ? toStoreSlug(storedMeta.storeSlug) : "");

    const storeName = metaMatchesRoute && storedMeta?.storeName
        ? storedMeta.storeName
        : (cleanRouteSlug ? formatStoreSlugTitle(effectiveSlug) : "");

    const announcementText = metaMatchesRoute ? (storedMeta?.announcementText || "") : "";
    const heroHeadline = metaMatchesRoute
        ? (storedMeta?.heroHeadline || (storeName ? `Welcome to ${storeName}` : ""))
        : (storeName ? `Welcome to ${storeName}` : "");
    const heroSubheadline = metaMatchesRoute
        ? (storedMeta?.heroSubheadline || "Browse verified products, add to cart, and track delivery milestones live.")
        : "Browse verified products, add to cart, and track delivery milestones live.";
    const supportPhone = metaMatchesRoute ? (storedMeta?.supportPhone || "") : "";
    const storeAddress = metaMatchesRoute ? (storedMeta?.storeAddress || "") : "";
    const isPublished = metaMatchesRoute && storedMeta?.isPublished !== undefined
        ? Boolean(storedMeta.isPublished)
        : true;

    return {
        isCustomStoreRoute: hasCustomSlug || Boolean(metaMatchesRoute && (announcementText || storedMeta?.heroHeadline)),
        storeSlug: effectiveSlug,
        storeName: storeName || "TradeFlow Store",
        announcementText,
        heroHeadline,
        heroSubheadline,
        supportPhone,
        storeAddress,
        isPublished,
    };
}

export function isLaunchChecklistDismissed() {
    if (typeof window === "undefined") return false;
    try {
        return window.localStorage?.getItem(CHECKLIST_DISMISSED_KEY) === "1";
    } catch {
        return false;
    }
}

export function setLaunchChecklistDismissed(dismissed = true) {
    if (typeof window === "undefined") return;
    try {
        if (dismissed) {
            window.localStorage?.setItem(CHECKLIST_DISMISSED_KEY, "1");
        } else {
            window.localStorage?.removeItem(CHECKLIST_DISMISSED_KEY);
        }
    } catch {
        // Ignore storage errors
    }
}

export function getStoreLaunchChecklist({
    categoryCount = 0,
    productCount = 0,
    user = null,
    storeMeta = null,
} = {}) {
    const hasCategories = Number(categoryCount) > 0;
    const hasProducts = Number(productCount) > 0;
    const hasAddress = Boolean(String(user?.address || storeMeta?.storeAddress || "").trim());
    const hasPreviewed = Boolean(storeMeta?.storefrontPreviewed);
    const storefrontPath = storeMeta?.storeSlug ? `/s/${toStoreSlug(storeMeta.storeSlug)}` : "/customer/dashboard";

    const steps = [
        {
            id: "categories",
            title: "Organize product categories",
            description: "Group items into clean retail categories before adding stock.",
            completed: hasCategories,
            actionLabel: hasCategories ? "Manage categories" : "Add category",
            to: "/categories",
        },
        {
            id: "product",
            title: "Add your first product",
            description: "Set product price, inventory count, and cover image.",
            completed: hasProducts,
            actionLabel: hasProducts ? "View products" : "Add product",
            to: "/products",
        },
        {
            id: "address",
            title: "Set business contact and address",
            description: "Confirm store location details used on receipts and deliveries.",
            completed: hasAddress,
            actionLabel: hasAddress ? "Storefront & contact" : "Add store details",
            to: "/storefront-settings",
        },
        {
            id: "storefront",
            title: "Preview your live storefront",
            description: "Open your customer storefront link to verify catalog items and checkout.",
            completed: hasPreviewed,
            actionLabel: "View storefront",
            to: storefrontPath,
            isStorefrontPreview: true,
        },
    ];

    const completedCount = steps.filter((step) => step.completed).length;

    return {
        steps,
        completedCount,
        totalCount: steps.length,
        isAllComplete: completedCount === steps.length,
    };
}
