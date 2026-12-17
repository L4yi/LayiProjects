import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { initTestEnv } from "../setup.js";

const env = initTestEnv();

import {
    toStoreSlug,
    formatStoreSlugTitle,
    saveBusinessStoreMeta,
    getBusinessStoreMeta,
    resolveStorefrontContext,
    getStoreLaunchChecklist,
} from "../../src/utils/businessSetup.js";
import {
    getStoredStorefrontPath,
    markStorefrontPreviewed,
} from "../../src/utils/storefrontPreview.js";

const rootDir = path.resolve(import.meta.dirname, "../..");

describe("Storefront settings & shareable route helpers", () => {
    beforeEach(() => {
        env.clear();
    });

    it("persists extended storefront metadata and exposes shareable path", () => {
        assert.equal(getStoredStorefrontPath(), "/customer/dashboard");

        let eventCount = 0;
        window.addEventListener("tradeflow_business_meta_update", () => {
            eventCount += 1;
        });

        const saved = saveBusinessStoreMeta({
            storeName: "Layi Fresh Market",
            storeSlug: "Layi Fresh!! Market",
            announcementText: "Free same-day Lagos dispatch over ₦50,000",
            heroHeadline: "Wholesale Groceries Direct",
            heroSubheadline: "Verified daily pantry stock.",
            supportPhone: "+234 800 555 0199",
            storeAddress: "14 Broad Street, Marina, Lagos",
            isPublished: false,
            sellingChannels: ["online", "instore"],
        });

        assert.equal(eventCount, 1);
        assert.equal(saved.storeSlug, "layi-fresh-market");
        assert.equal(getStoredStorefrontPath(), "/s/layi-fresh-market");

        const loaded = getBusinessStoreMeta();
        assert.equal(loaded.storeName, "Layi Fresh Market");
        assert.equal(loaded.announcementText, "Free same-day Lagos dispatch over ₦50,000");
        assert.equal(loaded.heroHeadline, "Wholesale Groceries Direct");
        assert.equal(loaded.supportPhone, "+234 800 555 0199");
        assert.equal(loaded.storeAddress, "14 Broad Street, Marina, Lagos");
        assert.equal(loaded.isPublished, false);
        assert.deepEqual(loaded.sellingChannels, ["online", "instore"]);

        const previewed = markStorefrontPreviewed();
        assert.equal(previewed.storefrontPreviewed, true);
        assert.equal(previewed.storeName, "Layi Fresh Market");
    });

    it("resolves storefront context for matching stored slug and unstored shared slugs", () => {
        assert.equal(formatStoreSlugTitle("acme-wholesale-hub"), "Acme Wholesale Hub");
        assert.equal(toStoreSlug("  Apex Electronics & Solar "), "apex-electronics-solar");

        const stored = saveBusinessStoreMeta({
            storeName: "Kano Solar Co",
            storeSlug: "kano-solar-co",
            announcementText: "10% off 200Ah inverters",
            heroHeadline: "Clean Power Inventory",
            isPublished: true,
        });

        const matched = resolveStorefrontContext("kano-solar-co", stored);
        assert.equal(matched.isCustomStoreRoute, true);
        assert.equal(matched.storeSlug, "kano-solar-co");
        assert.equal(matched.storeName, "Kano Solar Co");
        assert.equal(matched.announcementText, "10% off 200Ah inverters");
        assert.equal(matched.heroHeadline, "Clean Power Inventory");
        assert.equal(matched.isPublished, true);

        const sharedVisitor = resolveStorefrontContext("acme-wholesale", stored);
        assert.equal(sharedVisitor.isCustomStoreRoute, true);
        assert.equal(sharedVisitor.storeSlug, "acme-wholesale");
        assert.equal(sharedVisitor.storeName, "Acme Wholesale");
        assert.equal(sharedVisitor.announcementText, "");
        assert.equal(sharedVisitor.heroHeadline, "Welcome to Acme Wholesale");
        assert.equal(sharedVisitor.isPublished, true);
    });

    it("routes launch checklist steps to /storefront-settings and /s/:storeSlug", () => {
        const stored = saveBusinessStoreMeta({
            storeName: "Alpha Depot",
            storeSlug: "alpha-depot",
            storeAddress: "22 Allen Avenue, Ikeja",
        });

        const checklist = getStoreLaunchChecklist({
            categoryCount: 2,
            productCount: 0,
            user: { address: "" },
            storeMeta: stored,
        });

        const addressStep = checklist.steps.find((s) => s.id === "address");
        const storefrontStep = checklist.steps.find((s) => s.id === "storefront");

        assert.equal(addressStep.completed, true);
        assert.equal(addressStep.to, "/storefront-settings");
        assert.equal(storefrontStep.to, "/s/alpha-depot");
    });

    it("keeps entry shell imports slim and registers storefront routes in App.jsx", () => {
        const topHeader = fs.readFileSync(path.join(rootDir, "src/components/TopHeader.jsx"), "utf8");
        const sidebar = fs.readFileSync(path.join(rootDir, "src/components/Sidebar.jsx"), "utf8");
        const appJsx = fs.readFileSync(path.join(rootDir, "src/pages/App.jsx"), "utf8");

        assert.doesNotMatch(topHeader, /utils\/businessSetup/);
        assert.doesNotMatch(sidebar, /utils\/businessSetup/);
        assert.match(topHeader, /utils\/storefrontPreview/);
        assert.match(sidebar, /utils\/storefrontPreview/);
        assert.match(appJsx, /path:\s*"\/storefront-settings"/);
        assert.match(appJsx, /path:\s*"\/s\/:storeSlug"/);
    });
});
