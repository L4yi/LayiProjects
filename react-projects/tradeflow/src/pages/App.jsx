import '../index.css';
import '../assets/styles/MainStyle.css';
import React, { lazy as reactLazy, Suspense } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { LoadingSpinner } from "../components/common";

import CustomerLayout from "../components/CustomerLayout";
import RoleRouteGuard from "../components/auth/RoleRouteGuard";
import {
  ErrorPage,
  NotFound404,
  ServerError500,
  BadRequest400,
  Forbidden403,
  ServiceUnavailable503
} from "./errors";

// Resilient code-split loader with auto-retry on stale chunk deployments
const lazy = (factory) =>
  reactLazy(async () => {
    try {
      return await factory();
    } catch (error) {
      const isChunkError =
        error?.message?.includes("Failed to fetch dynamically imported module") ||
        error?.message?.includes("Importing a module script failed") ||
        error?.message?.includes("error loading dynamically imported module");

      const key = "tf_lazy_reload_ts";
      const last = typeof window !== "undefined" ? parseInt(window.sessionStorage.getItem(key) || "0", 10) : 0;
      const now = Date.now();

      if (isChunkError && now - last > 8000 && typeof window !== "undefined") {
        console.warn("Chunk load failed (likely stale deployment cache). Performing seamless refresh...", error);
        window.sessionStorage.setItem(key, String(now));
        window.location.reload();
        return new Promise(() => {});
      }
      throw error;
    }
  });

// ======================== TRADEFLOW V2 SAAS (LAZY CODE-SPLIT) ========================
const MerchantLayout = lazy(() => import("../v2/components/MerchantLayout.jsx"));
const AuthLogin = lazy(() => import("../v2/pages/AuthLogin.jsx"));
const AuthRegister = lazy(() => import("../v2/pages/AuthRegister.jsx"));
const MerchantOverview = lazy(() => import("../v2/pages/MerchantOverview.jsx"));
const MerchantAnalytics = lazy(() => import("../v2/pages/MerchantAnalytics.jsx"));
const MerchantProducts = lazy(() => import("../v2/pages/MerchantProducts.jsx"));
const MerchantProductEditor = lazy(() => import("../v2/pages/MerchantProductEditor.jsx"));
const MerchantCategories = lazy(() => import("../v2/pages/MerchantCategories.jsx"));
const MerchantOrders = lazy(() => import("../v2/pages/MerchantOrders.jsx"));
const MerchantCustomers = lazy(() => import("../v2/pages/MerchantCustomers.jsx"));
const MerchantReviews = lazy(() => import("../v2/pages/MerchantReviews.jsx"));
const MerchantStorefront = lazy(() => import("../v2/pages/MerchantStorefront.jsx"));
const MerchantDomains = lazy(() => import("../v2/pages/MerchantDomains.jsx"));
const MerchantDiscounts = lazy(() => import("../v2/pages/MerchantDiscounts.jsx"));
const MerchantCampaigns = lazy(() => import("../v2/pages/MerchantCampaigns.jsx"));
const MerchantBoosts = lazy(() => import("../v2/pages/MerchantBoosts.jsx").then((m) => ({ default: m.MerchantBoosts })));
const MerchantReferrals = lazy(() => import("../v2/pages/MerchantBoosts.jsx").then((m) => ({ default: m.MerchantReferrals })));
const MerchantFinances = lazy(() => import("../v2/pages/MerchantFinances.jsx"));
const MerchantPaymentLinks = lazy(() => import("../v2/pages/MerchantPaymentLinks.jsx"));
const MerchantInvoices = lazy(() => import("../v2/pages/MerchantInvoices.jsx"));
const MerchantSettings = lazy(() => import("../v2/pages/MerchantSettings.jsx"));
const PublicStorefront = lazy(() => import("../v2/pages/PublicStorefront.jsx"));
const PublicPaymentLink = lazy(() => import("../v2/pages/PublicPayAndInvoice.jsx").then((m) => ({ default: m.PublicPaymentLink })));
const PublicInvoicePage = lazy(() => import("../v2/pages/PublicPayAndInvoice.jsx").then((m) => ({ default: m.PublicInvoicePage })));

