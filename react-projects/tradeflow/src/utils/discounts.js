export const DISCOUNTS_STORAGE_KEY = "tradeflow_promo_codes";
export const DISCOUNTS_UPDATE_EVENT = "tradeflow_discounts_update";

const DEFAULT_STARTER_PROMOS = [
    {
        id: "PROMO-WELCOME5",
        code: "WELCOME5",
        title: "Welcome 5% Off",
        type: "percentage",
        value: 5,
        minSubtotal: 10000,
        maxUses: null,
        usedCount: 0,
        expiresAt: "",
        isActive: true,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
    },
];

/**
 * Normalize promo codes to uppercase alphanumeric, underscore, and hyphen characters.
 */
export function normalizePromoCode(value = "") {
    return String(value || "")
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, "")
        .slice(0, 24);
}

function writeDiscountStore(list) {
    if (typeof window === "undefined") return;
    try {
        window.localStorage?.setItem(DISCOUNTS_STORAGE_KEY, JSON.stringify(list));
        window.dispatchEvent(new Event(DISCOUNTS_UPDATE_EVENT));
    } catch {
        // Ignore storage errors
    }
}

/**
 * Read saved promo codes, seeding the default WELCOME5 voucher only when uninitialized.
 */
export function getDiscountCodes() {
    if (typeof window === "undefined") return [...DEFAULT_STARTER_PROMOS];
    try {
        const raw = window.localStorage?.getItem(DISCOUNTS_STORAGE_KEY);
        if (raw === null) {
            writeDiscountStore(DEFAULT_STARTER_PROMOS);
            return [...DEFAULT_STARTER_PROMOS];
        }
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

/**
 * Create or update a promo code record safely.
 */
export function saveDiscountCode(input = {}) {
    const existing = getDiscountCodes();
    const code = normalizePromoCode(input.code);
    if (!code) {
        return { success: false, message: "Promo code is required (letters/numbers only)." };
    }

    const type = input.type === "fixed" ? "fixed" : "percentage";
    const rawValue = Number(input.value);
    if (!Number.isFinite(rawValue) || rawValue <= 0) {
        return { success: false, message: "Discount value must be greater than zero." };
    }
    if (type === "percentage" && rawValue > 90) {
        return { success: false, message: "Percentage discount cannot exceed 90%." };
    }

    const minSubtotal = Math.max(0, Math.round(Number(input.minSubtotal) || 0));
    const maxUsesRaw = input.maxUses === "" || input.maxUses === null || input.maxUses === undefined
        ? null
        : Math.max(1, Math.round(Number(input.maxUses) || 0));
    const targetId = input.id || "";

    const duplicate = existing.find(
        (item) => normalizePromoCode(item.code) === code && item.id !== targetId
    );
    if (duplicate) {
        return { success: false, message: `Promo code "${code}" already exists.` };
    }

    const nowIso = new Date().toISOString();
    const matchedExisting = targetId ? existing.find((item) => item.id === targetId) : null;

    const record = {
        id: matchedExisting?.id || `PROMO-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        code,
        title: String(input.title || "").trim() || `${code} Offer`,
        type,
        value: Math.round(rawValue),
        minSubtotal,
        maxUses: maxUsesRaw,
        usedCount: matchedExisting?.usedCount || 0,
        expiresAt: String(input.expiresAt || "").trim(),
        isActive: input.isActive !== undefined ? Boolean(input.isActive) : true,
        createdAt: matchedExisting?.createdAt || nowIso,
        updatedAt: nowIso,
    };

    const next = matchedExisting
        ? existing.map((item) => (item.id === record.id ? record : item))
        : [record, ...existing];

    writeDiscountStore(next);
    return { success: true, data: record, list: next };
}

/**
 * Toggle active/paused state of a promo code.
 */
export function toggleDiscountStatus(id) {
    const existing = getDiscountCodes();
    const next = existing.map((item) =>
        item.id === id
            ? { ...item, isActive: !item.isActive, updatedAt: new Date().toISOString() }
            : item
    );
    writeDiscountStore(next);
    return next;
}

/**
 * Delete a promo code permanently from store storage.
 */
export function deleteDiscountCode(id) {
    const existing = getDiscountCodes();
    const next = existing.filter((item) => item.id !== id);
    writeDiscountStore(next);
    return next;
}

/**
 * Check whether an ISO/YYYY-MM-DD date string is past today's local date end.
 */
export function isPromoExpired(promo, now = new Date()) {
    if (!promo?.expiresAt) return false;
    const raw = String(promo.expiresAt).trim();
    if (!raw) return false;
    const expiryDate = raw.length === 10 ? new Date(`${raw}T23:59:59`) : new Date(raw);
    if (Number.isNaN(expiryDate.getTime())) return false;
    return now.getTime() > expiryDate.getTime();
}

/**
 * Validate a promo code against cart subtotal and return computed discount totals.
 */
export function validateAndCalculateDiscount({ code = "", subtotal = 0, now = new Date() } = {}) {
    const normalized = normalizePromoCode(code);
    const safeSubtotal = Math.max(0, Number(subtotal) || 0);

    if (!normalized) {
        return {
            valid: false,
            discountAmount: 0,
            finalSubtotal: safeSubtotal,
            code: "",
            promo: null,
            message: "Enter a promo code to apply.",
        };
    }

    const promo = getDiscountCodes().find((item) => normalizePromoCode(item.code) === normalized);
    if (!promo) {
        return {
            valid: false,
            discountAmount: 0,
            finalSubtotal: safeSubtotal,
            code: normalized,
            promo: null,
            message: `Promo code "${normalized}" was not found.`,
        };
    }

    if (promo.isActive === false) {
        return {
            valid: false,
            discountAmount: 0,
            finalSubtotal: safeSubtotal,
            code: promo.code,
            promo,
            message: `Promo code "${promo.code}" is currently paused.`,
        };
    }

    if (isPromoExpired(promo, now)) {
        return {
            valid: false,
            discountAmount: 0,
            finalSubtotal: safeSubtotal,
            code: promo.code,
            promo,
            message: `Promo code "${promo.code}" has expired.`,
        };
    }

    if (promo.maxUses !== null && Number(promo.usedCount || 0) >= Number(promo.maxUses)) {
        return {
            valid: false,
            discountAmount: 0,
            finalSubtotal: safeSubtotal,
            code: promo.code,
            promo,
            message: `Promo code "${promo.code}" has reached its redemption limit.`,
        };
    }

    const minSpend = Math.max(0, Number(promo.minSubtotal) || 0);
    if (safeSubtotal < minSpend) {
        return {
            valid: false,
            discountAmount: 0,
            finalSubtotal: safeSubtotal,
            code: promo.code,
            promo,
            message: `Minimum order of ₦ ${minSpend.toLocaleString()} required for "${promo.code}".`,
        };
    }

    const rawDiscount = promo.type === "fixed"
        ? Number(promo.value || 0)
        : Math.round(safeSubtotal * (Number(promo.value || 0) / 100));

    const discountAmount = Math.min(safeSubtotal, Math.max(0, Math.round(rawDiscount)));
    const finalSubtotal = Math.max(0, safeSubtotal - discountAmount);

    return {
        valid: true,
        discountAmount,
        finalSubtotal,
        code: promo.code,
        promo,
        message: `Applied ${promo.code} (-₦ ${discountAmount.toLocaleString()})`,
    };
}

/**
 * Increment usage count after a checkout completes with an applied promo code.
 */
export function incrementPromoUsage(code) {
    const normalized = normalizePromoCode(code);
    if (!normalized) return;
    const existing = getDiscountCodes();
    const next = existing.map((item) =>
        normalizePromoCode(item.code) === normalized
            ? { ...item, usedCount: Number(item.usedCount || 0) + 1, updatedAt: new Date().toISOString() }
            : item
    );
    writeDiscountStore(next);
}

export function formatDiscountBadge(promo) {
    if (!promo) return "";
    if (promo.type === "fixed") {
        return `₦ ${Number(promo.value || 0).toLocaleString()} off`;
    }
    return `${Number(promo.value || 0)}% off`;
}
