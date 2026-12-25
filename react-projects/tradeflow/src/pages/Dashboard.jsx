import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { MetricCard, LoadingSpinner, ImageWithFallback } from "../components/common";
import StoreLaunchChecklist from "../components/StoreLaunchChecklist";
import { getSessionUser } from "../utils/session";
import staffService from "../services/staffService";
import categoryService from "../services/categoryService";
import productService from "../services/productService";
import orderService from "../services/orderService";
import customerService from "../services/customerService";
import transactionService from "../services/transactionService";
import { hasV2Session } from "../v2/api/v2Client";
import { catalogApi, orderApi, crmApi, financeApi, settingsApi } from "../v2/services/index";
import { mapV2ProductToUi } from "../utils/v2Adapters";
import { koboToNaira } from "../v2/utils/money";

export default function Dashboard() {
    const [isLoading, setIsLoading] = useState(true);
    const [dashboardData, setDashboardData] = useState({
        staffCount: 0,
        categoryCount: 0,
        productCount: 0,
        orderCount: 0,
        customerCount: 0,
        recentTransactions: [],
        topProducts: []
    });
    const [searchProd, setSearchProd] = useState("");
    const [sessionUser] = useState(() => getSessionUser());

    useEffect(() => {
        const loadDashboardData = async () => {
            setIsLoading(true);
            try {
                if (hasV2Session()) {
                    const [teamRes, catRes, prodRes, ordRes, custRes, txnRes] = await Promise.allSettled([
                        settingsApi.listTeam(),
                        catalogApi.listCategories(),
                        catalogApi.listProducts({ limit: 50 }),
                        orderApi.listOrders({ limit: 50 }),
                        crmApi.listCustomers({ limit: 50 }),
                        financeApi.listTransactions({ limit: 5 }),
                    ]);

                    const v2Team = teamRes.status === "fulfilled" && Array.isArray(teamRes.value?.data) ? teamRes.value.data : [];
                    const v2Cats = catRes.status === "fulfilled" && Array.isArray(catRes.value?.data) ? catRes.value.data : [];
                    const v2Prods = prodRes.status === "fulfilled" && Array.isArray(prodRes.value?.data) ? prodRes.value.data : [];
                    const v2Orders = ordRes.status === "fulfilled" && Array.isArray(ordRes.value?.data) ? ordRes.value.data : [];
                    const v2Custs = custRes.status === "fulfilled" && Array.isArray(custRes.value?.data) ? custRes.value.data : [];
                    const v2Txns = txnRes.status === "fulfilled" && Array.isArray(txnRes.value?.data) ? txnRes.value.data : [];

                    setDashboardData({
                        staffCount: v2Team.length,
                        categoryCount: v2Cats.length,
                        productCount: v2Prods.length,
                        orderCount: v2Orders.length,
                        customerCount: v2Custs.length,
                        topProducts: v2Prods.map((p, idx) => {
                            const uiProd = mapV2ProductToUi(p, idx);
                            return {
                                id: uiProd.id,
                                name: uiProd.name,
                                code: uiProd.code,
                                price: uiProd.price,
                                img: uiProd.image || null,
                            };
                        }),
                        recentTransactions: v2Txns.slice(0, 5).map((t) => {
                            const st = String(t.status || "settled");
                            const stLower = st.toLowerCase();
                            return {
                                id: t.id,
                                code: t.reference || t.id,
                                date: t.created_at ? String(t.created_at).slice(0, 10) : "Recent",
                                status: st,
                                statusDot: stLower.includes("refund") || stLower.includes("fail") || stLower.includes("cancel")
                                    ? "red"
                                    : stLower.includes("pend") || stLower.includes("hold")
                                        ? "yellow"
                                        : "green",
                                amount: koboToNaira(t.amount_minor ?? 0),
                            };
                        }),
                    });
                    return;
                }

                const [staffRes, catRes, prodRes, ordRes, custRes, txnRes] = await Promise.allSettled([
                    staffService.fetchAllStaff(),
                    categoryService.fetchAllCategories(),
                    productService.fetchAllProducts(),
                    orderService.fetchAllOrders(),
                    customerService.fetchAllCustomers(),
                    transactionService.fetchAllTransactions()
                ]);

                const nextData = {
                    staffCount: (staffRes.status === "fulfilled" && staffRes.value?.success && Array.isArray(staffRes.value?.data))
                        ? staffRes.value.data.length
                        : 0,
                    categoryCount: (catRes.status === "fulfilled" && catRes.value?.success && Array.isArray(catRes.value?.data))
                        ? catRes.value.data.length
                        : 0,
                    productCount: (prodRes.status === "fulfilled" && prodRes.value?.success && Array.isArray(prodRes.value?.data))
                        ? prodRes.value.data.length
                        : 0,
                    orderCount: (ordRes.status === "fulfilled" && ordRes.value?.success && Array.isArray(ordRes.value?.data))
                        ? ordRes.value.data.length
                        : 0,
                    customerCount: (custRes.status === "fulfilled" && custRes.value?.success && Array.isArray(custRes.value?.data))
                        ? custRes.value.data.length
                        : 0,
                    topProducts: (prodRes.status === "fulfilled" && prodRes.value?.success && Array.isArray(prodRes.value?.data))
                        ? prodRes.value.data.map(p => ({
                            id: p.product_id || p.productId,
                            name: p.product_name || p.productName,
                            code: p.product_id || p.productId,
                            price: p.product_price || p.productPrice || p.price,
                            img: p.image || p.imageUrl || p.product_image || p.productImage || p.image_url || null
                        }))
                        : [],
                    recentTransactions: (txnRes.status === "fulfilled" && txnRes.value?.success && Array.isArray(txnRes.value?.data))
                        ? txnRes.value.data.slice(0, 5).map(t => ({
                            id: t.id,
                            code: t.code,
                            date: t.date || "Recent",
                            status: t.status,
                            statusDot: String(t.status || "").toLowerCase().includes("refund") || String(t.status || "").toLowerCase().includes("fail") || String(t.status || "").toLowerCase().includes("cancel")
                                ? "red"
                                : String(t.status || "").toLowerCase().includes("pend")
                                    ? "yellow"
                                    : "green",
                            amount: t.amount || 0
                        }))
                        : []
                };

                setDashboardData(nextData);
            } catch (e) {
                console.error("Dashboard metrics load error:", e);
            } finally {
                setIsLoading(false);
            }
        };

        loadDashboardData();
    }, []);

    const filteredProducts = dashboardData.topProducts.filter((prod) =>
        (prod.name || "").toLowerCase().includes(searchProd.toLowerCase()) ||
        (prod.code || "").toLowerCase().includes(searchProd.toLowerCase())
    );
    const visibleTopProducts = searchProd.trim() ? filteredProducts : filteredProducts.slice(0, 6);

    return (
        <div className="dashboard-body">
            {isLoading ? (
                <LoadingSpinner variant="dashboard" />
            ) : (
                <>
                    <StoreLaunchChecklist
                        categoryCount={dashboardData.categoryCount}
                        productCount={dashboardData.productCount}
                        user={sessionUser}
                    />

                    <div className="metric-cards-grid">
                        <MetricCard
                            title="Active Staff Members"
                            timeSubtitle="Staff Accounts"
                            statNumber={String(dashboardData.staffCount)}
                            statTag="Staff"
                            trend="Live"
                            trendUp={true}
                            compareText="TradeFlow Admin"
                            compareVal="Active"
                            detailsLink="/staffs"
                        />

                        <MetricCard
                            title="Product Categories"
                            timeSubtitle="Configured taxonomies"
                            statNumber={String(dashboardData.categoryCount)}
                            statTag="Categories"
                            trend="Live"
                            trendUp={true}
                            compareText="Catalog Scope"
                            compareVal="Active"
                            detailsLink="/categories"
                        />

                        <MetricCard
                            title="Catalog & Inventory"
                            timeSubtitle="Live products recorded"
                            isSplit={true}
                            splitData={{
                                left: { label: "Products", value: String(dashboardData.productCount), sub: "In Catalog" },
                                right: { label: "Orders", value: String(dashboardData.orderCount), isNegative: false }
                            }}
                            detailsLink="/products"
                        />
                    </div>

                    <div className="dashboard-main-grid">
                        <div className="dashboard-card transaction-card">
                            <div className="dash-card-header">
                                <h3 className="dash-card-title">Recent Transactions</h3>
                                <Link to="/transactions" className="btn-filter-solid" style={{ textDecoration: "none" }}>
                                    <i className="bi bi-arrow-right"></i>
                                    <span>View All</span>
                                </Link>
                            </div>

                            {dashboardData.recentTransactions.length === 0 ? (
                                <div style={{ textAlign: "center", padding: "50px 20px", color: "#718096" }}>
                                    <i className="bi bi-credit-card-2-front" style={{ fontSize: "2.2rem", color: "#cbd5e1", display: "block", marginBottom: "10px" }}></i>
                                    <p style={{ margin: 0, fontWeight: 600, color: "#2d3748" }}>No recent transactions recorded</p>
                                    <span style={{ fontSize: "0.85rem", color: "#a0aec0" }}>Live customer payment receipts will appear here automatically.</span>
                                </div>
                            ) : (
                                <div className="table-responsive">
                                    <table className="solara-dash-table">
                                        <thead>
                                            <tr>
                                                <th>No</th>
                                                <th>Transaction ID</th>
                                                <th>Date</th>
                                                <th>Status</th>
                                                <th>Amount</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {dashboardData.recentTransactions.map((tx, idx) => (
                                                <tr key={tx.id || idx}>
                                                    <td className="col-no">{idx + 1}</td>
                                                    <td className="col-cust-id">{tx.code || tx.id}</td>
                                                    <td className="col-date">{tx.date}</td>
                                                    <td>
                                                        <div className="dash-status-dot-cell">
                                                            <span className={`status-dot ${tx.statusDot || "green"}`}></span>
                                                            <span>{tx.status}</span>
                                                        </div>
                                                    </td>
                                                    <td className="col-dash-amt">₦ {Number(tx.amount || 0).toLocaleString()}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            <div className="dash-card-footer">
                                <Link to="/transactions" className="card-outline-btn">
                                    Transaction Logs
                                </Link>
                            </div>
                        </div>

                        <div className="dashboard-card top-products-card">
                            <div className="dash-card-header">
                                <h3 className="dash-card-title">Top Products</h3>
                                <Link to="/products" className="link-all-product">
                                    All products
                                </Link>
                            </div>

                            <div className="top-prod-search-wrap">
                                <i className="bi bi-search"></i>
                                <input
                                    type="text"
                                    className="top-prod-search-input"
                                    placeholder="Search catalog..."
                                    value={searchProd}
                                    onChange={(e) => setSearchProd(e.target.value)}
                                />
                            </div>

                            {visibleTopProducts.length === 0 ? (
                                <div style={{ textAlign: "center", padding: "50px 20px", color: "#718096" }}>
                                    <i className="bi bi-box-seam" style={{ fontSize: "2.2rem", color: "#cbd5e1", display: "block", marginBottom: "10px" }}></i>
                                    <p style={{ margin: 0, fontWeight: 600, color: "#2d3748" }}>No products cataloged yet</p>
                                    <span style={{ fontSize: "0.85rem", color: "#a0aec0" }}>Products registered in inventory will display here.</span>
                                </div>
                            ) : (
                                <div className="top-products-list">
                                    {visibleTopProducts.map((prod) => (
                                        <div key={prod.id} className="top-prod-item">
                                            <div className="prod-left">
                                                <ImageWithFallback
                                                    src={prod.img}
                                                    alt={prod.name}
                                                    className="top-prod-img"
                                                    placeholderClass="top-prod-img-placeholder"
                                                />
                                                <div className="prod-text">
                                                    <span className="prod-name">{prod.name}</span>
                                                    <span className="prod-item-code">{prod.code}</span>
                                                </div>
                                            </div>
                                            <span className="prod-price">₦ {Number(prod.price || 0).toLocaleString()}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
