import React, { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { ArrowLeft, Sparkles, Plus, Trash2, ChevronDown, ChevronRight, Upload } from "lucide-react";
import { catalogApi, aiApi } from "../services/index.js";
import { useMerchant } from "../context/MerchantContext.jsx";
import { nairaToKobo, koboToNaira } from "../utils/money.js";

export default function MerchantProductEditor() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { getLimit, refreshBootstrap, notify } = useMerchant();

  const maxImages = getLimit("max_images_per_product", 2);

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [aiWriting, setAiWriting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [showNewCat, setShowNewCat] = useState(false);

  const [productType, setProductType] = useState("physical");
  const [status, setStatus] = useState("active");
  const [name, setName] = useState("");
  const [priceNaira, setPriceNaira] = useState("");
  const [compareAtNaira, setCompareAtNaira] = useState("");
  const [stockQty, setStockQty] = useState("10");
  const [categoryId, setCategoryId] = useState("");
  const [descriptionHtml, setDescriptionHtml] = useState("");
  const [digitalFileKey, setDigitalFileKey] = useState("");
  const [media, setMedia] = useState([]);
  const [imageUrlInput, setImageUrlInput] = useState("");

  const [variants, setVariants] = useState([]);
  const [customFields, setCustomFields] = useState([]);
  const [weightG, setWeightG] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDesc, setSeoDesc] = useState("");

  useEffect(() => {
    catalogApi.listCategories().then((res) => {
      setCategories(Array.isArray(res.data) ? res.data : []);
    }).catch(() => {});

    if (isEdit) {
      catalogApi
        .getProduct(id)
        .then((res) => {
          const p = res.data;
          if (!p) return;
          setProductType(p.product_type || "physical");
          setStatus(p.status || "active");
          setName(p.name || "");
          setPriceNaira(String(koboToNaira(p.base_price_minor || 0)));
          setCompareAtNaira(p.compare_at_minor ? String(koboToNaira(p.compare_at_minor)) : "");
          setStockQty(String(p.stock_qty ?? p.variants?.[0]?.stock_qty ?? 0));
          setCategoryId(p.category_id || "");
          setDescriptionHtml(p.description_html || "");
          setDigitalFileKey(p.digital_file_key || "");
          setMedia(Array.isArray(p.media) ? p.media : []);
          if (Array.isArray(p.variants) && p.variants.length > 0) {
            setVariants(
              p.variants.map((v) => ({
                sku: v.sku || "",
                optionLabel: Object.entries(v.options_json || {})
                  .map(([k, val]) => `${k}:${val}`)
                  .join(", "),
                priceNaira: String(koboToNaira(v.price_minor || p.base_price_minor || 0)),
                stockQty: String(v.stock_qty ?? 0),
              }))
            );
          }
          if (Array.isArray(p.custom_fields_schema)) {
            setCustomFields(p.custom_fields_schema);
          }
          setWeightG(p.dimensions_json?.weight_g ? String(p.dimensions_json.weight_g) : "");
          setSeoTitle(p.seo_json?.title || "");
          setSeoDesc(p.seo_json?.description || "");
        })
        .catch((err) => notify(err.message || "Failed to load product.", "error"))
        .finally(() => setLoading(false));
    }
  }, [id, isEdit, notify]);

  const handleQuickCreateCategory = async () => {
    if (!newCatName.trim()) return;
    try {
      const slug = newCatName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const res = await catalogApi.createCategory({ name: newCatName.trim(), slug });
      const created = res.data;
      setCategories((prev) => [...prev, created]);
      setCategoryId(created.id);
      setNewCatName("");
      setShowNewCat(false);
      notify("Category created.");
    } catch (err) {
      notify(err.message || "Failed to create category.", "error");
    }
  };

  const handleAiWrite = async () => {
    if (!name.trim()) {
      notify("Enter a product name first so AI Write can draft copy.", "error");
      return;
    }
    setAiWriting(true);
    try {
      const catObj = categories.find((c) => c.id === categoryId);
      const res = await aiApi.writeProduct({
        name: name.trim(),
        category: catObj?.name || "General",
        product_type: productType,
        price_minor: nairaToKobo(priceNaira || 0),
      });
      const d = res.data || {};
      if (d.description_html) {
        const plain = String(d.description_html)
          .replace(/<\/p>\s*<p>/gi, "\n\n")
          .replace(/<br\s*\/?>/gi, "\n")
          .replace(/<\/li>\s*<li>/gi, "\n- ")
          .replace(/<[^>]+>/g, "")
          .trim();
        setDescriptionHtml(plain);
      }
      if (d.seo_title || d.seo?.title) setSeoTitle(d.seo_title || d.seo.title);
      if (d.seo_description || d.seo?.description) setSeoDesc(d.seo_description || d.seo.description);
      notify("AI product description and SEO drafted.");
    } catch (err) {
      notify(err.message || "AI Write unavailable.", "error");
    } finally {
      setAiWriting(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (media.length >= maxImages) {
      notify(`Plan limit reached (${maxImages} images per product). Upgrade to add more.`, "error");
      return;
    }
    setUploading(true);
    try {
      const uploaded = await catalogApi.uploadFileViaPresign(file, "product_image", isEdit ? id : undefined);
      setMedia((prev) => [
        ...prev,
        {
          object_key: uploaded.object_key || `uploads/${file.name}`,
          url: uploaded.public_url || uploaded.url || URL.createObjectURL(file),
          mime_type: file.type,
          size_bytes: file.size,
        },
      ]);
      notify("Image uploaded.");
    } catch (err) {
      notify(err.message || "Upload failed.", "error");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const addImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (media.length >= maxImages) {
      notify(`Plan limit reached (${maxImages} images per product).`, "error");
      return;
    }
    setMedia((prev) => [...prev, { object_key: `ext/${Date.now()}`, url: trimmed, mime_type: "image/jpeg", size_bytes: 0 }]);
    setImageUrlInput("");
  };

  const handleSubmit = async (e, overrideStatus) => {
    if (e) e.preventDefault();
    if (!name.trim()) {
      notify("Product name is required.", "error");
      return;
    }
    const basePriceMinor = nairaToKobo(priceNaira);
    if (basePriceMinor <= 0) {
      notify("Selling price must be greater than zero.", "error");
      return;
    }

    setSaving(true);
    try {
      const parsedVariants = variants.length
        ? variants.map((v, i) => {
            const opts = {};
            (v.optionLabel || "")
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
              .forEach((pair) => {
                const [k, val] = pair.split(":").map((x) => x.trim());
                if (k && val) opts[k] = val;
              });
            return {
              sku: v.sku || `${name.slice(0, 4).toUpperCase()}-${i + 1}`,
              options_json: opts,
              price_minor: nairaToKobo(v.priceNaira || priceNaira),
              stock_qty: Math.max(0, parseInt(v.stockQty || stockQty || "0", 10)),
              is_default: i === 0,
            };
          })
        : undefined;

      const payload = {
        name: name.trim(),
        product_type: productType,
        status: overrideStatus || status,
        category_id: categoryId || null,
        base_price_minor: basePriceMinor,
        compare_at_minor: compareAtNaira ? nairaToKobo(compareAtNaira) : null,
        stock_qty: Math.max(0, parseInt(stockQty || "0", 10)),
        description_html: descriptionHtml,
        digital_file_key: productType === "digital" ? digitalFileKey.trim() || null : null,
        media,
        ...(parsedVariants ? { variants: parsedVariants } : {}),
        ...(customFields.length ? { custom_fields_schema: customFields } : {}),
        ...(weightG ? { dimensions_json: { weight_g: Number(weightG) } } : {}),
        ...(seoTitle || seoDesc ? { seo_json: { title: seoTitle, description: seoDesc } } : {}),
      };

      if (isEdit) {
        await catalogApi.updateProduct(id, payload);
        notify("Product updated.");
      } else {
        await catalogApi.createProduct(payload);
        notify("Product created.");
        refreshBootstrap();
      }
      navigate("/dashboard/products");
    } catch (err) {
      notify(err.message || "Could not save product.", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="tf-card"><p className="tf-label">Loading product...</p></div>;
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div className="tf-page-head">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Link to="/dashboard/products" className="tf-btn tf-btn-secondary" style={{ padding: "8px 10px" }}>
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="tf-display">{isEdit ? "Edit Product" : "Add Product"}</h1>
            <p className="tf-label">Only product name and selling price are required to publish.</p>
          </div>
        </div>

        <div className="tf-page-actions">
          <button type="button" className="tf-btn tf-btn-secondary" disabled={saving} onClick={() => handleSubmit(null, "draft")}>
            Save as Draft
          </button>
          <button type="submit" className="tf-btn tf-btn-primary" disabled={saving} onClick={() => setStatus("active")}>
            {saving ? "Saving..." : isEdit ? "Update Product" : "Publish Product"}
          </button>
        </div>
      </div>

      {/* Physical vs Digital Mode Toggle */}
      <div className="tf-card" style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
        <div className="tf-tabs">
          <button type="button" className={`tf-tab ${productType === "physical" ? "active" : ""}`} onClick={() => setProductType("physical")}>
            Physical Product
          </button>
          <button type="button" className={`tf-tab ${productType === "digital" ? "active" : ""}`} onClick={() => setProductType("digital")}>
            Digital Download
          </button>
        </div>
        <div className="tf-tabs">
          <button type="button" className={`tf-tab ${status === "active" ? "active" : ""}`} onClick={() => setStatus("active")}>
            Published
          </button>
          <button type="button" className={`tf-tab ${status === "draft" ? "active" : ""}`} onClick={() => setStatus("draft")}>
            Draft
          </button>
        </div>
      </div>

      <div className="tf-grid-split">
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <section className="tf-card">
            <div className="tf-field">
              <label className="tf-label-bold">Product Name *</label>
              <input className="tf-input" required placeholder="Lagos Linen Agbada Set" value={name} onChange={(e) => setName(e.target.value)} />
            </div>

            <div className="tf-grid-2">
              <div className="tf-field">
                <label className="tf-label-bold">Selling Price (₦) *</label>
                <input className="tf-input" type="number" min="1" step="0.01" required placeholder="45000" value={priceNaira} onChange={(e) => setPriceNaira(e.target.value)} />
              </div>

              <div className="tf-field">
                <label className="tf-label-bold">Units in Stock</label>
                <input className="tf-input" type="number" min="0" value={stockQty} onChange={(e) => setStockQty(e.target.value)} />
              </div>
            </div>

            {productType === "digital" && (
              <div className="tf-field">
                <label className="tf-label-bold">Digital File URL / Storage Key *</label>
                <input
                  className="tf-input"
                  placeholder="digital/ebook-v1.pdf or https://..."
                  value={digitalFileKey}
                  onChange={(e) => setDigitalFileKey(e.target.value)}
                />
              </div>
            )}

            <div className="tf-field">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label className="tf-label-bold">Description</label>
                <button type="button" className="tf-btn tf-btn-secondary" style={{ padding: "6px 11px" }} disabled={aiWriting} onClick={handleAiWrite}>
                  <Sparkles size={14} />
                  <span>{aiWriting ? "Writing..." : "AI Write"}</span>
                </button>
              </div>
              <textarea
                className="tf-textarea"
                rows={5}
                placeholder="Describe materials, fit, delivery timelines, or what is included..."
                value={descriptionHtml}
                onChange={(e) => setDescriptionHtml(e.target.value)}
              />
            </div>
          </section>

          {/* Progressive Disclosure: Advanced Options */}
          <section className="tf-card">
            <button
              type="button"
              className="tf-nav-group-btn"
              style={{ padding: 0, color: "var(--tf-ink)" }}
              onClick={() => setShowAdvanced((v) => !v)}
            >
              <span className="tf-heading">Advanced Options (Variants, Custom Inputs, SEO)</span>
              {showAdvanced ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
            </button>

            {showAdvanced && (
              <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 6 }}>
                <div className="tf-grid-2">
                  <div className="tf-field">
                    <label className="tf-label-bold">Compare-at Price (₦)</label>
                    <input className="tf-input" type="number" min="0" placeholder="55000" value={compareAtNaira} onChange={(e) => setCompareAtNaira(e.target.value)} />
                  </div>
                  {productType === "physical" && (
                    <div className="tf-field">
                      <label className="tf-label-bold">Weight (grams)</label>
                      <input className="tf-input" type="number" min="0" placeholder="650" value={weightG} onChange={(e) => setWeightG(e.target.value)} />
                    </div>
                  )}
                </div>

                {/* Variants */}
                <div className="tf-card-subtle">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="tf-label-bold">Product Variants</span>
                    <button
                      type="button"
                      className="tf-btn tf-btn-secondary"
                      style={{ padding: "6px 10px" }}
                      onClick={() => setVariants((prev) => [...prev, { sku: "", optionLabel: "Size:L", priceNaira: priceNaira || "", stockQty: "10" }])}
                    >
                      <Plus size={14} />
                      <span>Add Variant</span>
                    </button>
                  </div>
                  {variants.map((v, idx) => (
                    <div key={idx} className="tf-grid-4" style={{ alignItems: "center" }}>
                      <input className="tf-input" placeholder="SKU" value={v.sku} onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, sku: e.target.value } : x)))} />
                      <input className="tf-input" placeholder="Size:XL, Color:Green" value={v.optionLabel} onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, optionLabel: e.target.value } : x)))} />
                      <input className="tf-input" type="number" placeholder="Price ₦" value={v.priceNaira} onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, priceNaira: e.target.value } : x)))} />
                      <div style={{ display: "flex", gap: 6 }}>
                        <input className="tf-input" type="number" placeholder="Qty" value={v.stockQty} onChange={(e) => setVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, stockQty: e.target.value } : x)))} />
                        <button type="button" className="tf-btn tf-btn-danger" style={{ padding: "8px" }} onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Custom Buyer Inputs (Tailoring/Engraving) */}
                <div className="tf-card-subtle">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="tf-label-bold">Custom Buyer Input Fields</span>
                    <button
                      type="button"
                      className="tf-btn tf-btn-secondary"
                      style={{ padding: "6px 10px" }}
                      onClick={() => setCustomFields((prev) => [...prev, { key: `field_${prev.length + 1}`, label: "Measurements", type: "text", required: false }])}
                    >
                      <Plus size={14} />
                      <span>Add Field</span>
                    </button>
                  </div>
                  {customFields.map((f, idx) => (
                    <div key={idx} className="tf-grid-3" style={{ alignItems: "center" }}>
                      <input className="tf-input" placeholder="Label (e.g. Chest Size)" value={f.label} onChange={(e) => setCustomFields((prev) => prev.map((x, i) => (i === idx ? { ...x, label: e.target.value, key: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "_") } : x)))} />
                      <select className="tf-select" value={f.type} onChange={(e) => setCustomFields((prev) => prev.map((x, i) => (i === idx ? { ...x, type: e.target.value } : x)))}>
                        <option value="text">Text</option>
                        <option value="number">Number</option>
                      </select>
                      <button type="button" className="tf-btn tf-btn-danger" onClick={() => setCustomFields((prev) => prev.filter((_, i) => i !== idx))}>
                        Remove
                      </button>
                    </div>
                  ))}
                </div>

                {/* SEO */}
                <div className="tf-grid-2">
                  <div className="tf-field">
                    <label className="tf-label-bold">SEO Page Title</label>
                    <input className="tf-input" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} />
                  </div>
                  <div className="tf-field">
                    <label className="tf-label-bold">SEO Meta Description</label>
                    <input className="tf-input" value={seoDesc} onChange={(e) => setSeoDesc(e.target.value)} />
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Images */}
          <section className="tf-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 className="tf-heading">Product Images</h2>
              <span className="tf-label-bold">
                {media.length} / {maxImages}
              </span>
            </div>

            <label className="tf-btn tf-btn-secondary" style={{ width: "100%" }}>
              <Upload size={15} />
              <span>{uploading ? "Uploading..." : "Upload Image"}</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handleFileUpload} disabled={uploading || media.length >= maxImages} />
            </label>

            <div style={{ display: "flex", gap: 6 }}>
              <input className="tf-input" placeholder="Or paste image URL" value={imageUrlInput} onChange={(e) => setImageUrlInput(e.target.value)} />
              <button type="button" className="tf-btn tf-btn-secondary" onClick={addImageUrl}>Add</button>
            </div>

            {media.length > 0 && (
              <div className="tf-grid-2">
                {media.map((m, idx) => (
                  <div key={idx} style={{ position: "relative" }}>
                    <img src={m.url} alt="" style={{ width: "100%", height: 110, objectFit: "cover", borderRadius: 10, background: "var(--tf-fill)" }} />
                    <button
                      type="button"
                      className="tf-btn tf-btn-danger"
                      style={{ position: "absolute", top: 6, right: 6, padding: "4px 6px" }}
                      onClick={() => setMedia((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Category */}
          <section className="tf-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 className="tf-heading">Category</h2>
              <button type="button" className="tf-btn tf-btn-ghost" onClick={() => setShowNewCat((v) => !v)}>
                + New
              </button>
            </div>
            <select className="tf-select" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">Uncategorized</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {showNewCat && (
              <div style={{ display: "flex", gap: 6 }}>
                <input className="tf-input" placeholder="Category name" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} />
                <button type="button" className="tf-btn tf-btn-primary" onClick={handleQuickCreateCategory}>
                  Save
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </form>
  );
}