// ======================== LEGACY CUSTOMER ROUTES (LAZY) ========================
const Home = lazy(() => import("./Home"));
const ForgotPassword = lazy(() => import("./ForgotPassword"));
const ResetPassword = lazy(() => import("./ResetPassword"));
const Profile = lazy(() => import("./Profile"));
const CustomerDashboard = lazy(() => import("./customer/CustomerDashboard"));
const CustomerCategories = lazy(() => import("./customer/CustomerCategories"));
const CustomerCategoryProducts = lazy(() => import("./customer/CustomerCategoryProducts"));
const CustomerProductDetails = lazy(() => import("./customer/CustomerProductDetails"));
const CustomerProducts = lazy(() => import("./customer/CustomerProducts"));
const CustomerOrders = lazy(() => import("./customer/CustomerOrders"));
const CustomerTrackOrder = lazy(() => import("./customer/CustomerTrackOrder"));
const CustomerCart = lazy(() => import("./customer/CustomerCart"));
const CustomerWishlist = lazy(() => import("./customer/CustomerWishlist"));
const CustomerNotifications = lazy(() => import("./customer/CustomerNotifications"));
const CustomerAddresses = lazy(() => import("./customer/CustomerAddresses"));
const CustomerPaymentMethods = lazy(() => import("./customer/CustomerPaymentMethods"));
const CustomerSupport = lazy(() => import("./customer/CustomerSupport"));
const CustomerCheckout = lazy(() => import("./customer/CustomerCheckout"));
const CustomerSignUp = lazy(() => import("./customer/CustomerSignUp"));

// Route suspense wrapper
const S = (Component, props = {}, variant = "spinner") => (
  <Suspense
    fallback={
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh", width: "100%" }}>
        <LoadingSpinner variant={variant} />
      </div>
    }
  >
    <Component {...props} />
  </Suspense>
);

