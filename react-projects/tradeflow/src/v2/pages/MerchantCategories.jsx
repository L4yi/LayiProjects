import React, { useState, useEffect, useCallback } from "react";
import { Plus } from "lucide-react";
import { catalogApi } from "../services/index.js";
import { useMerchant } from "../context/MerchantContext.jsx";

export default function MerchantCategories() {
  const { refreshBootstrap, notify } = useMerchant();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await catalogApi.listCategories();
      setCategories(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      notify(err.message || "Could not load categories.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      const finalSlug = (slug || name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      await catalogApi.createCategory({ name: name.trim(), slug: finalSlug });
      setName("");
      setSlug("");
      notify("Category created.");
      refreshBootstrap();
      load();
    } catch (err) {
      notify(err.message || "Failed to create category.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="tf-page-head">
        <div>
          <h1 className="tf-display">Categories</h1>
          <p className="tf-label" style={{ marginTop: 4 }}>Group products into collections on your storefront.</p>
        </div>
      </div>

      <div className="tf-grid-split">
        <section className="tf-card">
          <h2 className="tf-heading">All Categories ({categories.length})</h2>
          {loading ? (
            <p className="tf-label">Loading...</p>
          ) : categories.length === 0 ? (
            <div className="tf-empty">
              <p className="tf-body-bold">No categories yet</p>
              <p className="tf-label">Create a category on the right to organize your storefront.</p>
            </div>
          ) : (
            <div className="tf-table-wrap">
              <table className="tf-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Collection URL</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat) => (
                    <tr key={cat.id}>
                      <td className="tf-label-bold">{cat.name}</td>
                      <td className="tf-label">/collections/{cat.slug}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <form className="tf-card" onSubmit={handleCreate}>
          <h2 className="tf-heading">New Category</h2>
          <div className="tf-field">
            <label className="tf-label-bold">Category Name</label>
            <input
              className="tf-input"
              required
              placeholder="Ready to Wear"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
              }}
            />
          </div>
          <div className="tf-field">
            <label className="tf-label-bold">URL Slug</label>
            <input className="tf-input" placeholder="ready-to-wear" value={slug} onChange={(e) => setSlug(e.target.value)} />
            <span className="tf-label">Preview: /collections/{slug || "slug"}</span>
          </div>
          <button type="submit" className="tf-btn tf-btn-primary" disabled={submitting}>
            <Plus size={16} />
            <span>{submitting ? "Creating..." : "Create Category"}</span>
          </button>
        </form>
      </div>
    </>
  );
}
