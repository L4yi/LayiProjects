import { test, describe, beforeEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { initTestEnv } from "../setup.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const env = initTestEnv();

const {
    toStoreSlug,
    getStoreLaunchChecklist,
    getBusinessStoreMeta,
    markStorefrontPreviewed,
} = await import("../../src/utils/businessSetup.js");
const { getSessionUser, clearSessionUser } = await import("../../src/utils/session.js");
const { isCustomer } = await import("../../src/utils/permissions.js");
const { default: api } = await import("../../src/api/axios.js");
const { default: v2Client } = await import("../../src/v2/api/v2Client.js");
const { default: businessAuthService } = await import("../../src/services/businessAuthService.js");

describe("Unit & Integration: Business Store Onboarding & Launch Checklist", () => {
    beforeEach(() => {
        env.clear();
        clearSessionUser();
    });

    test("toStoreSlug normalizes business names cleanly and falls back safely", () => {
        assert.equal(toStoreSlug("Layi Electronics & Hub!"), "layi-electronics-hub");
        assert.equal(toStoreSlug("  ---Solar Shop 24---  "), "solar-shop-24");
        assert.equal(toStoreSlug(""), "my-store");
    });

    test("getStoreLaunchChecklist tracks 4 Shopify-style launch milestones accurately", () => {
        const emptyChecklist = getStoreLaunchChecklist({
            categoryCount: 0,
            productCount: 0,
            user: { address: "" },
            storeMeta: null,
        });
        assert.equal(emptyChecklist.completedCount, 0);
        assert.equal(emptyChecklist.totalCount, 4);
        assert.equal(emptyChecklist.isAllComplete, false);

        const previewed = markStorefrontPreviewed();
        const completedChecklist = getStoreLaunchChecklist({
            categoryCount: 3,
            productCount: 8,
            user: { address: "14 Allen Avenue, Lagos" },
            storeMeta: previewed,
        });
        assert.equal(completedChecklist.completedCount, 4);
        assert.equal(completedChecklist.isAllComplete, true);
    });

    test("authService.registerBusiness provisions merchant session via fallback when v2 endpoint is unavailable", async () => {
        const origV2Post = v2Client.post;
        const origApiPost = api.post;

        try {
            v2Client.post = async () => {
                const err = new Error("Not Found");
                err.status = 404;
                throw err;
            };
            api.post = async (url) => {
                if (url.includes("admin/staff/create-staff.php")) {
                    return {
                        data: {
                            success: true,
                            message: "Staff member created successfully!",
                            data: { staffId: "STF-BIZ-01" },
                        },
                    };
                }
                throw new Error("Unexpected URL: " + url);
            };

            const res = await businessAuthService.registerBusiness({
                firstName: "Layi",
                lastName: "Olawale",
                emailAddress: "owner@layihub.com",
                phoneNumber: "08012345678",
                password: "Password123",
                storeName: "Layi Hub",
                sellingChannels: ["online", "instore"],
            });

            assert.equal(res.success, true);
            assert.equal(res.portal, "admin");
            assert.equal(res.redirectTo, "/dashboard");

            const session = getSessionUser();
            assert.equal(isCustomer(session), false);
            assert.equal(session.storeSlug, "layi-hub");

            const savedMeta = getBusinessStoreMeta();
            assert.equal(savedMeta.storeName, "Layi Hub");
            assert.equal(savedMeta.storeSlug, "layi-hub");
            assert.deepEqual(savedMeta.sellingChannels, ["online", "instore"]);
        } finally {
            v2Client.post = origV2Post;
            api.post = origApiPost;
        }
    });

    test("regression: BusinessSignUp.jsx and Home.jsx uphold portal label guardrails", () => {
        const bizSrc = fs.readFileSync(path.resolve(__dirname, "../../src/pages/business/BusinessSignUp.jsx"), "utf8");
        const homeSrc = fs.readFileSync(path.resolve(__dirname, "../../src/pages/Home.jsx"), "utf8");
        assert.equal(bizSrc.includes("Admin Portal"), false);
        assert.equal(bizSrc.includes("Staff Sign In"), false);
        assert.equal(homeSrc.includes("Admin Portal"), false);
    });
});
