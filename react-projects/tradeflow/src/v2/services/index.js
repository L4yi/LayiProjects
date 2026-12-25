import v2Client, { unwrapV2, V2_API_BASE_URL, getV2Token, getActiveStoreId, hasV2Session } from "../api/v2Client.js";

/* ======================== PHASE 1: AUTH & BOOTSTRAP ======================== */
export const authApi = {
  register: (payload) => unwrapV2(v2Client.post("/v1/auth/register", payload, { skipAuth: true })),
  login: (payload) => unwrapV2(v2Client.post("/v1/auth/login", payload, { skipAuth: true })),
};

export const bootstrapApi = {
  getBootstrap: (storeId) => unwrapV2(v2Client.get("/v1/merchant/bootstrap", { storeId })),
  updateQuickActions: (quick_actions) =>
    unwrapV2(v2Client.patch("/v1/merchant/quick-actions", { quick_actions })),
};

/* ======================== PHASE 1: CATALOG & UPLOADS ======================== */
export const catalogApi = {
  listCategories: () => unwrapV2(v2Client.get("/v1/merchant/categories")),
  createCategory: (payload) => unwrapV2(v2Client.post("/v1/merchant/categories", payload)),

  listProducts: (params = {}) => unwrapV2(v2Client.get("/v1/merchant/products", { params })),
  getProduct: (id) => unwrapV2(v2Client.get(`/v1/merchant/products/${id}`)),
  createProduct: (payload) => unwrapV2(v2Client.post("/v1/merchant/products", payload)),
  importCsv: (payload) => {
    if (typeof FormData !== "undefined" && payload instanceof FormData) {
      return unwrapV2(
        v2Client.post("/v1/merchant/products/import-csv", payload, {
          headers: { "Content-Type": "multipart/form-data" },
        })
      );
    }
    return unwrapV2(v2Client.post("/v1/merchant/products/import-csv", payload));
  },
  updateProduct: (id, payload) => unwrapV2(v2Client.patch(`/v1/merchant/products/${id}`, payload)),
  deleteProduct: (id) => unwrapV2(v2Client.delete(`/v1/merchant/products/${id}`)),

  presignUpload: (payload) => unwrapV2(v2Client.post("/v1/merchant/uploads/presign", payload)),
  uploadFileViaPresign: async (file, purpose = "product_image", productId = undefined) => {
    const res = await unwrapV2(
      v2Client.post("/v1/merchant/uploads/presign", {
        purpose,
        mime_type: file.type || "image/jpeg",
        size_bytes: file.size,
        ...(productId ? { product_id: productId } : {}),
      })
    );
    const uploadInfo = res.data || {};
    if (uploadInfo.upload_url && uploadInfo.upload_method === "PUT") {
      await fetch(uploadInfo.upload_url, {
        method: "PUT",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file,
      });
    }
    return uploadInfo;
  },
};

/* ======================== PHASE 1: STOREFRONT BUILDER ======================== */
export const storefrontApi = {
  getDraft: () => unwrapV2(v2Client.get("/v1/merchant/storefront/draft")),
  updateDraft: (payload) => unwrapV2(v2Client.patch("/v1/merchant/storefront/draft", payload)),
  publish: () => unwrapV2(v2Client.post("/v1/merchant/storefront/publish")),
};

/* ======================== PHASE 2: ORDERS, SHIPPING, FINANCES ======================== */
export const orderApi = {
  listOrders: (params = {}) => unwrapV2(v2Client.get("/v1/merchant/orders", { params })),
  getOrder: (id) => unwrapV2(v2Client.get(`/v1/merchant/orders/${id}`)),
  updateStatus: (id, status) => unwrapV2(v2Client.patch(`/v1/merchant/orders/${id}/status`, { status })),
  reviewProof: (id, action, reason = "") =>
    unwrapV2(v2Client.post(`/v1/merchant/orders/${id}/proof/review`, { action, reason })),
  exportCsv: async () => {
    const res = await v2Client.get("/v1/merchant/orders/export", { responseType: "blob" });
    return res.data;
  },
};

export const shippingApi = {
  listZones: () => unwrapV2(v2Client.get("/v1/merchant/shipping-zones")),
  createZone: (payload) => unwrapV2(v2Client.post("/v1/merchant/shipping-zones", payload)),
  updateZone: (id, payload) => unwrapV2(v2Client.patch(`/v1/merchant/shipping-zones/${id}`, payload)),
  deleteZone: (id) => unwrapV2(v2Client.delete(`/v1/merchant/shipping-zones/${id}`)),
};

