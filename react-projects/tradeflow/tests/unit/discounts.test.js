import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { initTestEnv } from "../setup.js";

const env = initTestEnv();

import {
    DISCOUNTS_STORAGE_KEY,
    normalizePromoCode,
    getDiscountCodes,
    saveDiscountCode,
    toggleDiscountStatus,
    deleteDiscountCode,
    validateAndCalculateDiscount,
    incrementPromoUsage,
    formatDiscountBadge,
} from "../../src/utils/discounts.js";
import { canAccessDiscounts } from "../../src/utils/permissions.js";

const rootDir = path.resolve(import.meta.dirname, "../..");

describe("Unit: Promo Codes & Checkout Discount Engine", () => {
    beforeEach(() => {
        env.clear();
    });

    it("seeds starter WELCOME5 voucher once and respects empty array after full deletion", () => {
        const seeded = getDiscountCodes();
        assert.equal(seeded.length, 1);
        assert.equal(seeded[0].code, "WELCOME5");
        assert.equal(formatDiscountBadge(seeded[0]), "5% off");

        const remaining = deleteDiscountCode(seeded[0].id);
        assert.equal(remaining.length, 0);
        assert.equal(window.localStorage.getItem(DISCOUNTS_STORAGE_KEY), "[]");
        assert.equal(getDiscountCodes().length, 0);
    });

    it("creates percentage and fixed promos, enforces uniqueness, and validates limits cleanly", () => {
        assert.equal(normalizePromoCode("  save 15!! "), "SAVE15");

        const createdPct = saveDiscountCode({
            code: "save15",
            title: "Holiday 15%",
            type: "percentage",
            value: 15,
            minSubtotal: 20000,
            maxUses: 2,
        });
        assert.equal(createdPct.success, true);

        const dup = saveDiscountCode({
            code: "SAVE15",
            type: "fixed",
            value: 1000,
        });
        assert.equal(dup.success, false);

        const createdFixed = saveDiscountCode({
            code: "FLAT2500",
            title: "Flat 2500",
            type: "fixed",
            value: 2500,
            minSubtotal: 0,
        });
        assert.equal(createdFixed.success, true);

        // Under min spend fails cleanly
        const lowOrder = validateAndCalculateDiscount({ code: "SAVE15", subtotal: 10000 });
        assert.equal(lowOrder.valid, false);
        assert.equal(lowOrder.discountAmount, 0);

        // Valid percentage discount
        const okPct = validateAndCalculateDiscount({ code: "save15", subtotal: 40000 });
        assert.equal(okPct.valid, true);
        assert.equal(okPct.discountAmount, 6000);
        assert.equal(okPct.finalSubtotal, 34000);

        // Fixed discount caps at subtotal
        const cappedFixed = validateAndCalculateDiscount({ code: "FLAT2500", subtotal: 1500 });
        assert.equal(cappedFixed.valid, true);
        assert.equal(cappedFixed.discountAmount, 1500);
        assert.equal(cappedFixed.finalSubtotal, 0);

        // Usage limit enforcement
        incrementPromoUsage("SAVE15");
        incrementPromoUsage("SAVE15");
        const exhausted = validateAndCalculateDiscount({ code: "SAVE15", subtotal: 40000 });
        assert.equal(exhausted.valid, false);

        // Pause toggle & expiration checks
        toggleDiscountStatus(createdFixed.data.id);
        const paused = validateAndCalculateDiscount({ code: "FLAT2500", subtotal: 5000 });
        assert.equal(paused.valid, false);

        saveDiscountCode({
            code: "EXPIRED10",
            type: "percentage",
            value: 10,
            expiresAt: "2020-01-01",
        });
        const expired = validateAndCalculateDiscount({
            code: "EXPIRED10",
            subtotal: 50000,
            now: new Date("2026-12-22T12:00:00Z"),
        });
        assert.equal(expired.valid, false);
    });

    it("enforces Admin & Super Admin access for /discounts and keeps Sidebar lean", () => {
        assert.equal(canAccessDiscounts({ roleId: "3", role: "SUPER ADMIN" }), true);
        assert.equal(canAccessDiscounts({ roleId: "2", role: "ADMIN" }), true);
        assert.equal(canAccessDiscounts({ roleId: "1", role: "STAFF" }), false);
        assert.equal(canAccessDiscounts({ roleId: "19", role: "Customer" }), false);

        const sidebar = fs.readFileSync(path.join(rootDir, "src/components/Sidebar.jsx"), "utf8");
        const appJsx = fs.readFileSync(path.join(rootDir, "src/pages/App.jsx"), "utf8");

        assert.doesNotMatch(sidebar, /utils\/discounts/);
        assert.match(sidebar, /to:\s*"\/discounts"/);
        assert.match(appJsx, /path:\s*"\/discounts"/);
    });
});
