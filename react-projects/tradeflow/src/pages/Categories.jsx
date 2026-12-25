import React, { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { CategorySlideDrawer } from "../components/drawers";
import { PageHeader, TableCard, StatusModal, LoadingSpinner } from "../components/common";
import categoryService, { inferCategoryIcon } from "../services/categoryService";
import setupService from "../services/setupService";
import { getSessionUser } from "../utils/session";
import { canManageCatalog } from "../utils/permissions";
import { hasV2Session } from "../v2/api/v2Client";
import { catalogApi } from "../v2/services/index";
import { mapV2CategoryToUi, mapUiCategoryToV2 } from "../utils/v2Adapters";

export default function Categories() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [categoriesList, setCategoriesList] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [hasNetworkError, setHasNetworkError] = useState(false);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [selectedCat, setSelectedCat] = useState(null);
    const [drawerTitle, setDrawerTitle] = useState("Edit Category");
    const [drawerError, setDrawerError] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [searchQuery, setSearchQuery] = useState(searchParams.get("search") || "");
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [modalData, setModalData] = useState({ title: "", message: "", type: "success" });
    const [catToDelete, setCatToDelete] = useState(null);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    // Sync search from URL
    useEffect(() => {
        const urlSearch = searchParams.get("search");
        if (urlSearch !== null) {
            setSearchQuery(urlSearch);
        }
    }, [searchParams]);

    const loadCategories = async () => {
        setIsLoading(true);
        setHasNetworkError(false);
        try {
            if (hasV2Session()) {
                const res = await catalogApi.listCategories();
                const items = Array.isArray(res?.data) ? res.data : [];
                setCategoriesList(items.map(mapV2CategoryToUi));
                return;
            }
            const result = await categoryService.fetchAllCategories();
            if (result?.success && Array.isArray(result?.data)) {
                const mapped = result.data.map((cat, idx) => ({
                    id: cat.categories_id || cat.categoryId || `cat-${idx}`,
                    code: cat.categories_id || cat.categoryId || `#CAT-${idx + 101}`,
                    name: cat.categories_name || cat.categoryName || "Untitled Category",
                    statusId: String(cat.status_id || cat.statusId || ""),
                    status: cat.status_name || (String(cat.status_id) === "2" ? "INACTIVE" : String(cat.status_id) === "3" ? "PENDING" : "ACTIVE"),
                    description: cat.description || "",
                    image: cat.image || cat.imageUrl || cat.category_image || cat.categoryImage || cat.image_url || "",
                    icon: inferCategoryIcon(cat.categories_name || cat.categoryName),
                    itemCount: "Catalog Item",
                    createdAt: cat.created_at,
                    updatedAt: cat.updated_at
                }));
                setCategoriesList(mapped);
            } else {
                setCategoriesList([]);
                const msg = String(result?.message || "").toLowerCase();
                const isRealNetworkError = msg.includes("failed to fetch") || msg.includes("network") || msg.includes("timeout") || msg.includes("server error");
                if (isRealNetworkError) {
                    setHasNetworkError(true);
                }
            }
        } catch {
            setHasNetworkError(true);
            setCategoriesList([]);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadCategories();
    }, []);

    const searchDebounceRef = useRef(null);
    const handleSearchChange = (val) => {
        setSearchQuery(val);
        clearTimeout(searchDebounceRef.current);
        searchDebounceRef.current = setTimeout(() => {
            if (val.trim()) {
                setSearchParams({ search: val.trim() });
            } else {
                setSearchParams({});
            }
        }, 300);
    };

    const handleOpenEdit = (cat) => {
        setSelectedCat({ ...cat });
        setDrawerTitle(cat ? `Edit Category - ${cat.name}` : "Create New Category");
        setDrawerError("");
        setDrawerOpen(true);
    };

    const handleOpenAdd = () => {
        setSelectedCat({
            name: "",
            categoryName: "",
            code: "",
            icon: "bi bi-tag",
            status: "",
            statusId: "1",
            description: "",
            image: "",
            imageUrl: "",
            itemCount: "Catalog Item"
        });
        setDrawerTitle("Create New Category");
        setDrawerError("");
        setDrawerOpen(true);
    };

    const handleSaveCategory = async (categoryData) => {
        setIsSaving(true);
        setDrawerError("");

        const catName = categoryData.name || categoryData.categoryName || "";
        const catId = categoryData.id || categoryData.categoryId || categoryData.categories_id || categoryData.code || "";
        const isUpdate = Boolean(catId);

        const payload = {
            ...categoryData,
            id: catId,
            categoryId: catId,
            name: catName,
            categoryName: catName,
            statusId: categoryData.statusId || "1"
        };

        let result;
        if (hasV2Session()) {
            if (isUpdate) {
                setIsSaving(false);
                setDrawerError("Editing existing v2 category metadata is not yet supported by the API.");
                return;
            }
            try {
                const res = await catalogApi.createCategory(mapUiCategoryToV2(payload));
                result = { success: true, message: res?.message, data: res?.data };
            } catch (err) {
                result = { success: false, message: err?.message || "Could not create v2 category." };
            }
        } else if (isUpdate) {
            result = await categoryService.updateCategory(payload);
        } else {
            result = await categoryService.createCategory(payload);
        }
        setIsSaving(false);

        if (result?.success) {
            setDrawerOpen(false);
            await loadCategories();
            setModalData({
                type: "success",
                title: isUpdate ? "CATEGORY UPDATED SUCCESSFULLY!" : "CATEGORY CREATED SUCCESSFULLY!",
                message: isUpdate
                    ? (result.message || `Category "${catName}" has been updated successfully.`)
                    : (result.message || `Category "${catName}" has been created successfully.`)
            });
            setShowSuccessModal(true);
        } else {
            setDrawerError(result?.message || "Unable to save category. Please fill in all required fields.");
        }
    };

    const handleRequestDelete = (cat) => {
        setCatToDelete(cat);
        setShowDeleteConfirm(true);
    };

    const handleConfirmDelete = async () => {
        if (!catToDelete) return;
        const catId = catToDelete.id || catToDelete.code || catToDelete.categoryId;
        const name = catToDelete.name || "this category";

        setShowDeleteConfirm(false);
        if (hasV2Session()) {
            setModalData({
                type: "info",
                title: "CATEGORY DELETE UNAVAILABLE",
                message: "Category removal is not enabled on this API version yet."
            });
            setShowSuccessModal(true);
            setCatToDelete(null);
            return;
        }
        const result = await categoryService.deleteCategory(catId);
        if (result?.success) {
            setModalData({
                type: "success",
                title: "CATEGORY DELETED SUCCESSFULLY!",
                message: result.message || `Category "${name}" was removed successfully.`
            });
            setShowSuccessModal(true);
            await loadCategories();
        } else {
            setModalData({
                type: "error",
                title: "DELETE FAILED",
                message: result?.message || "Unable to delete category."
            });
            setShowSuccessModal(true);
        }
        setCatToDelete(null);
    };

    const displayCats = categoriesList.filter((c) => {
        return !searchQuery ||
            c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (c.code && c.code.toLowerCase().includes(searchQuery.toLowerCase())) ||
            (c.description && c.description.toLowerCase().includes(searchQuery.toLowerCase()));
    });

    return (
        <>
            <div className="dashboard-body">
                <PageHeader
                    badgeIcon="bi bi-tags"
                    badgeTitle="Categories"
                    breadcrumb="Admin → Organize store inventory and product taxonomy."
                    title="All Categories"
                    countSubtitle={`${displayCats.length} categories available`}
                    actions={
                        <>
                            <div className="filter-select-wrap table-filter-search-wrap">
                                <i className="bi bi-search table-filter-search-icon"></i>
                                <input
                                    type="text"
                                    className="table-filter-search-input"
                                    placeholder="Search categories..."
                                    value={searchQuery}
                                    onChange={(e) => handleSearchChange(e.target.value)}
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => handleSearchChange("")}
                                        className="table-filter-clear-btn"
                                        title="Clear search"
                                    >
                                        <i className="bi bi-x-circle-fill"></i>
                                    </button>
                                )}
                            </div>

                            {canManageCatalog() && (
                                <button
                                    type="button"
                                    className="btn-add-entity"
                                    onClick={handleOpenAdd}
                                >
                                    <i className="bi bi-plus-lg"></i> Add Category
                                </button>
                            )}
                        </>
                    }
                />

                {isLoading ? (
                    <LoadingSpinner variant="table" columns={["SN", "Category Name", "Code", "Description", "Action"]} />
                ) : hasNetworkError ? (
                    <div className="connection-error-box">
                        <i className="bi bi-wifi-off connection-error-icon"></i>
                        <h3 className="connection-error-title">Network / Connection Issue</h3>
                        <p className="connection-error-text">
                            Unable to load categories from the server. Please check your internet connection and try again.
                        </p>
                        <button
                            type="button"
                            className="btn-add-entity"
                            onClick={loadCategories}
                        >
                            <i className="bi bi-arrow-clockwise"></i> Retry Connection
                        </button>
                    </div>
                ) : (
                    <TableCard
                        title="Category Catalog"
                        subtitle="Active and archived categories in the catalog"
                        isEmpty={displayCats.length === 0}
                        emptyMessage="No categories available."
                        className="category-table-card"
                        tableMaxHeight="290px"
                    >
                        <table className="solara-data-table">
                            <thead>
                                <tr>
                                    <th>SN <span className="sort-icon">&uarr;&darr;</span></th>
                                    <th>Name <span className="sort-icon">&uarr;&darr;</span></th>
                                    <th>ID <span className="sort-icon">&uarr;&darr;</span></th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {displayCats.map((cat, idx) => (
                                    <tr key={cat.id || idx}>
                                        <td className="col-sn">{idx + 1}</td>
                                        <td>
                                            <div
                                                className="category-name-cell"
                                                onClick={() => canManageCatalog() && handleOpenEdit(cat)}
                                                style={{ cursor: canManageCatalog() ? "pointer" : "default" }}
                                                title={canManageCatalog() ? "Click to view/edit category" : cat.name}
                                            >
                                                <div className="category-icon-box">
                                                    {cat.image ? (
                                                        <img src={cat.image} alt={cat.name} className="cat-table-thumb" onError={(e) => { e.target.style.display = "none"; }} />
                                                    ) : (
                                                        <i className={cat.icon || "bi bi-tag"}></i>
                                                    )}
                                                </div>
                                                <div>
                                                    <span className="cat-title">{cat.name}</span>
                                                    {cat.description && (
                                                        <div className="table-cell-ellipsis-sub">
                                                            {cat.description}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="col-cat-id">{cat.code}</td>
                                        <td>
                                            <div className="action-btn-group">
                                                {canManageCatalog() ? (
                                                    <button
                                                        type="button"
                                                        className="btn-edit btn-table-action-delete"
                                                        onClick={() => handleRequestDelete(cat)}
                                                        title="Delete Category"
                                                    >
                                                        <i className="bi bi-trash"></i>
                                                    </button>
                                                ) : (
                                                    <span className="text-muted" style={{ fontSize: "12px" }}>View Only</span>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </TableCard>
                )}
            </div>

            {drawerOpen && (
                <CategorySlideDrawer
                    isOpen={drawerOpen}
                    onClose={() => setDrawerOpen(false)}
                    title={drawerTitle}
                    subtitle="Please complete the form below to configure category taxonomy."
                    icon="bi bi-tags-fill"
                    entityType="Category"
                    initialData={selectedCat || {}}
                    isSaving={isSaving}
                    errorMessage={drawerError}
                    onSave={handleSaveCategory}
                    readOnly={!canManageCatalog()}
                />
            )}

            {/* Custom Delete Confirmation Modal */}
            <StatusModal
                isOpen={showDeleteConfirm}
                type="delete"
                title="Delete Category?"
                message={`Are you sure you want to permanently delete category "${catToDelete?.name || 'this category'}"? This action cannot be undone.`}
                showCancel={true}
                cancelButtonText="Cancel"
                confirmButtonText="Yes, Delete"
                confirmVariant="danger"
                onConfirm={handleConfirmDelete}
                onCancel={() => {
                    setShowDeleteConfirm(false);
                    setCatToDelete(null);
                }}
            />

            <StatusModal
                isOpen={showSuccessModal}
                type={modalData.type || "success"}
                title={modalData.title}
                message={modalData.message}
                buttonText="Okay, Continue"
                onConfirm={() => setShowSuccessModal(false)}
            />
        </>
    );
}
