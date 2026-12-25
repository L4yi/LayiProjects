import { nairaToKobo, koboToNaira } from "../v2/utils/money.js";

/**
 * Normalize v2 category payload to TradeFlow Admin Categories UI shape.
 */
export function mapV2CategoryToUi(cat = {}, idx = 0) {
    const id = cat.id || cat.category_id || `cat-${idx}`;
    const isInactive = cat.is_active === false || String(cat.status || "").toLowerCase() === "inactive";
    return {
        id,
        code: cat.slug || id,
        name: cat.name || "Untitled Category",
        statusId: isInactive ? "2" : "1",
        status: isInactive ? "INACTIVE" : "ACTIVE",
        description: cat.description || "",
        image: cat.image_url || "",
        itemCount: cat.product_count !== undefined ? `${cat.product_count} Items` : "Catalog Item",
        createdAt: cat.created_at || "",
        updatedAt: cat.updated_at || "",
        isV2: true,
    };
}

/**
 * Convert TradeFlow UI category data into v2 POST /v1/merchant/categories body.
 */
export function mapUiCategoryToV2(input = {}) {
    const name = String(input.name || input.categoryName || "").trim();
    const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
    return {
        name,
        ...(slug ? { slug } : {}),
        ...(input.image || input.imageUrl ? { image_url: input.image || input.imageUrl } : {}),
    };
}

/**
 * Normalize v2 product payload (kobo minor prices) to TradeFlow Admin Products UI shape.
 */
export function mapV2ProductToUi(prod = {}, idx = 0) {
    const id = prod.id || `prd-${idx}`;
    const defaultVariant = Array.isArray(prod.variants) && prod.variants.length > 0 ? prod.variants[0] : null;
    const priceMinor = defaultVariant?.price_minor ?? prod.base_price_minor ?? 0;
    const priceNaira = koboToNaira(priceMinor);
    const statusStr = String(prod.status || "active").toUpperCase();
    const isDraft = statusStr === "DRAFT" || statusStr === "INACTIVE" || statusStr === "ARCHIVED";

    const firstMediaUrl =
        Array.isArray(prod.media) && prod.media.length > 0
            ? prod.media[0]?.url || prod.media[0]?.image_url
            : prod.image_url || prod.thumbnail_url || "";

    return {
        id,
        productId: id,
        code: prod.sku || defaultVariant?.sku || id,
        name: prod.name || "Untitled Product",
        categoryId: prod.category_id || "",
        categoryName: prod.category_name || prod.category?.name || "Retail",
        price: priceNaira,
        priceNum: priceNaira,
        priceMinor,
        variantId: defaultVariant?.id || id,
        stock: Number(defaultVariant?.stock_qty ?? prod.stock_qty ?? 0),
        statusId: isDraft ? "2" : "1",
        status: isDraft ? statusStr : "ACTIVE",
        description: prod.description_html || prod.description || "",
        image: firstMediaUrl,
        productType: prod.product_type || "physical",
        createdAt: prod.created_at || "",
        updatedAt: prod.updated_at || "",
        isV2: true,
    };
}

/**
 * Convert TradeFlow Admin Product modal form payload into v2 kobo payload.
 */
export function mapUiProductToV2(input = {}) {
    const name = String(input.name || input.productName || "").trim();
    const priceNaira = Number(input.price ?? input.productPrice ?? 0);
    const priceMinor = nairaToKobo(priceNaira);
    const stockQty = Math.max(0, Math.round(Number(input.stock ?? input.quantity ?? 10) || 0));
    const isInactive = String(input.statusId || "") === "2" || String(input.status || "").toUpperCase() === "INACTIVE";
    const imageUrl = String(input.image || input.imageUrl || "").trim();

    return {
        name,
        product_type: input.productType || "physical",
        base_price_minor: priceMinor,
        status: isInactive ? "draft" : "active",
        category_id: input.categoryId || undefined,
        description_html: input.description || "",
        ...(imageUrl ? { media: [{ url: imageUrl, is_primary: true }] } : {}),
        variants: [
            {
                title: "Default",
                price_minor: priceMinor,
                stock_qty: stockQty,
            },
        ],
    };
}

/**
 * Normalize v2 order payload (kobo amounts) into TradeFlow Admin Orders UI shape.
 */
