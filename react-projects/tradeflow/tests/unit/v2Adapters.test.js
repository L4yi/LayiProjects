import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { initTestEnv } from "../setup.js";

const env = initTestEnv();

import v2Client, {
    hasV2Session,
    setV2Session,
    clearV2Session,
} from "../../src/v2/api/v2Client.js";
import {
    catalogApi,
    channelApi,
    marketingApi,
    crmApi,
    settingsApi,
    publicApi,
} from "../../src/v2/services/index.js";
import {
    mapV2CategoryToUi,
    mapUiCategoryToV2,
    mapV2ProductToUi,
    mapUiProductToV2,
    mapV2OrderToUi,
    mapV2DiscountToUi,
    mapUiDiscountToV2,
    mapV2StorefrontToMeta,
    mapMetaToV2StorefrontPatch,
} from "../../src/utils/v2Adapters.js";
import authService from "../../src/services/authService.js";
import { getSessionUser, clearSessionUser } from "../../src/utils/session.js";

describe("Unit: TradeFlow v2 Boundary Adapters & Service Contracts", () => {
    beforeEach(() => {
        env.clear();
        clearV2Session();
        clearSessionUser();
    });

    it("converts products, categories, orders, discounts, and storefront config between kobo and UI shapes", () => {
        const uiCat = mapV2CategoryToUi({ id: "cat-1", name: "Solar Inverters", product_count: 4, is_active: true });
        assert.equal(uiCat.name, "Solar Inverters");
        assert.equal(uiCat.itemCount, "4 Items");
        assert.equal(uiCat.status, "ACTIVE");
        assert.deepEqual(mapUiCategoryToV2({ name: "Smart Home", image: "https://cdn/img.png" }), {
            name: "Smart Home",
            slug: "smart-home",
            image_url: "https://cdn/img.png",
        });

        const v2ProdBody = mapUiProductToV2({
            name: "5kVA Lithium Battery",
            price: 450000,
            stock: 7,
            categoryId: "cat-1",
            statusId: "1",
        });
        assert.equal(v2ProdBody.base_price_minor, 45000000);
        assert.equal(v2ProdBody.status, "active");
        assert.equal(v2ProdBody.variants[0].price_minor, 45000000);
        assert.equal(v2ProdBody.variants[0].stock_qty, 7);

        const uiProd = mapV2ProductToUi({
            id: "prod-1",
            name: "5kVA Lithium Battery",
            category_id: "cat-1",
            category_name: "Solar",
            base_price_minor: 45000000,
            status: "active",
            variants: [{ id: "var-1", price_minor: 45000000, stock_qty: 7 }],
        });
        assert.equal(uiProd.price, 450000);
        assert.equal(uiProd.variantId, "var-1");
        assert.equal(uiProd.stock, 7);

        const uiOrder = mapV2OrderToUi({
            id: "ord-1",
            order_number: "TF-1009",
            customer: { id: "c-1", name: "Bola", email: "b@c.com", phone: "0801" },
            total_minor: 12500000,
            fulfillment_status: "shipped",
            payment_status: "paid",
            payment_channel: "paystack",
            items: [{ product_id: "prod-1", product_name: "Inverter" }],
            shipping_address: { street: "12 Marina", city: "Lagos", state: "Lagos" },
        });
        assert.equal(uiOrder.code, "TF-1009");
        assert.equal(uiOrder.price, 125000);
        assert.equal(uiOrder.fulfillmentStatus, "shipped");
        assert.equal(uiOrder.address, "12 Marina, Lagos, Lagos");

        const v2Discount = mapUiDiscountToV2({
            code: "flat5k",
            type: "fixed",
            value: 5000,
            minSubtotal: 25000,
            maxUses: 10,
            isActive: true,
        });
        assert.equal(v2Discount.code, "FLAT5K");
        assert.equal(v2Discount.type, "fixed");
        assert.equal(v2Discount.value_minor, 500000);
        assert.equal(v2Discount.min_spend_minor, 2500000);

        const v2PctDiscount = mapUiDiscountToV2({
            code: "SAVE10",
            type: "percentage",
            value: 10,
            minSubtotal: 0,
            isActive: true,
        });
        assert.equal(v2PctDiscount.type, "percent");
        assert.equal(v2PctDiscount.value, 10);

        const uiPctDiscount = mapV2DiscountToUi({
            id: "d-2",
            code: "SAVE10",
            type: "percent",
            value: 10,
            is_active: true,
        });
        assert.equal(uiPctDiscount.type, "percentage");
        assert.equal(uiPctDiscount.value, 10);

        const uiDiscount = mapV2DiscountToUi({
            id: "d-1",
            code: "FLAT5K",
            type: "fixed",
            value_minor: 500000,
            min_spend_minor: 2500000,
            max_uses: 10,
            used_count: 2,
            is_active: true,
        });
        assert.equal(uiDiscount.value, 5000);
        assert.equal(uiDiscount.minSubtotal, 25000);
        assert.equal(uiDiscount.usedCount, 2);

        const meta = mapV2StorefrontToMeta({
            store: { id: "s-1", name: "Bola Electronics", slug: "bola-elec" },
            draft_config: {
                announcement_text: "Nationwide shipping",
                is_published: true,
                hero: { headline: "Power Up", subheadline: "Trusted gear" },
                contact: { phone: "+234800", address: "Ikeja" },
            },
        });
        assert.equal(meta.storeSlug, "bola-elec");
        assert.equal(meta.announcementText, "Nationwide shipping");
        const patch = mapMetaToV2StorefrontPatch(meta);
        assert.equal(patch.draft_config.hero.headline, "Power Up");
        assert.equal(patch.draft_config.contact.address, "Ikeja");
    });

    it("covers newly aligned v2 service methods, headers, and public download URL builder", async () => {
        const calls = [];
        const origPost = v2Client.post;
        const origPatch = v2Client.patch;
        const origDelete = v2Client.delete;
        const origGet = v2Client.get;

        v2Client.post = async (url, data) => {
            calls.push(["POST", url, data]);
            return { data: { success: true, data: {} } };
        };
        v2Client.patch = async (url, data) => {
            calls.push(["PATCH", url, data]);
            return { data: { success: true, data: {} } };
        };
        v2Client.delete = async (url) => {
            calls.push(["DELETE", url]);
            return { data: { success: true, data: {} } };
        };
        v2Client.get = async (url, cfg) => {
            calls.push(["GET", url, cfg]);
            return { data: { success: true, data: {} } };
        };

        try {
            assert.equal(hasV2Session(), false);
            setV2Session({ token: "jwt-1", storeId: "store-1" });
            assert.equal(hasV2Session(), true);

            await catalogApi.importCsv({ csv: "name,base_price_minor\nItem,1000" });
            await channelApi.updatePaymentLink("pl-1", { title: "Updated" });
            await channelApi.getInvoice("inv-1");
            await marketingApi.updateDiscount("disc-1", { is_active: false });
            await marketingApi.deleteDiscount("disc-1");
            await crmApi.moderateReview("rev-1", "approved");
            await settingsApi.addDomain("shop.example.com", true);
            await settingsApi.updateTeamMember("usr-2", { role: "staff" });
            await publicApi.listProductReviews("my-shop", "prod-1");
            await publicApi.submitProductReview("my-shop", "prod-1", { reviewer_name: "Ada", rating: 5 });

            const dl = publicApi.getDownloadUrl("tok 1", "sig+2");
            assert.match(dl, /\/v1\/storefront\/downloads\?token=tok%201&sig=sig%2B2$/);

            assert.deepEqual(
                calls.map((c) => [c[0], c[1]]),
                [
                    ["POST", "/v1/merchant/products/import-csv"],
                    ["PATCH", "/v1/merchant/payment-links/pl-1"],
                    ["GET", "/v1/merchant/invoices/inv-1"],
                    ["PATCH", "/v1/merchant/discounts/disc-1"],
                    ["DELETE", "/v1/merchant/discounts/disc-1"],
                    ["PATCH", "/v1/merchant/reviews/rev-1"],
                    ["POST", "/v1/merchant/domains"],
                    ["PATCH", "/v1/merchant/team/usr-2"],
                    ["GET", "/v1/storefront/products/prod-1/reviews"],
                    ["POST", "/v1/storefront/products/prod-1/reviews"],
                ]
            );
            assert.deepEqual(calls[5][2], { moderation_status: "approved" });
            assert.deepEqual(calls[6][2], { domain: "shop.example.com", is_primary: true });
        } finally {
            v2Client.post = origPost;
            v2Client.patch = origPatch;
            v2Client.delete = origDelete;
            v2Client.get = origGet;
        }
    });

    it("authenticates v2 merchants cleanly via authService.signIn and clears v2 session on logout", async () => {
        const origPost = v2Client.post;
        try {
            v2Client.post = async (url) => {
                if (url === "/v1/auth/login") {
                    return {
                        data: {
                            success: true,
                            data: {
                                token: "v2-jwt-xyz",
                                user: { id: "u-9", full_name: "Tunde Store", email: "tunde@shop.ng", role: "admin" },
                                stores: [{ id: "st-9", name: "Tunde Hub", slug: "tunde-hub" }],
                            },
                        },
                    };
                }
                throw new Error("Unexpected URL " + url);
            };

            const res = await authService.signIn("tunde@shop.ng", "Secret123");
            assert.equal(res.success, true);
            assert.equal(res.redirectTo, "/dashboard");
            assert.equal(hasV2Session(), true);

            const session = getSessionUser();
            assert.equal(session.storeSlug, "tunde-hub");
            assert.equal(session.isV2, true);

            clearSessionUser();
            assert.equal(hasV2Session(), false);
        } finally {
            v2Client.post = origPost;
        }
    });
});
