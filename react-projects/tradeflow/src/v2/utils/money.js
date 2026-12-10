/**
 * TradeFlow v2 Integer Minor-Unit (Kobo) Money & Fee-Split Utilities
 * All financial values are BIGINT minor units (₦1,000.00 = 100000 kobo).
 */

export const DEFAULT_GATEWAY_FEE_RATE = 0.015;
export const DEFAULT_FLAT_FEE_MINOR = 10000; // ₦100 when >= ₦2,500
export const FLAT_FEE_THRESHOLD_MINOR = 250000; // ₦2,500
export const MAX_GATEWAY_FEE_MINOR = 200000; // ₦2,000 cap

export function nairaToKobo(nairaAmount) {
  const num = Number(String(nairaAmount ?? "").replace(/[^0-9.-]/g, ""));
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 100);
}

export function koboToNaira(minorAmount) {
  const minor = Math.trunc(Number(minorAmount) || 0);
  return minor / 100;
}

export function formatKobo(minorAmount, currencyCode = "NGN", options = {}) {
  const minor = Math.trunc(Number(minorAmount) || 0);
  const naira = minor / 100;
  const symbol = currencyCode === "NGN" ? "₦" : `${currencyCode} `;
  const showDecimals = options.showDecimals ?? (minor % 100 !== 0);
  const formatted = new Intl.NumberFormat("en-NG", {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(Math.abs(naira));
  return `${minor < 0 ? "-" : ""}${symbol}${formatted}`;
}

/**
 * Deterministic gateway fee calculation matching TradeFlow v2 backend.
 * Standard Nigerian Paystack-like formula: 1.5% (+ ₦100 for >= ₦2,500), capped at ₦2,000.
 */
export function estimateGatewayFeeMinor(baseMinor, feeRate = DEFAULT_GATEWAY_FEE_RATE) {
  const base = Math.max(0, Math.trunc(Number(baseMinor) || 0));
  if (base === 0) return 0;
  const pctFee = Math.round(base * feeRate);
  const flatFee = base >= FLAT_FEE_THRESHOLD_MINOR ? DEFAULT_FLAT_FEE_MINOR : 0;
  return Math.min(pctFee + flatFee, MAX_GATEWAY_FEE_MINOR);
}

/**
 * Pure deterministic fee-split calculator matching backend Order/Checkout math.
 * @param {object} params
 * @param {number} params.subtotalMinor
 * @param {number} [params.shippingMinor=0]
 * @param {number} [params.discountMinor=0]
 * @param {object} [params.feeSplitPolicy]
 * @param {number} [params.feeRate]
 */
export function calculateFeeSplit({
  subtotalMinor = 0,
  shippingMinor = 0,
  discountMinor = 0,
  feeSplitPolicy = { mode: "customer_100", custom_pct: 0 },
  feeRate = DEFAULT_GATEWAY_FEE_RATE,
}) {
  const subtotal = Math.max(0, Math.trunc(Number(subtotalMinor) || 0));
  const shipping = Math.max(0, Math.trunc(Number(shippingMinor) || 0));
  const discount = Math.max(0, Math.trunc(Number(discountMinor) || 0));
  const baseMinor = Math.max(0, subtotal + shipping - discount);
  const totalFeeMinor = estimateGatewayFeeMinor(baseMinor, feeRate);

  const mode = feeSplitPolicy?.mode || "customer_100";
  const rawPct = Number(feeSplitPolicy?.custom_pct ?? 0);
  const normalizedPct = rawPct > 1 ? Math.min(1, rawPct / 100) : Math.max(0, Math.min(1, rawPct));

  let buyerFeeMinor = 0;
  let merchantFeeMinor = 0;

  switch (mode) {
    case "customer_100":
      buyerFeeMinor = totalFeeMinor;
      merchantFeeMinor = 0;
      break;
    case "merchant_100":
      buyerFeeMinor = 0;
      merchantFeeMinor = totalFeeMinor;
      break;
    case "split_50_50":
      buyerFeeMinor = Math.ceil(totalFeeMinor / 2);
      merchantFeeMinor = totalFeeMinor - buyerFeeMinor;
      break;
    case "custom":
      buyerFeeMinor = Math.ceil(totalFeeMinor * normalizedPct);
      merchantFeeMinor = totalFeeMinor - buyerFeeMinor;
      break;
    default:
      buyerFeeMinor = totalFeeMinor;
      merchantFeeMinor = 0;
  }

  return {
    baseMinor,
    totalFeeMinor,
    buyerFeeMinor,
    merchantFeeMinor,
    buyerTotalMinor: baseMinor + buyerFeeMinor,
    merchantNetMinor: Math.max(0, baseMinor - merchantFeeMinor),
  };
}