export const financeApi = {
  getWallet: () => unwrapV2(v2Client.get("/v1/merchant/finances/wallet")),
  listTransactions: (params = {}) => unwrapV2(v2Client.get("/v1/merchant/finances/transactions", { params })),
  verifyNuban: (payload) => unwrapV2(v2Client.post("/v1/merchant/payouts/verify-nuban", payload)),
  withdraw: (payload) =>
    unwrapV2(v2Client.post("/v1/merchant/payouts/withdraw", payload, { idempotent: true })),
  updatePaymentSettings: (payload) =>
    unwrapV2(v2Client.patch("/v1/merchant/settings/payments", payload)),
};

/* ======================== PHASE 3: CHANNELS, MARKETING, CRM, GROWTH ======================== */
export const channelApi = {
  listPaymentLinks: () => unwrapV2(v2Client.get("/v1/merchant/payment-links")),
  createPaymentLink: (payload) => unwrapV2(v2Client.post("/v1/merchant/payment-links", payload)),
  updatePaymentLink: (id, payload) => unwrapV2(v2Client.patch(`/v1/merchant/payment-links/${id}`, payload)),

  listInvoices: (params = {}) => unwrapV2(v2Client.get("/v1/merchant/invoices", { params })),
  getInvoice: (id) => unwrapV2(v2Client.get(`/v1/merchant/invoices/${id}`)),
  createInvoice: (payload) => unwrapV2(v2Client.post("/v1/merchant/invoices", payload)),
  sendInvoice: (id) => unwrapV2(v2Client.post(`/v1/merchant/invoices/${id}/send`)),
};

export const marketingApi = {
  listDiscounts: () => unwrapV2(v2Client.get("/v1/merchant/discounts")),
  createDiscount: (payload) => unwrapV2(v2Client.post("/v1/merchant/discounts", payload)),
  updateDiscount: (id, payload) => unwrapV2(v2Client.patch(`/v1/merchant/discounts/${id}`, payload)),
  deleteDiscount: (id) => unwrapV2(v2Client.delete(`/v1/merchant/discounts/${id}`)),

  listCampaigns: () => unwrapV2(v2Client.get("/v1/merchant/campaigns")),
  estimateAudience: (payload) =>
    unwrapV2(v2Client.post("/v1/merchant/campaigns/audience-estimate", payload)),
  createCampaign: (payload) => unwrapV2(v2Client.post("/v1/merchant/campaigns", payload)),

  getReferrals: () => unwrapV2(v2Client.get("/v1/merchant/referrals")),
};

export const crmApi = {
  listCustomers: (params = {}) => unwrapV2(v2Client.get("/v1/merchant/customers", { params })),
  exportCustomersCsv: async () => {
    const res = await v2Client.get("/v1/merchant/customers/export", { responseType: "blob" });
    return res.data;
  },
  listReviews: (params = {}) => unwrapV2(v2Client.get("/v1/merchant/reviews", { params })),
  moderateReview: (id, moderation_status) =>
    unwrapV2(v2Client.patch(`/v1/merchant/reviews/${id}`, { moderation_status })),
};

export const settingsApi = {
  listBoosts: () => unwrapV2(v2Client.get("/v1/merchant/boosts")),
  activateBoost: (key) => unwrapV2(v2Client.post(`/v1/merchant/boosts/${key}/activate`)),
  upgradePlan: (plan_tier) => unwrapV2(v2Client.post("/v1/merchant/plan/upgrade", { plan_tier })),

  listTeam: () => unwrapV2(v2Client.get("/v1/merchant/team")),
  inviteMember: (payload) => unwrapV2(v2Client.post("/v1/merchant/team/invite", payload)),
  updateTeamMember: (userId, payload) =>
    unwrapV2(v2Client.patch(`/v1/merchant/team/${userId}`, payload)),

  listDomains: () => unwrapV2(v2Client.get("/v1/merchant/domains")),
  addDomain: (domain, is_primary = false) =>
    unwrapV2(v2Client.post("/v1/merchant/domains", { domain, is_primary })),
  verifyDomain: (id) => unwrapV2(v2Client.post(`/v1/merchant/domains/${id}/verify`)),
  deleteDomain: (id) => unwrapV2(v2Client.delete(`/v1/merchant/domains/${id}`)),
};

