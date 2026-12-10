import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
import { catalogApi } from "../services/index.js";
import { useMerchant } from "../context/MerchantContext.jsx";
import { formatKobo } from "../utils/money.js";

export default function MerchantProducts() {
  const { activeStore, getLimit, notify } = useMerchant();
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const maxProducts = getLimit("max_products", 10);
  const currency = activeStore?.currency_code || "NGN";

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await catalogApi.listProducts({
        search: search || undefined,
        status: statusFilter || undefined,
        type: typeFilter || undefined,
        limit: 50,
      });
      setProducts(Array.isArray(res.data) ? res.data : []);
      setTotal(res.meta?.total ?? (Array.isArray(res.data) ? res.data.length : 0));
    } catch (err) {
      notify(err.message || "Failed to load products.", "error");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, typeFilter, notify]);

  useEffect(() => {
    const t = setTimeout(fetchProducts, 200);
    return () => clearTimeout(t);
  }, [fetchProducts]);

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}"?`)) return;
    try {
      await catalogApi.deleteProduct(product.id);
      notify("Product deleted.");
      fetchProducts();
    } catch (err) {
      notify(err.message || "Failed to delete product.", "error");
    }
  };

  return (
    <>
      <div className="tf-page-head">
        <div>
          <h1 className="tf-display">Products</h1>
          <p className="tf-label" style={{ marginTop: 4 }}>
            {total} of {maxProducts >= 99999 ? "Unlimited" : maxProducts} SKUs used on your plan
          </p>
        </div>

        <div className="tf-page-actions">
          <Link to="/dashboard/categories" className="tf-btn tf-btn-secondary">
            Categories
          </Link>
          <Link to="/dashboard/products/create" className="tf-btn tf-btn-primary">
            <Plus size={16} />
            <span>Add Product</span>
          </Link>
        </div>
      </div>

      <section className="tf-card">
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ position: "relative", flex: "1 1 240px" }}>
            <Search size={16} color="var(--tf-muted)" style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }} />
            <input
              className="tf-input"
              style={{ paddingLeft: 36 }}
              placeholder="Search products by name or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select className="tf-select" style={{ width: 160 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
          </select>

          <select className="tf-select" style={{ width: 160 }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="">All Types</option>
            <option value="physical">Physical</option>
            <option value="digital">Digital</option>
          </select>
        </div>

        {loading ? (
          <p className="tf-label">Loading catalog...</p>
        ) : products.length === 0 ? (
          <div className="tf-empty">
            <p className="tf-body-bold">No products found</p>
            <p className="tf-label">Add your first physical or digital product to start selling.</p>
            <Link to="/dashboard/products/create" className="tf-btn tf-btn-primary">
              <Plus size={16} />
              <span>Add Product</span>
            </Link>
          </div>
        ) : (
          <div className="tf-table-wrap">
            <table className="tf-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Inventory</th>
                  <th>Price</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const thumb = p.media?.[0]?.url || p.image_url;
                  const totalStock =
                    Array.isArray(p.variants) && p.variants.length > 0
                      ? p.variants.reduce((acc, v) => acc + (Number(v.stock_qty) || 0), 0)
                      : Number(p.stock_qty || 0);
                  return (
                    <tr key={p.id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={p.name}
                              style={{ width: 40, height: 40, borderRadius: 8, objectFit: "cover", background: "var(--tf-fill)" }}
                            />
                          ) : (
                            <div style={{ width: 40, height: 40, borderRadius: 8, background: "var(--tf-fill)" }} />
                          )}
                          <div>
                            <div className="tf-label-bold">{p.name}</div>
                            <div className="tf-label">/{p.slug}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="tf-chip tf-chip-neutral">{p.product_type || "physical"}</span>
                      </td>
                      <td>
                        <span className={`tf-chip ${p.status === "active" ? "tf-chip-success" : "tf-chip-warn"}`}>
                          {p.status}
                        </span>
                      </td>
                      <td>
                        <span>{totalStock} in stock</span>
                        {totalStock <= 5 && p.product_type !== "digital" && (
                          <span className="tf-chip tf-chip-warn" style={{ marginLeft: 8 }}>Low</span>
                        )}
                      </td>
                      <td className="tf-label-bold">{formatKobo(p.base_price_minor, currency)}</td>
                      <td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <Link to={`/dashboard/products/${p.id}`} className="tf-btn tf-btn-secondary" style={{ padding: "6px 10px" }}>
                            <Pencil size={14} />
                            <span>Edit</span>
                          </Link>
                          <button
                            type="button"
                            className="tf-btn tf-btn-danger"
                            style={{ padding: "6px 10px" }}
                            onClick={() => handleDelete(p)}
                            aria-label={`Delete ${p.name}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
