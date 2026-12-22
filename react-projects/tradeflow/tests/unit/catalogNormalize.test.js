import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { normalizeCategoryList, normalizeProductList } from "../../src/utils/catalogNormalize.js";

describe("Unit: Storefront Catalog Normalization", () => {
    it("falls back to verified defaults when backend lists are empty", () => {
        const cats = normalizeCategoryList([], []);
        const prods = normalizeProductList([]);

        assert.ok(cats.length > 0);
        assert.ok(prods.length > 0);
        assert.ok(cats[0].title);
        assert.ok(prods[0].name);
    });

    it("computes category item counts and Naira price labels from raw backend rows", () => {
        const rawProducts = [
            { product_id: "P1", product_name: "JBL Speaker", categories_id: "C1", categories_name: "Audio", product_price: 50000, image_url: "/img/1.png" },
            { product_id: "P2", product_name: "Sony Headphones", categories_id: "C1", categories_name: "Audio", product_price: 100000, image_url: "/img/2.png" },
        ];
        const rawCategories = [
            { categories_id: "C1", categories_name: "Audio", status_id: "1" },
            { categories_id: "C2", categories_name: "Solar", status_id: "2" },
        ];

        const cats = normalizeCategoryList(rawCategories, rawProducts);
        const prods = normalizeProductList(rawProducts);

        assert.equal(cats[0].itemCount, "2 Items");
        assert.equal(cats[0].badge, "Active");
        assert.equal(cats[1].itemCount, "0 Items");
        assert.equal(cats[1].badge, "Inactive");

        assert.equal(prods[0].id, "P1");
        assert.equal(prods[0].subtitle, "Audio");
        assert.equal(prods[0].price, "₦ 50,000");
        assert.equal(prods[0].oldPrice, "₦ 57,500");
    });
});