export const router = createBrowserRouter([
  // Auth & Landing
  {
    path: "/",
    element: S(AuthLogin),
    errorElement: <ServerError500 />
  },
  {
    path: "/login",
    element: S(AuthLogin),
    errorElement: <ServerError500 />
  },
  {
    path: "/signin",
    element: S(AuthLogin),
    errorElement: <ServerError500 />
  },
  {
    path: "/register",
    element: S(AuthRegister),
    errorElement: <ServerError500 />
  },
  {
    path: "/signup",
    element: S(AuthRegister),
    errorElement: <ServerError500 />
  },
  {
    path: "/home",
    element: S(Home),
    errorElement: <ServerError500 />
  },
  {
    path: "/forgot-password",
    element: S(ForgotPassword),
    errorElement: <ServerError500 />
  },
  {
    path: "/reset-password",
    element: S(ResetPassword),
    errorElement: <ServerError500 />
  },

  // ======================== TRADEFLOW V2 MERCHANT CONSOLE ========================
  {
    path: "/dashboard",
    element: S(MerchantLayout),
    errorElement: <ServerError500 />,
    children: [
      { index: true, element: S(MerchantOverview) },
      { path: "onboarding", element: S(MerchantOverview) },
      { path: "analytics", element: S(MerchantAnalytics) },
      { path: "products", element: S(MerchantProducts) },
      { path: "products/create", element: S(MerchantProductEditor) },
      { path: "products/:id", element: S(MerchantProductEditor) },
      { path: "categories", element: S(MerchantCategories) },
      { path: "orders", element: S(MerchantOrders) },
      { path: "customers", element: S(MerchantCustomers) },
      { path: "reviews", element: S(MerchantReviews) },
      { path: "storefront", element: S(MerchantStorefront) },
      { path: "storefront/domains", element: S(MerchantDomains) },
      { path: "marketing", element: S(MerchantDiscounts) },
      { path: "marketing/new", element: S(MerchantDiscounts, { defaultCreate: true }) },
      { path: "marketing/campaigns", element: S(MerchantCampaigns) },
      { path: "boosts", element: S(MerchantBoosts) },
      { path: "finances", element: S(MerchantFinances, { defaultView: "wallet" }) },
      { path: "finances/transactions", element: S(MerchantFinances, { defaultView: "transactions" }) },
      { path: "payment-links", element: S(MerchantPaymentLinks) },
      { path: "payment-links/new", element: S(MerchantPaymentLinks, { defaultCreate: true }) },
      { path: "invoices", element: S(MerchantInvoices) },
      { path: "invoices/new", element: S(MerchantInvoices, { defaultCreate: true }) },
      { path: "referrals", element: S(MerchantReferrals) },
      { path: "settings", element: S(MerchantSettings) },
      { path: "settings/:section", element: S(MerchantSettings) },
    ]
  },

  // ======================== PUBLIC BUYER SURFACES (V2) ========================
  {
    path: "/s/:slug",
    element: S(PublicStorefront),
    errorElement: <ServerError500 />
  },
  {
    path: "/pay/:slug",
    element: S(PublicPaymentLink),
    errorElement: <ServerError500 />
  },
  {
    path: "/invoices/:id",
    element: S(PublicInvoicePage),
    errorElement: <ServerError500 />
  },

  // ======================== LEGACY CUSTOMER PORTAL ROUTES ========================
  {
    path: "/customer/signin",
    element: <Navigate to="/signin" replace />,
    errorElement: <ServerError500 />
  },
  {
    path: "/customer/signup",
    element: S(CustomerSignUp),
    errorElement: <ServerError500 />
  },
  {
    path: "/customer",
    element: <Navigate to="/customer/dashboard" replace />,
    errorElement: <ServerError500 />
  },
  {
    element: <CustomerLayout />,
    errorElement: <ServerError500 />,
    children: [
      { path: "/customer/dashboard", element: S(CustomerDashboard) },
      { path: "/customer/categories", element: S(CustomerCategories) },
      { path: "/customer/products", element: S(CustomerProducts) },
      {
        path: "/customer/orders",
        element: (
          <RoleRouteGuard authRedirect="/signin">
            {S(CustomerOrders)}
          </RoleRouteGuard>
        )
      },
      { path: "/customer/track-order", element: S(CustomerTrackOrder) },
      { path: "/customer/category/:categoryId", element: S(CustomerCategoryProducts) },
      { path: "/customer/product/:productId", element: S(CustomerProductDetails) },
      { path: "/customer/cart", element: S(CustomerCart) },
      { path: "/customer/wishlist", element: S(CustomerWishlist) },
      {
        path: "/customer/notifications",
        element: (
          <RoleRouteGuard authRedirect="/signin">
            {S(CustomerNotifications)}
          </RoleRouteGuard>
        )
      },
      {
        path: "/customer/addresses",
        element: (
          <RoleRouteGuard authRedirect="/signin">
            {S(CustomerAddresses)}
          </RoleRouteGuard>
        )
      },
      {
        path: "/customer/payment-methods",
        element: (
          <RoleRouteGuard authRedirect="/signin">
            {S(CustomerPaymentMethods)}
          </RoleRouteGuard>
        )
      },
      { path: "/customer/checkout", element: S(CustomerCheckout) },
      {
        path: "/customer/settings",
        element: (
          <RoleRouteGuard authRedirect="/signin">
            {S(Profile)}
          </RoleRouteGuard>
        )
      },
      { path: "/customer/support", element: S(CustomerSupport) }
    ]
  },

  // Error routes
  { path: "/404", element: <NotFound404 /> },
  { path: "/500", element: <ServerError500 /> },
  { path: "/400", element: <BadRequest400 /> },
  { path: "/403", element: <Forbidden403 /> },
  { path: "/503", element: <ServiceUnavailable503 /> },
  { path: "/error/:code", element: <ErrorPage /> },
  { path: "*", element: <NotFound404 /> }
]);
