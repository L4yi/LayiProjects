const BUSINESS_META_KEY = "tradeflow_business_meta";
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

export function getBusinessStoreMeta() {
    if (typeof window === "undefined") return null;
    try {
        const raw = window.localStorage?.getItem(BUSINESS_META_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === "object" ? parsed : null;
    } catch {
        return null;
    }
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

export function markStorefrontPreviewed() {
    return saveBusinessStoreMeta({ storefrontPreviewed: true });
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
    const hasAddress = Boolean(String(user?.address || "").trim());
    const hasPreviewed = Boolean(storeMeta?.storefrontPreviewed);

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
            actionLabel: hasAddress ? "Review profile" : "Add address",
            to: "/profile",
        },
        {
            id: "storefront",
            title: "Preview your live storefront",
            description: "Open the customer storefront to verify catalog items and checkout.",
            completed: hasPreviewed,
            actionLabel: "View storefront",
            to: "/customer/dashboard",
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
