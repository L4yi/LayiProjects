import React, { useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import { ShoppingBag, Search, X, Plus, Minus, CheckCircle2, Upload } from "lucide-react";
import { publicApi } from "../services/index.js";
import { formatKobo, calculateFeeSplit } from "../utils/money.js";
import "../../styles/v2-console.css";

export default function PublicStorefront() {
  const { slug } = useParams();

  const [storeData, setStoreData] = useState(null);
  const [products, setProducts] = useState([]);
  const [shippingZones, setShippingZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState([]);

  // Checkout state
  const [checkoutStep, setCheckoutStep] = useState("cart"); // cart | form | receipt
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [address, setAddress] = useState("");
  const [selectedZoneId, setSelectedZoneId] = useState("");
  const [paymentChannel, setPaymentChannel] = useState("paystack");
  const [discountCode, setDiscountCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [checkoutResult, setCheckoutResult] = useState(null);
  const [proofUrl, setProofUrl] = useState("");
  const [proofSubmitting, setProofSubmitting] = useState(false);

  const loadStore = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [sRes, cRes, zRes] = await Promise.all([
        publicApi.resolveStorefront(slug),
        publicApi.listStorefrontCatalog(slug, { limit: 60 }),
        publicApi.listStorefrontShippingZones(slug).catch(() => ({ data: [] })),
      ]);
      setStoreData(sRes.data);
      setProducts(Array.isArray(cRes.data) ? cRes.data : []);
      const zones = Array.isArray(zRes.data) ? zRes.data : [];
      setShippingZones(zones);
      if (zones.length > 0) setSelectedZoneId(zones[0].id);

      publicApi.recordEvent(slug, { event_type: "page_view", path: window.location.pathname });
    } catch (err) {
      setError(err.message || "Storefront not found.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadStore();
  }, [loadStore]);

  const theme = storeData?.theme || storeData?.published_config || storeData?.draft_config || {};
  const palette = theme.palette || { primary: "#11372A", background: "#FFFFFF", surface: "#F4F6F5", text: "#111827" };
  const features = theme.features || {};
  const currency = storeData?.store?.currency_code || storeData?.currency_code || "NGN";
  const storeName = storeData?.store?.name || storeData?.name || slug;
  const feePolicy = storeData?.store?.fee_split_policy || { mode: "customer_100", custom_pct: 0 };

  const addToCart = (product) => {
    const defaultVariant = product.variants?.[0];
    const variantId = defaultVariant?.id || product.id;
    const priceMinor = defaultVariant?.price_minor ?? product.base_price_minor ?? 0;

    setCart((prev) => {
      const existing = prev.find((i) => i.variant_id === variantId);
      if (existing) {
        return prev.map((i) => (i.variant_id === variantId ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { variant_id: variantId, product_id: product.id, name: product.name, price_minor: priceMinor, quantity: 1 }];
    });
    setCartOpen(true);
    setCheckoutStep("cart");
    publicApi.recordEvent(slug, { event_type: "add_to_cart", product_id: product.id });
  };

  const updateQty = (variantId, delta) => {
    setCart((prev) =>
      prev
        .map((i) => (i.variant_id === variantId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const subtotalMinor = cart.reduce((acc, i) => acc + i.price_minor * i.quantity, 0);
  const selectedZone = shippingZones.find((z) => z.id === selectedZoneId);
  const shippingMinor = selectedZone?.rate_minor || 0;
  const feeCalc = calculateFeeSplit({ subtotalMinor, shippingMinor, feeSplitPolicy: feePolicy });

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setSubmitting(true);
    publicApi.recordEvent(slug, { event_type: "checkout_started" });
    try {
      const res = await publicApi.checkoutStorefront(slug, {
        customer: { name: buyerName.trim(), email: buyerEmail.trim(), phone: buyerPhone.trim() },
        items: cart.map((i) => ({ variant_id: i.variant_id, quantity: i.quantity })),
        shipping_zone_id: selectedZoneId || undefined,
        shipping_address: address.trim() ? { street: address.trim() } : undefined,
        payment_channel: paymentChannel,
        ...(discountCode.trim() ? { discount_code: discountCode.trim().toUpperCase() } : {}),
      });
      setCheckoutResult(res.data);
      setCheckoutStep("receipt");
      setCart([]);
    } catch (err) {
      alert(err.message || "Checkout could not be completed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitProof = async (e) => {
    e.preventDefault();
    if (!checkoutResult?.order?.id || !proofUrl.trim()) return;
    setProofSubmitting(true);
    try {
      await publicApi.submitOrderProof(slug, checkoutResult.order.id, {
        file_url: proofUrl.trim(),
        file_key: `proofs/${Date.now()}`,
      });
      alert("Bank transfer receipt submitted for merchant verification.");
      setProofUrl("");
    } catch (err) {
      alert(err.message || "Could not submit proof.");
    } finally {
      setProofSubmitting(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchSearch = !search.trim() || (p.name || "").toLowerCase().includes(search.trim().toLowerCase());
    const matchCat = !categoryFilter || p.category_id === categoryFilter;
    return matchSearch && matchCat;
  });

  if (loading) {
    return (
      <div className="tf-v2-root" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p className="tf-body-bold">Loading storefront...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="tf-v2-root" style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
        <div className="tf-card" style={{ maxWidth: 440 }}>
          <h1 className="tf-heading">Store Unavailable</h1>
          <p className="tf-label">{error}</p>
        </div>
      </div>
    );
  }

  const cartCount = cart.reduce((a, b) => a + b.quantity, 0);

  return (
    <div className="tf-v2-root" style={{ background: palette.background || "#FFFFFF", color: palette.text || "#111827" }}>
      {features.show_announcement_bar !== false && (
        <div style={{ background: palette.primary || "#11372A", color: "#FFFFFF", padding: "9px 20px", textAlign: "center", fontSize: 13, fontWeight: 700 }}>
          {features.announcement_text || "Nationwide delivery available across Nigeria"}
        </div>
      )}

      <header style={{ background: palette.background || "#FFFFFF", borderBottom: "1px solid var(--tf-line)", position: "sticky", top: 0, zIndex: 20 }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "14px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
          <span className="tf-heading" style={{ color: palette.text }}>{storeName}</span>

          {features.show_search_bar !== false && (
            <div style={{ position: "relative", flex: "1 1 240px", maxWidth: 420 }}>
              <Search size={15} color="var(--tf-muted)" style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }} />
              <input
                className="tf-input"
                style={{ paddingLeft: 34 }}
                placeholder="Search products..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  if (e.target.value.length >= 3) {
                    publicApi.recordEvent(slug, { event_type: "search", search_query: e.target.value });
                  }
                }}
              />
            </div>
          )}

          <button
            type="button"
            className="tf-btn"
            style={{ background: palette.primary || "#11372A", color: "#FFFFFF" }}
            onClick={() => setCartOpen(true)}
          >
            <ShoppingBag size={16} />
            <span>Cart ({cartCount})</span>
          </button>
        </div>
      </header>

      <main style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 20px", display: "flex", flexDirection: "column", gap: 28 }}>
        {/* Hero */}
        <section style={{ background: palette.surface || "#F4F6F5", borderRadius: 14, padding: "36px 28px", display: "flex", flexDirection: "column", gap: 12 }}>
          <h1 className="tf-display" style={{ color: palette.text }}>
            {theme.hero?.headline || `Welcome to ${storeName}`}
          </h1>
          <p className="tf-body" style={{ maxWidth: 600, opacity: 0.8 }}>
            {theme.hero?.subheadline || "Curated products delivered nationwide."}
          </p>
          <div>
            <a
              href="#catalog"
              className="tf-btn"
              style={{ background: palette.primary || "#11372A", color: "#FFFFFF" }}
            >
              {theme.hero?.cta_label || "Shop Now"}
            </a>
          </div>
        </section>

        {/* Catalog */}
        <section id="catalog" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 className="tf-heading" style={{ color: palette.text }}>Products ({filteredProducts.length})</h2>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="tf-empty">
              <p className="tf-body-bold">No products available right now</p>
              <p className="tf-label">Check back soon or clear your search filter.</p>
            </div>
          ) : (
            <div className="tf-grid-4">
              {filteredProducts.map((p) => {
                const img = p.media?.[0]?.url || p.image_url;
                return (
                  <article key={p.id} className="tf-card" style={{ background: palette.surface || "#F4F6F5", padding: 14 }}>
                    {img ? (
                      <img src={img} alt={p.name} style={{ width: "100%", aspectRatio: "4 / 4", objectFit: "cover", borderRadius: 10 }} />
                    ) : (
                      <div style={{ width: "100%", aspectRatio: "4 / 4", borderRadius: 10, background: "var(--tf-line)" }} />
                    )}
                    <div className="tf-body-bold" style={{ color: palette.text }}>{p.name}</div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span className="tf-heading" style={{ color: palette.primary || "#11372A" }}>
                        {formatKobo(p.base_price_minor || 0, currency)}
                      </span>
                      {p.compare_at_minor > p.base_price_minor && (
                        <span className="tf-label" style={{ textDecoration: "line-through" }}>
                          {formatKobo(p.compare_at_minor, currency)}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="tf-btn"
                      style={{ background: palette.primary || "#11372A", color: "#FFFFFF", width: "100%" }}
                      onClick={() => addToCart(p)}
                    >
                      Add to Cart
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {storeData?.about_page_html && (
          <section className="tf-card" style={{ background: palette.surface || "#F4F6F5" }}>
            <h2 className="tf-heading">About {storeName}</h2>
            <p className="tf-body">{storeData.about_page_html}</p>
          </section>
        )}
      </main>

      {/* Cart & Checkout Modal */}
      {cartOpen && (
        <div className="tf-overlay" onClick={() => setCartOpen(false)}>
          <div className="tf-modal" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 className="tf-heading">
                {checkoutStep === "cart" ? "Your Cart" : checkoutStep === "form" ? "Checkout" : "Order Placed"}
              </h2>
              <button type="button" className="tf-btn tf-btn-ghost" onClick={() => setCartOpen(false)}>
                <X size={18} />
              </button>
            </div>

            {checkoutStep === "cart" && (
              <>
                {cart.length === 0 ? (
                  <p className="tf-label">Your cart is empty.</p>
                ) : (
                  <>
                    {cart.map((item) => (
                      <div key={item.variant_id} className="tf-card-subtle" style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                        <div>
                          <div className="tf-label-bold">{item.name}</div>
                          <div className="tf-label">{formatKobo(item.price_minor, currency)}</div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <button type="button" className="tf-btn tf-btn-secondary" style={{ padding: "6px" }} onClick={() => updateQty(item.variant_id, -1)}><Minus size={13} /></button>
                          <span className="tf-label-bold">{item.quantity}</span>
                          <button type="button" className="tf-btn tf-btn-secondary" style={{ padding: "6px" }} onClick={() => updateQty(item.variant_id, 1)}><Plus size={13} /></button>
                        </div>
                      </div>
                    ))}
                    <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 6 }}>
                      <span className="tf-body-bold">Subtotal</span>
                      <span className="tf-heading">{formatKobo(subtotalMinor, currency)}</span>
                    </div>
                    <button type="button" className="tf-btn tf-btn-primary" onClick={() => setCheckoutStep("form")}>
                      Continue to Checkout
                    </button>
                  </>
                )}
              </>
            )}

            {checkoutStep === "form" && (
              <form onSubmit={handleCheckout} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div className="tf-grid-2">
                  <input className="tf-input" required placeholder="Full Name" value={buyerName} onChange={(e) => setBuyerName(e.target.value)} />
                  <input className="tf-input" type="email" required placeholder="Email Address" value={buyerEmail} onChange={(e) => setBuyerEmail(e.target.value)} />
                </div>
                <input className="tf-input" placeholder="Phone Number" value={buyerPhone} onChange={(e) => setBuyerPhone(e.target.value)} />
                <input className="tf-input" placeholder="Delivery Address" value={address} onChange={(e) => setAddress(e.target.value)} />

                {shippingZones.length > 0 && (
                  <select className="tf-select" value={selectedZoneId} onChange={(e) => setSelectedZoneId(e.target.value)}>
                    {shippingZones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name} ({formatKobo(z.rate_minor || 0, currency)})
                      </option>
                    ))}
                  </select>
                )}

                <div className="tf-grid-2">
                  <select className="tf-select" value={paymentChannel} onChange={(e) => setPaymentChannel(e.target.value)}>
                    <option value="paystack">Paystack Online</option>
                    <option value="manual_transfer">Manual Bank Transfer</option>
                    <option value="cod">Cash on Delivery</option>
                  </select>
                  <input className="tf-input" placeholder="Voucher Code (optional)" value={discountCode} onChange={(e) => setDiscountCode(e.target.value)} />
                </div>

                <div className="tf-card-subtle">
                  <div style={{ display: "flex", justifyContent: "space-between" }}><span className="tf-label">Subtotal</span><span>{formatKobo(subtotalMinor, currency)}</span></div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}><span className="tf-label">Shipping</span><span>{formatKobo(shippingMinor, currency)}</span></div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}><span className="tf-label">Processing Fee</span><span>{formatKobo(feeCalc.buyerFeeMinor, currency)}</span></div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}><span className="tf-body-bold">Total Due</span><span className="tf-heading">{formatKobo(feeCalc.buyerTotalMinor, currency)}</span></div>
                </div>

                <div style={{ display: "flex", gap: 8 }}>
                  <button type="button" className="tf-btn tf-btn-secondary" onClick={() => setCheckoutStep("cart")}>Back</button>
                  <button type="submit" className="tf-btn tf-btn-primary" style={{ flex: 1 }} disabled={submitting}>
                    {submitting ? "Processing..." : "Place Order"}
                  </button>
                </div>
              </form>
            )}

            {checkoutStep === "receipt" && checkoutResult && (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <CheckCircle2 size={20} color="var(--tf-emerald)" />
                  <span className="tf-body-bold">Order {checkoutResult.order?.order_number || checkoutResult.order_number} created</span>
                </div>
                <p className="tf-label">
                  Amount Due: {formatKobo(checkoutResult.order?.total_paid_minor ?? checkoutResult.total_paid_minor ?? 0, currency)}
                </p>

                {checkoutResult.payment?.authorization_url && (
                  <a href={checkoutResult.payment.authorization_url} target="_blank" rel="noreferrer" className="tf-btn tf-btn-primary">
                    Complete Payment on Paystack
                  </a>
                )}

                {paymentChannel === "manual_transfer" && (
                  <form onSubmit={handleSubmitProof} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <label className="tf-label-bold">Submit Transfer Receipt URL</label>
                    <input className="tf-input" required placeholder="https://.../receipt.jpg" value={proofUrl} onChange={(e) => setProofUrl(e.target.value)} />
                    <button type="submit" className="tf-btn tf-btn-secondary" disabled={proofSubmitting}>
                      <Upload size={15} />
                      <span>{proofSubmitting ? "Submitting..." : "Submit Transfer Proof"}</span>
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
