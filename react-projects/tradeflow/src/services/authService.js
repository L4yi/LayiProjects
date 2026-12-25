import setupService from './setupService.js';
import api from "../api/axios.js";
import { extractErrorMessage } from "../utils/apiResponse.js";
import { setSessionUser, clearSessionUser } from "../utils/session.js";
import customerService from "./customerService.js";


export const authService = {
    async signIn(emailAddress, password) {
        const cleanEmail = (emailAddress || "").trim();
        if (!cleanEmail) {
            return { success: false, message: "Email address is required." };
        }
        if (!password) {
            return { success: false, message: "Password is required." };
        }

        // Step 0: Verify credentials against TradeFlow v2 multi-tenant auth first
        let v2ForbiddenMessage = "";
        try {
            const [{ default: v2Client, setV2Session, unwrapV2 }, { saveBusinessStoreMeta, toStoreSlug }] =
                await Promise.all([
                    import("../v2/api/v2Client.js"),
                    import("../utils/businessSetup.js"),
                ]);

            const v2Res = await unwrapV2(
                v2Client.post(
                    "/v1/auth/login",
                    { email: cleanEmail, password },
                    { skipAuth: true, timeout: 8000 }
                )
            );
            const v2Data = v2Res?.data || {};
            if (v2Data?.token && v2Data?.user) {
                const stores = Array.isArray(v2Data.stores) ? v2Data.stores : [];
                const activeStore = v2Data.store || stores[0] || null;
                setV2Session({
                    token: v2Data.token,
                    storeId: activeStore?.id,
                    user: v2Data.user,
                });

                const storeMeta = activeStore
                    ? saveBusinessStoreMeta({
                          storeId: activeStore.id || "",
                          storeName: activeStore.name || "TradeFlow Store",
                          storeSlug: activeStore.slug || toStoreSlug(activeStore.name || "my-store"),
                      })
                    : null;

                const rawV2Role = String(v2Data.user.role || "ADMIN").toUpperCase();
                const v2RoleId = rawV2Role.includes("SUPER") ? "3" : rawV2Role === "STAFF" ? "1" : "2";
                const fullName = v2Data.user.full_name || v2Data.user.name || cleanEmail;
                const nameParts = fullName.split(/\s+/);

                const v2SessionUser = setSessionUser({
                    id: v2Data.user.id || cleanEmail,
                    staffId: v2Data.user.id || cleanEmail,
                    name: fullName,
                    firstName: nameParts[0] || "",
                    lastName: nameParts.slice(1).join(" "),
                    email: v2Data.user.email || cleanEmail,
                    emailAddress: v2Data.user.email || cleanEmail,
                    phone: v2Data.user.phone || "",
                    role: rawV2Role.includes("SUPER") ? "SUPER ADMIN" : rawV2Role,
                    roleId: v2RoleId,
                    storeId: activeStore?.id || storeMeta?.storeId || "",
                    storeName: activeStore?.name || storeMeta?.storeName || "",
                    storeSlug: activeStore?.slug || storeMeta?.storeSlug || "",
                    isV2: true,
                });

                return {
                    success: true,
                    portal: "admin",
                    redirectTo: "/dashboard",
                    message: v2Res?.message || "LOGIN SUCCESSFUL",
                    user: v2SessionUser,
                };
            }
        } catch (v2Err) {
            // Non-v2 account or v2 unreachable — continue cleanly to v1 admin/customer databases
            if (v2Err?.message && Number(v2Err?.status) === 403) {
                v2ForbiddenMessage = v2Err.message;
            }
        }

        let adminErrorMessage = v2ForbiddenMessage;

        // Step 1: Verify credentials against the Admin/Staff database first
        try {
            const formData = new FormData();
            formData.append("emailAddress", cleanEmail);
            formData.append("email", cleanEmail);
            formData.append("password", password || "");

            const response = await api.post("admin/auth/sign-in.php", formData);
            const resData = response.data;

            if (resData?.success === true && resData?.data) {
                const serverUser = resData.data;
                const firstName = serverUser.firstName || serverUser.first_name || "";
                const lastName = serverUser.lastName || serverUser.last_name || "";
                const fullName = `${firstName} ${lastName}`.trim() || serverUser.emailAddress || serverUser.email_address || cleanEmail;

                const rawRoleId = String(serverUser.roleId || serverUser.role_id || "").trim();
                const rawRoleName = serverUser.roleName || serverUser.role_name || setupService.getRoleName(rawRoleId) || "STAFF";
                const normalizedRoleId = rawRoleId || setupService.getRoleId(rawRoleName);
                const photo = serverUser.profileImage || serverUser.profile_image || serverUser.imageUrl || serverUser.image || serverUser.avatar || "";

                const hasCustomerId = Boolean(serverUser.customerId || serverUser.customer_id);
                const hasStaffId = Boolean(serverUser.staffId || serverUser.staff_id);
                const isCustomerAccount = (rawRoleId === "19" || String(rawRoleName).toUpperCase().includes("CUSTOMER")) || (hasCustomerId && !hasStaffId);

                if (isCustomerAccount) {
                    const customerId = serverUser.customerId || serverUser.customer_id || serverUser.id || "";
                    const custSession = setSessionUser({
                        customerId,
                        id: customerId,
                        name: fullName,
                        firstName,
                        lastName,
                        email: serverUser.emailAddress || serverUser.email_address || cleanEmail,
                        phone: serverUser.phoneNumber || serverUser.phone_number || "",
                        address: serverUser.address || "",
                        role: "Customer",
                        roleId: "19",
                        status: serverUser.statusName || serverUser.status_name || "ACTIVE",
                        statusId: serverUser.statusId || serverUser.status_id || "1",
                        profileImage: photo,
                        avatar: photo,
                        avatarUrl: photo,
                        imageUrl: photo,
                        lastLogin: serverUser.lastLoginDate || serverUser.last_login_date || "Just now"
                    });
                    return {
                        success: true,
                        portal: "customer",
                        redirectTo: "/customer/dashboard",
                        message: resData.message || "CUSTOMER SIGN IN SUCCESSFUL",
                        user: custSession
                    };
                }

                const userData = {
                    staffId: serverUser.staffId || serverUser.staff_id || serverUser.id,
                    id: serverUser.staffId || serverUser.staff_id || serverUser.id,
                    name: fullName,
                    firstName,
                    lastName,
                    email: serverUser.emailAddress || serverUser.email_address || cleanEmail,
                    emailAddress: serverUser.emailAddress || serverUser.email_address || cleanEmail,
                    phone: serverUser.phoneNumber || serverUser.phone_number || "",
                    phoneNumber: serverUser.phoneNumber || serverUser.phone_number || "",
                    address: serverUser.address || "",
                    role: rawRoleName,
                    roleName: rawRoleName,
                    roleId: normalizedRoleId,
                    status: serverUser.statusName || serverUser.status_name || "ACTIVE",
                    statusName: serverUser.statusName || serverUser.status_name || "ACTIVE",
                    statusId: serverUser.statusId || serverUser.status_id || setupService.getStatusId(),
                    profileImage: photo,
                    avatar: photo,
                    avatarUrl: photo,
                    imageUrl: photo,
                    lastLogin: serverUser.lastLoginDate || serverUser.last_login_date,
                    createdAt: serverUser.createdAt || serverUser.created_at,
                };

                setSessionUser(userData);
                if (resData.accessToken) {
                    localStorage.setItem("accessToken", resData.accessToken);
                }

                return {
                    success: true,
                    portal: "admin",
                    redirectTo: "/dashboard",
                    message: resData.message || "LOGIN SUCCESSFUL",
                    user: userData
                };
            }

            adminErrorMessage = resData?.message || "";
        } catch (error) {
            adminErrorMessage = extractErrorMessage(error, "");
        }

        // Step 2: Did not tally with admin DB — verify against Customer portal authentication
        const custRes = await customerService.customerAuthSignIn({
            emailAddress: cleanEmail,
            password
        });

        if (custRes.success) {
            return {
                success: true,
                portal: "customer",
                redirectTo: "/customer/dashboard",
                message: custRes.message || "CUSTOMER SIGN IN SUCCESSFUL",
                user: custRes.user
            };
        }

        return {
            success: false,
            message: custRes.message || adminErrorMessage || "Invalid email or password. Please check your credentials or create an account."
        };
    },

    async forgotPassword(emailAddress) {
        const cleanEmail = (emailAddress || "").trim();
        try {
            const formData = new FormData();
            formData.append("emailAddress", cleanEmail);
            formData.append("email", cleanEmail);

            const response = await api.post("admin/auth/forgot-password.php", formData);
            const resData = response.data;

            if (resData?.success === true) {
                const safeData = { ...(resData.data || {}) };
                delete safeData.resetOtp;
                delete safeData.resetotp;
                delete safeData.otp;
                return {
                    success: resData.success,
                    isCustomer: false,
                    message: resData.message || "Reset OTP generated successfully.",
                    data: safeData
                };
            }

            // If not found in staff, check customer forgot-password endpoint
            const custRes = await customerService.customerForgotPassword(cleanEmail);
            if (custRes.success) {
                const safeCustData = { ...(custRes.data || {}) };
                delete safeCustData.resetOtp;
                delete safeCustData.resetotp;
                delete safeCustData.otp;
                return {
                    success: true,
                    isCustomer: true,
                    message: custRes.message,
                    data: {
                        ...safeCustData,
                        staffId: safeCustData?.customerId
                    }
                };
            }

            return {
                success: false,
                message: resData?.message || "Could not generate reset OTP for this email."
            };
        } catch (error) {
            // Also try customer forgot password if admin request throws
            try {
                const custRes = await customerService.customerForgotPassword(cleanEmail);
                if (custRes.success) {
                    const safeCustData = { ...(custRes.data || {}) };
                    delete safeCustData.resetOtp;
                    delete safeCustData.resetotp;
                    delete safeCustData.otp;
                    return {
                        success: true,
                        isCustomer: true,
                        message: custRes.message,
                        data: {
                            ...safeCustData,
                            staffId: safeCustData?.customerId
                        }
                    };
                }
            } catch (_) {}

            return {
                success: false,
                message: extractErrorMessage(error, "Failed to process forgot password request.")
            };
        }
    },

    async resetPassword({ staffId, customerId, resetOtp, password, confirmPassword }) {
        const targetId = (customerId || staffId || "").trim();
        const isCustomer = targetId.startsWith("CUST") || Boolean(customerId);

        if (isCustomer) {
            return await customerService.customerResetPassword({
                customerId: targetId,
                resetOtp,
                password,
                confirmPassword
            });
        }

        try {
            const formData = new FormData();
            formData.append("staffId", (staffId || "").trim());
            formData.append("resetOtp", (resetOtp || "").toString().trim());
            formData.append("password", password || "");
            formData.append("confirmPassword", confirmPassword || "");

            const response = await api.post("admin/auth/reset-password.php", formData);
            const resData = response.data;

            if (resData?.success === true) {
                return {
                    success: true,
                    message: resData.message || "PASSWORD RESET SUCCESSFULLY"
                };
            }

            // Fallback attempt to customer reset password
            const custTry = await customerService.customerResetPassword({
                customerId: targetId,
                resetOtp,
                password,
                confirmPassword
            });
            if (custTry.success) {
                return custTry;
            }

            return {
                success: false,
                message: resData?.message || "Failed to reset password. Please verify the OTP and try again."
            };
        } catch (error) {
            try {
                const custTry = await customerService.customerResetPassword({
                    customerId: targetId,
                    resetOtp,
                    password,
                    confirmPassword
                });
                if (custTry.success) {
                    return custTry;
                }
            } catch (_) {}

            return {
                success: false,
                message: extractErrorMessage(error, "Failed to submit new password.")
            };
        }
    },

    logout() {
        clearSessionUser();
        localStorage.removeItem("accessToken");
        localStorage.removeItem("user");
    }
};

export default authService;
