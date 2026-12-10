import { test, describe, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { initTestEnv } from "../setup.js";

const env = initTestEnv();

const {
  nairaToKobo,
  koboToNaira,
  formatKobo,
  estimateGatewayFeeMinor,
  calculateFeeSplit,
} = await import("../../src/v2/utils/money.js");

const {
  getV2Token,
  getActiveStoreId,
  setV2Session,
  clearV2Session,
  generateIdempotencyKey,
  unwrapV2,
  V2_API_BASE_URL,
} = await import("../../src/v2/api/v2Client.js");

describe("Unit: TradeFlow v2 Integer Money & Fee-Split Math", () => {
  test("converts Naira <-> Kobo with strict integer minor units", () => {
    assert.equal(nairaToKobo(1000), 100000);
    assert.equal(nairaToKobo("45,000.50"), 4500050);
    assert.equal(nairaToKobo(-50), 0);
    assert.equal(koboToNaira(4500000), 45000);
    assert.equal(formatKobo(4500000, "NGN"), "₦45,000");
    assert.equal(formatKobo(4500050, "NGN"), "₦45,000.50");
  });

  test("calculates deterministic fee-split across all 4 policies with zero drift", () => {
    // ₦10,000 = 1,000,000 kobo -> 1.5% (15,000) + ₦100 flat (10,000) = 25,000 kobo (₦250)
    assert.equal(estimateGatewayFeeMinor(1000000), 25000);

    const cust = calculateFeeSplit({
      subtotalMinor: 1000000,
      feeSplitPolicy: { mode: "customer_100" },
    });
    assert.equal(cust.buyerFeeMinor, 25000);
    assert.equal(cust.merchantFeeMinor, 0);
    assert.equal(cust.buyerTotalMinor, 1025000);
    assert.equal(cust.merchantNetMinor, 1000000);

    const merch = calculateFeeSplit({
      subtotalMinor: 1000000,
      feeSplitPolicy: { mode: "merchant_100" },
    });
    assert.equal(merch.buyerFeeMinor, 0);
    assert.equal(merch.merchantFeeMinor, 25000);
    assert.equal(merch.buyerTotalMinor, 1000000);
    assert.equal(merch.merchantNetMinor, 975000);

    const split = calculateFeeSplit({
      subtotalMinor: 1000000,
      feeSplitPolicy: { mode: "split_50_50" },
    });
    assert.equal(split.buyerFeeMinor + split.merchantFeeMinor, split.totalFeeMinor);
    assert.equal(split.buyerFeeMinor, 12500);
    assert.equal(split.merchantFeeMinor, 12500);

    const custom = calculateFeeSplit({
      subtotalMinor: 1000000,
      feeSplitPolicy: { mode: "custom", custom_pct: 30 },
    });
    assert.equal(custom.buyerFeeMinor, 7500);
    assert.equal(custom.merchantFeeMinor, 17500);
    assert.equal(custom.buyerFeeMinor + custom.merchantFeeMinor, 25000);
  });
});

describe("Unit: TradeFlow v2 API Client Session & Contract", () => {
  beforeEach(() => {
    env.clear();
  });

  test("persists and clears JWT and active store_id cleanly", () => {
    assert.ok(V2_API_BASE_URL.endsWith("/tradeflow-api/v2"));
    assert.equal(getV2Token(), null);
    assert.equal(getActiveStoreId(), null);

    setV2Session({ token: "jwt-abc", storeId: "store-uuid-1", user: { email: "a@b.com" } });
    assert.equal(getV2Token(), "jwt-abc");
    assert.equal(getActiveStoreId(), "store-uuid-1");

    clearV2Session();
    assert.equal(getV2Token(), null);
    assert.equal(getActiveStoreId(), null);
  });

  test("generates unique idempotency keys and unwraps v2 envelopes safely", async () => {
    const k1 = generateIdempotencyKey();
    const k2 = generateIdempotencyKey();
    assert.notEqual(k1, k2);
    assert.ok(k1.length >= 16);

    const ok = await unwrapV2(Promise.resolve({ data: { success: true, message: "OK", data: { id: 1 } } }));
    assert.equal(ok.data.id, 1);

    await assert.rejects(
      () => unwrapV2(Promise.resolve({ data: { success: false, message: "Limit reached", error_code: "PLAN_LIMIT_REACHED" } })),
      (err) => err.errorCode === "PLAN_LIMIT_REACHED" && err.message === "Limit reached"
    );
  });
});