/* ======================== PHASE 4: ANALYTICS & EMBEDDED AI ======================== */
export const analyticsApi = {
  getOverview: (range = "30d") =>
    unwrapV2(v2Client.get("/v1/merchant/overview", { params: { range } })),
  getAnalyticsOverview: (range = "30d") =>
    unwrapV2(v2Client.get("/v1/merchant/analytics/overview", { params: { range } })),
  getFunnel: (range = "30d") =>
    unwrapV2(v2Client.get("/v1/merchant/analytics/funnel", { params: { range } })),
};

export const aiApi = {
  magicTheme: (prompt) => unwrapV2(v2Client.post("/v1/merchant/ai/magic-theme", { prompt })),
  writeProduct: (payload) => unwrapV2(v2Client.post("/v1/merchant/ai/write-product", payload)),
  refreshInsights: (force = 0) =>
    unwrapV2(v2Client.post("/v1/merchant/ai/insights/refresh", {}, { params: { force } })),
};

/* ======================== PUBLIC BUYER SURFACES ======================== */
export const publicApi = {
  resolveStorefront: (slug) =>
    unwrapV2(
      v2Client.get("/v1/storefront/resolve", {
        skipAuth: true,
        params: slug ? { slug } : undefined,
      })
    ),
  listStorefrontCatalog: (slug, params = {}) =>
    unwrapV2(
      v2Client.get("/v1/storefront/catalog", {
        skipAuth: true,
        params: { ...(slug ? { slug } : {}), ...params },
      })
    ),
  listStorefrontShippingZones: (slug) =>
    unwrapV2(
      v2Client.get("/v1/storefront/shipping-zones", {
        skipAuth: true,
        params: slug ? { slug } : undefined,
      })
    ),
  checkoutStorefront: (slug, payload) =>
    unwrapV2(
      v2Client.post("/v1/storefront/checkout", payload, {
        skipAuth: true,
        idempotent: true,
        params: slug ? { slug } : undefined,
      })
    ),
  getStorefrontOrder: (slug, id) =>
    unwrapV2(
      v2Client.get(`/v1/storefront/orders/${id}`, {
        skipAuth: true,
        params: slug ? { slug } : undefined,
      })
    ),
  submitOrderProof: (slug, id, payload) =>
    unwrapV2(
      v2Client.post(`/v1/storefront/orders/${id}/proof`, payload, {
        skipAuth: true,
        params: slug ? { slug } : undefined,
      })
    ),
  getDownloadUrl: (token, sig) =>
    `${V2_API_BASE_URL}/v1/storefront/downloads?token=${encodeURIComponent(token || "")}&sig=${encodeURIComponent(sig || "")}`,
  listProductReviews: (slug, productId) =>
    unwrapV2(
      v2Client.get(`/v1/storefront/products/${productId}/reviews`, {
        skipAuth: true,
        params: slug ? { slug } : undefined,
      })
    ),
  submitProductReview: (slug, productId, payload) =>
    unwrapV2(
      v2Client.post(`/v1/storefront/products/${productId}/reviews`, payload, {
        skipAuth: true,
        params: slug ? { slug } : undefined,
      })
    ),
  recordEvent: (slug, event) =>
    v2Client
      .post("/v1/events", event, {
        skipAuth: true,
        params: slug ? { slug } : undefined,
      })
      .catch(() => null),

  getPaymentLink: (slug) =>
    unwrapV2(v2Client.get(`/v1/pay/${slug}`, { skipAuth: true })),
  checkoutPaymentLink: (slug, payload) =>
    unwrapV2(v2Client.post(`/v1/pay/${slug}/checkout`, payload, { skipAuth: true, idempotent: true })),

  getPublicInvoice: (id) =>
    unwrapV2(v2Client.get(`/v1/invoices/${id}`, { skipAuth: true })),
  payPublicInvoice: (id, payload) =>
    unwrapV2(v2Client.post(`/v1/invoices/${id}/pay`, payload, { skipAuth: true, idempotent: true })),
};

export function triggerCsvDownload(blob, filename) {
  if (typeof window === "undefined") return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export { V2_API_BASE_URL, getV2Token, getActiveStoreId, hasV2Session };
