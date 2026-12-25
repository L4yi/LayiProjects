const SESSION_USER_KEY = "tradeflow_active_user";

// Cross-tab synchronization: broadcast localStorage session changes to active window
if (typeof window !== "undefined") {
    window.addEventListener("storage", (e) => {
        if (e.key === SESSION_USER_KEY) {
            window.dispatchEvent(new Event("tradeflow_session_update"));
        }
    });
}

export function getInitials(name = "") {
    if (!name) return "SU";
    // Strip HTML markup and non-alphanumeric characters to prevent XSS in avatar badges
    const cleaned = String(name).replace(/<[^>]*>/g, "").replace(/[^a-zA-Z0-9\s]/g, "").trim();
    if (!cleaned) return "SU";
    const parts = cleaned.split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getSessionUser() {
    try {
        const stored = sessionStorage.getItem(SESSION_USER_KEY) || localStorage.getItem(SESSION_USER_KEY);
        if (stored) {
            const parsed = JSON.parse(stored);
            const name = parsed.name || `${parsed.firstName || ""} ${parsed.lastName || ""}`.trim() || parsed.email || "Staff User";

            // Authoritative role & customer identity normalization:
            // 1: STAFF, 2: ADMIN, 3: SUPER ADMIN, 19: Customer
            const rId = String(parsed.roleId || parsed.role_id || "").trim();
            const rName = String(parsed.role || parsed.roleName || "").toUpperCase().trim();
            const hasCustomerId = Boolean(parsed.customerId || parsed.customer_id);
            const isCustomer = hasCustomerId || parsed.isCustomer === true || rId === "19" || rName.includes("CUSTOMER");

            let role = "STAFF";
            let roleId = "1";

            if (isCustomer) {
                role = "Customer";
                roleId = "19";
            } else if (rId === "3" || rName.includes("SUPER")) {
                role = "SUPER ADMIN";
                roleId = "3";
            } else if (rId === "2" || rName.includes("ADMIN")) {
                role = "ADMIN";
                roleId = "2";
            } else {
                role = "STAFF";
                roleId = "1";
            }

            // Restore persistent profile photo from user cache if available
            const userId = parsed.customerId || parsed.customer_id || parsed.staffId || parsed.staff_id || parsed.id || parsed.email;
            let cachedPhoto = null;
            if (userId) {
                try {
                    const st = localStorage.getItem(`tradeflow_photo_${userId}`);
                    if (st && !st.startsWith("blob:")) {
                        cachedPhoto = st;
                    } else if (st && st.startsWith("blob:")) {
                        localStorage.removeItem(`tradeflow_photo_${userId}`);
                    }
                } catch {
                    // Ignore localStorage read errors
                }
            }

            let profileImage = parsed.profileImage || parsed.avatar || parsed.avatarUrl || parsed.image || cachedPhoto || null;
            if (typeof profileImage === "string" && profileImage.startsWith("blob:")) {
                profileImage = null;
            }
            const customerId = parsed.customerId || parsed.customer_id || (isCustomer ? (parsed.id || parsed.userId) : null);
            const id = parsed.id || parsed.customerId || parsed.customer_id || parsed.staffId || parsed.staff_id || parsed.userId || "";

            return {
                ...parsed,
                id,
                customerId,
                name,
                role,
                roleName: role,
                roleId,
                isCustomer,
                isAuthenticated: true,
                profileImage,
                avatar: profileImage,
                avatarUrl: profileImage,
                initials: parsed.initials || getInitials(name)
            };
        }
    } catch (e) {
        console.warn("Could not read session user:", e);
    }

    return {
        id: undefined,
        name: "Guest",
        firstName: "",
        lastName: "",
        email: "",
        initials: "GU",
        role: "GUEST",
        roleName: "GUEST",
        roleId: "0",
        isCustomer: false,
        isAuthenticated: false,
        profileImage: null,
        avatar: null
    };
}

export function isUserAuthenticated(user = null) {
    const u = user || getSessionUser();
    return Boolean(u && u.isAuthenticated === true && (u.id || u.customerId || u.staffId || u.email));
}

export function setSessionUser(userData) {
    if (!userData) return getSessionUser();
    try {
        const name = userData.name || `${userData.firstName || ""} ${userData.lastName || ""}`.trim() || userData.email || "Staff User";
        const rId = String(userData.roleId || userData.role_id || "").trim();
        const rName = String(userData.role || userData.roleName || "").toUpperCase().trim();
        const hasCustomerId = Boolean(userData.customerId || userData.customer_id);
        const isCustomer = hasCustomerId || userData.isCustomer === true || rId === "19" || rName.includes("CUSTOMER");

        let role = "STAFF";
        let roleId = "1";

        if (isCustomer) {
            role = "Customer";
            roleId = "19";
        } else if (rId === "3" || rName.includes("SUPER")) {
            role = "SUPER ADMIN";
            roleId = "3";
        } else if (rId === "2" || rName.includes("ADMIN")) {
            role = "ADMIN";
            roleId = "2";
        } else {
            role = "STAFF";
            roleId = "1";
        }

        const userId = userData.customerId || userData.customer_id || userData.staffId || userData.staff_id || userData.id || userData.email;
        let profileImage = userData.profileImage;
        if (profileImage === undefined) {
            profileImage = userData.avatar ?? userData.avatarUrl ?? userData.image;
        }
        if (profileImage === undefined && userId) {
            try {
                const storedPhoto = localStorage.getItem(`tradeflow_photo_${userId}`);
                if (storedPhoto && storedPhoto.startsWith("blob:")) {
                    localStorage.removeItem(`tradeflow_photo_${userId}`);
                    profileImage = null;
                } else {
                    profileImage = storedPhoto || null;
                }
            } catch {
                profileImage = null;
            }
        }
        if (typeof profileImage === "string" && profileImage.startsWith("blob:")) {
            profileImage = null;
        }
        profileImage = profileImage || null;

        if (userId) {
            try {
                if (profileImage && !profileImage.startsWith("blob:")) {
                    localStorage.setItem(`tradeflow_photo_${userId}`, profileImage);
                } else if (!profileImage) {
                    localStorage.removeItem(`tradeflow_photo_${userId}`);
                }
            } catch {
                // Ignore localStorage quota limits
            }
        }

        const customerId = userData.customerId || userData.customer_id || (isCustomer ? (userData.id || userData.userId) : null);
        const id = userData.id || userData.customerId || userData.customer_id || userData.staffId || userData.staff_id || userData.userId || "";

        // Scrub any sensitive credential fields before persistent caching
        const sanitized = { ...userData };
        delete sanitized.password;
        delete sanitized.confirmPassword;
        delete sanitized.currentPassword;
        delete sanitized.newPassword;

        const updated = {
            ...sanitized,
            id,
            customerId,
            name,
            role,
            roleName: role,
            roleId,
            isCustomer,
            isAuthenticated: true,
            profileImage,
            avatar: profileImage,
            avatarUrl: profileImage,
            initials: userData.initials || getInitials(name)
        };
        sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(updated));
        localStorage.setItem(SESSION_USER_KEY, JSON.stringify(updated));

        window.dispatchEvent(new Event("tradeflow_session_update"));
        return updated;
    } catch (e) {
        console.warn("Could not save session user:", e);
        return userData;
    }
}

export function clearSessionUser() {
    try {
        sessionStorage.removeItem(SESSION_USER_KEY);
        localStorage.removeItem(SESSION_USER_KEY);
        localStorage.removeItem("accessToken");
        localStorage.removeItem("tf_v2_jwt");
        localStorage.removeItem("tf_v2_active_store_id");
        localStorage.removeItem("tf_v2_user");
        window.dispatchEvent(new Event("tradeflow_session_update"));
    } catch (e) {
        console.warn("Could not clear session user:", e);
    }
}
