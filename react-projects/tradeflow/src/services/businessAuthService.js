import v2Client, { setV2Session, unwrapV2 } from "../v2/api/v2Client.js";
import staffService from "./staffService.js";
import { extractErrorMessage } from "../utils/apiResponse.js";
import { setSessionUser } from "../utils/session.js";
import { toStoreSlug, saveBusinessStoreMeta, setLaunchChecklistDismissed } from "../utils/businessSetup.js";

export const businessAuthService = {
    async registerBusiness({
        firstName = "",
        lastName = "",
        emailAddress = "",
        phoneNumber = "",
        password = "",
        storeName = "",
        storeSlug = "",
        sellingChannels = ["online"],
    } = {}) {
        const cleanFirst = String(firstName || "").trim();
        const cleanLast = String(lastName || "").trim();
        const cleanEmail = String(emailAddress || "").trim();
        const cleanPhone = String(phoneNumber || "").trim();
        const cleanStoreName = String(storeName || `${cleanFirst}'s Store`).trim() || "My Store";
        const cleanSlug = toStoreSlug(storeSlug || cleanStoreName);
        const fullName = `${cleanFirst} ${cleanLast}`.trim() || cleanEmail;

        if (!cleanEmail || !password) {
            return { success: false, message: "Work email and password are required." };
        }

        // 1. Try multi-tenant v2 /v1/auth/register endpoint first when deployed
        try {
            const v2Res = await unwrapV2(
                v2Client.post(
                    "/v1/auth/register",
                    {
                        full_name: fullName,
                        email: cleanEmail,
                        phone: cleanPhone,
                        store_name: cleanStoreName,
                        store_slug: cleanSlug,
                        password,
                    },
                    { skipAuth: true }
                )
            );
            const data = v2Res?.data || {};
            if (data?.token && data?.user) {
                setV2Session({ token: data.token, storeId: data.store?.id, user: data.user });
                const storeMeta = saveBusinessStoreMeta({
                    storeId: data.store?.id || "",
                    storeName: data.store?.name || cleanStoreName,
                    storeSlug: data.store?.slug || cleanSlug,
                    sellingChannels,
                    storefrontPreviewed: false,
                });
                setLaunchChecklistDismissed(false);
                const sessionUser = setSessionUser({
                    id: data.user.id || data.user.userId || cleanEmail,
                    staffId: data.user.id || data.user.userId || cleanEmail,
                    name: data.user.full_name || fullName,
                    firstName: cleanFirst,
                    lastName: cleanLast,
                    email: data.user.email || cleanEmail,
                    emailAddress: data.user.email || cleanEmail,
                    phone: data.user.phone || cleanPhone,
                    role: "ADMIN",
                    roleId: "2",
                    storeId: storeMeta.storeId,
                    storeName: storeMeta.storeName,
                    storeSlug: storeMeta.storeSlug,
                });
                return {
                    success: true,
                    portal: "admin",
                    redirectTo: "/dashboard",
                    message: v2Res?.message || "Store created successfully.",
                    user: sessionUser,
                    storeMeta,
                };
            }
        } catch (v2Err) {
            const status = Number(v2Err?.status || v2Err?.response?.status || 0);
            if (status === 400 || status === 409 || status === 422) {
                return {
                    success: false,
                    message: v2Err?.message || "Could not register business account.",
                };
            }
        }

        // 2. Fallback to v1 PHP staff/admin onboarding endpoint
        try {
            const createRes = await staffService.createStaff({
                firstName: cleanFirst || "Store",
                lastName: cleanLast || "Owner",
                emailAddress: cleanEmail,
                phoneNumber: cleanPhone || "0000000000",
                address: cleanStoreName,
                password,
                roleId: "2",
                role: "ADMIN",
                statusId: "1",
            });

            if (!createRes?.success) {
                return {
                    success: false,
                    message: createRes?.message || "Could not create business workspace account.",
                };
            }

            const storeMeta = saveBusinessStoreMeta({
                storeName: cleanStoreName,
                storeSlug: cleanSlug,
                sellingChannels,
                storefrontPreviewed: false,
            });
            setLaunchChecklistDismissed(false);

            const createdData = createRes.data || {};
            const staffId = createdData.staffId || createdData.staff_id || createdData.id || `STF-${Date.now()}`;
            const sessionUser = setSessionUser({
                staffId,
                id: staffId,
                name: fullName,
                firstName: cleanFirst,
                lastName: cleanLast,
                email: cleanEmail,
                emailAddress: cleanEmail,
                phone: cleanPhone,
                phoneNumber: cleanPhone,
                address: cleanStoreName,
                role: "ADMIN",
                roleName: "ADMIN",
                roleId: "2",
                status: "ACTIVE",
                statusId: "1",
                storeName: storeMeta.storeName,
                storeSlug: storeMeta.storeSlug,
            });

            return {
                success: true,
                portal: "admin",
                redirectTo: "/dashboard",
                message: createRes.message || "Store workspace created successfully.",
                user: sessionUser,
                storeMeta,
            };
        } catch (err) {
            return {
                success: false,
                message: extractErrorMessage(err, "Failed to register business account."),
            };
        }
    },
};

export default businessAuthService;
