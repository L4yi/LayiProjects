import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { initTestEnv } from "../setup.js";

initTestEnv();

import { normalizeStorefrontCatalog } from "../../src/utils/catalogNormalize.js";
import { VERIFIED_FALLBACK_CATEGORIES, VERIFIED_FALLBACK_PRODUCTS } from "../../src/data/fallbackData.js";

const rootDir = path.resolve(import.meta.dirname, "../..");

describe("Shared storefront catalog normalization & landing alignment", () => {
    it("falls back safely when raw catalog arrays are empty", () => {
        const result = normalizeStorefrontCatalog([], []);
        assert.deepEqual(result.categories, VERIFIED_FALLBACK_CATEGORIES);
        assert.deepEqual(result.products, VERIFIED_FALLBACK_PRODUCTS);
    });

    it("normalizes categories, product counts, and prices accurately", () => {
        const result = normalizeStorefrontCatalog(
            [
                { categories_id: "C1", categories_name: "Solar Tech", status_id: "1" },
                { categories_id: "C2", categories_name: "Audio", status_id: "2" },
            ],
            [
                { product_id: "P1", product_name: "Panel 200W", categories_id: "C1", categories_name: "Solar Tech", product_price: 50000, imageUrl: "https://example.com/p1.png" },
                { product_id: "P2", product_name: "Inverter 1kVA", categories_id: "C1", categories_name: "Solar Tech", product_price: 120000 },
            ]
        );

        assert.equal(result.categories.length, 2);
        assert.equal(result.categories[0].title, "Solar Tech");
        assert.equal(result.categories[0].itemCount, "2 Items");
        assert.equal(result.categories[0].badge, "Active");
        assert.equal(result.categories[1].badge, "Inactive");
        assert.equal(result.categories[1].itemCount, "0 Items");

        assert.equal(result.products.length, 2);
        assert.equal(result.products[0].name, "Panel 200W");
        assert.equal(result.products[0].price, "₦ 50,000");
        assert.equal(result.products[0].image, "https://example.com/p1.png");
    });

    it("aligns Home.jsx with customer storefront cards and preserves route guardrails", () => {
        const homeSrc = fs.readFileSync(path.join(rootDir, "src/pages/Home.jsx"), "utf8");
        assert.match(homeSrc, /CategoryCard/);
        assert.match(homeSrc, /ProductItemCard/);
        assert.match(homeSrc, /customer-panel-card/);
        assert.match(homeSrc, /to="\/business\/signup"/);
        assert.equal(homeSrc.includes("Admin Portal"), false);
        assert.equal(homeSrc.includes("Staff Sign In"), false);
    });
});
