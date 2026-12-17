export const BUSINESS_META_KEY = "tradeflow_business_meta";

export function readStoredStoreMeta() {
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

export function getStoredStorefrontPath() {
    const meta = readStoredStoreMeta();
    const slug = String(meta?.storeSlug || "").trim();
    return slug ? `/s/${slug}` : "/customer/dashboard";
}

export function markStorefrontPreviewed() {
    if (typeof window === "undefined") return null;
    try {
        const existing = readStoredStoreMeta() || {};
        const next = {
            ...existing,
            storefrontPreviewed: true,
            updatedAt: new Date().toISOString(),
        };
        window.localStorage?.setItem(BUSINESS_META_KEY, JSON.stringify(next));
        window.dispatchEvent(new Event("tradeflow_business_meta_update"));
        return next;
    } catch {
        return null;
    }
}