export function mapV2OrderToUi(ord = {}) {
    const id = ord.id || ord.order_number || "";
    const customerObj = ord.customer || {};
    const customerName = customerObj.name || ord.customer_name || "Customer";
    const totalMinor = ord.total_minor ?? ord.subtotal_minor ?? 0;
    const fulfillment = String(ord.fulfillment_status || ord.status || "pending").toLowerCase();
    const paymentStatus = String(ord.payment_status || "pending").toLowerCase();

    let statusName = "Pending";
    let statusId = "4";
    if (fulfillment === "delivered") {
        statusName = "Delivered";
        statusId = "5";
    } else if (fulfillment === "shipped" || fulfillment === "in_transit") {
        statusName = "Shipped";
        statusId = "4";
    } else if (fulfillment === "cancelled" || fulfillment === "refunded") {
        statusName = "Refunded";
        statusId = "6";
    }

    const firstItem = Array.isArray(ord.items) && ord.items.length > 0 ? ord.items[0] : null;
    const addr = ord.shipping_address;
    const addressStr =
        typeof addr === "string"
            ? addr
            : [addr?.street, addr?.city, addr?.state].filter(Boolean).join(", ");

    return {
        id,
        code: ord.order_number || id,
        orderId: id,
        customerId: ord.customer_id || customerObj.id || "",
        customerName,
        name: customerName,
        email: customerObj.email || ord.customer_email || "",
        phone: customerObj.phone || ord.customer_phone || "",
        address: addressStr,
        productId: firstItem?.product_id || "",
        productName:
            firstItem
                ? `${firstItem.product_name || "Item"}${ord.items.length > 1 ? ` +${ord.items.length - 1}` : ""}`
                : "Storefront Order",
        price: koboToNaira(totalMinor),
        amount: koboToNaira(totalMinor),
        priceMinor: totalMinor,
        paymentMethod: ord.payment_channel || "Paystack",
        paymentStatus,
        fulfillmentStatus: fulfillment,
        statusId,
        status: statusName,
        statusName,
        createdAt: ord.created_at || "",
        updatedAt: ord.updated_at || "",
        isV2: true,
    };
}

/**
 * Map v2 merchant discount payload to TradeFlow Discounts UI item.
 */
export function mapV2DiscountToUi(d = {}) {
    const type = d.type === "fixed" ? "fixed" : "percentage";
    const value = type === "fixed" ? koboToNaira(d.value_minor ?? d.value ?? 0) : Number(d.value || 0);
    const minSubtotal = koboToNaira(d.min_spend_minor ?? 0);

    return {
        id: d.id,
        code: String(d.code || "").toUpperCase(),
        title: d.title || `${String(d.code || "").toUpperCase()} Offer`,
        type,
        value: Math.round(value),
        minSubtotal: Math.round(minSubtotal),
        maxUses: d.max_uses ?? null,
        usedCount: Number(d.used_count || 0),
        expiresAt: d.ends_at ? String(d.ends_at).slice(0, 10) : "",
        isActive: d.is_active !== false,
        createdAt: d.created_at || "",
        updatedAt: d.updated_at || "",
        isV2: true,
    };
}

/**
 * Map TradeFlow Discounts form payload into v2 POST/PATCH /v1/merchant/discounts payload.
 */
export function mapUiDiscountToV2(input = {}) {
    const type = input.type === "fixed" ? "fixed" : "percent";
    const numericVal = Math.max(1, Math.round(Number(input.value) || 0));
    const minSubtotalNaira = Math.max(0, Number(input.minSubtotal) || 0);

    return {
        mode: "voucher",
        code: String(input.code || "").trim().toUpperCase(),
        title: String(input.title || "").trim() || undefined,
        type,
        value: type === "fixed" ? nairaToKobo(numericVal) : numericVal,
        ...(type === "fixed" ? { value_minor: nairaToKobo(numericVal) } : {}),
        min_spend_minor: nairaToKobo(minSubtotalNaira),
        ...(input.maxUses ? { max_uses: Math.max(1, Math.round(Number(input.maxUses))) } : {}),
        ...(input.expiresAt ? { ends_at: input.expiresAt } : {}),
        is_active: input.isActive !== false,
    };
}

/**
 * Extract UI store meta fields from GET /v1/merchant/storefront/draft or GET /v1/storefront/resolve.
 */
export function mapV2StorefrontToMeta(payload = {}, fallbackMeta = {}) {
    const store = payload.store || {};
    const cfg = payload.draft_config || payload.published_config || payload.theme || {};
    const hero = cfg.hero || {};
    const contact = cfg.contact || {};

    return {
        ...fallbackMeta,
        storeId: store.id || fallbackMeta.storeId || "",
        storeName: store.name || cfg.store_name || fallbackMeta.storeName || "",
        storeSlug: store.slug || cfg.store_slug || fallbackMeta.storeSlug || "",
        announcementText: cfg.announcement_text ?? fallbackMeta.announcementText ?? "",
        heroHeadline: hero.headline ?? cfg.hero_headline ?? fallbackMeta.heroHeadline ?? "",
        heroSubheadline: hero.subheadline ?? cfg.hero_subheadline ?? fallbackMeta.heroSubheadline ?? "",
        supportPhone: contact.phone ?? fallbackMeta.supportPhone ?? "",
        storeAddress: contact.address ?? fallbackMeta.storeAddress ?? "",
        isPublished: payload.is_published !== undefined
            ? Boolean(payload.is_published)
            : (cfg.is_published !== undefined ? Boolean(cfg.is_published) : (fallbackMeta.isPublished ?? true)),
    };
}

/**
 * Build PATCH /v1/merchant/storefront/draft body from StorefrontSettings form state.
 */
export function mapMetaToV2StorefrontPatch(meta = {}) {
    return {
        draft_config: {
            store_name: meta.storeName,
            store_slug: meta.storeSlug,
            announcement_text: meta.announcementText || "",
            is_published: Boolean(meta.isPublished),
            hero: {
                headline: meta.heroHeadline || "",
                subheadline: meta.heroSubheadline || "",
            },
            contact: {
                phone: meta.supportPhone || "",
                address: meta.storeAddress || "",
            },
        },
    };
}
