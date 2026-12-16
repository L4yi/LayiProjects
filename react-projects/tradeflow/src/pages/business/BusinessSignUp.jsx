import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import businessAuthService from "../../services/businessAuthService";
import { BrandLogo } from "../../components/common";
import { SELLING_CHANNELS, toStoreSlug } from "../../utils/businessSetup";

export default function BusinessSignUp() {
    const navigate = useNavigate();
    const location = useLocation();

    const [step, setStep] = useState(1);
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [email, setEmail] = useState(location.state?.email || "");
    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const [storeName, setStoreName] = useState("");
    const [storeSlug, setStoreSlug] = useState("");
    const [slugTouched, setSlugTouched] = useState(false);
    const [sellingChannels, setSellingChannels] = useState(["online"]);

    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const validateStepOne = () => {
        const nextErrors = {};
        if (!firstName.trim()) nextErrors.firstName = "First name is required.";
        if (!lastName.trim()) nextErrors.lastName = "Last name is required.";

        const trimmedEmail = email.trim();
        if (!trimmedEmail) {
            nextErrors.email = "Email address is required.";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            nextErrors.email = "Please enter a valid email address.";
        }

        if (!phone.trim()) nextErrors.phone = "Phone number is required.";

        if (!password) {
            nextErrors.password = "Password is required.";
        } else if (password.length < 8 || !/(?=.*[a-zA-Z])(?=.*[0-9])/.test(password)) {
            nextErrors.password = "Password must be at least 8 characters and contain both letters and numbers.";
        }

        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleNextStep = (e) => {
        e.preventDefault();
        setServerError("");
        if (!validateStepOne()) return;
        setStep(2);
    };

    const toggleChannel = (channelId) => {
        setSellingChannels((prev) => {
            if (prev.includes(channelId)) {
                return prev.length > 1 ? prev.filter((id) => id !== channelId) : prev;
            }
            return [...prev, channelId];
        });
    };

    const handleStoreNameChange = (val) => {
        setStoreName(val);
        if (!slugTouched) {
            setStoreSlug(val ? toStoreSlug(val) : "");
        }
        if (errors.storeName) {
            setErrors((prev) => ({ ...prev, storeName: "" }));
        }
    };

    const submitRegistration = async (skipPersonalization = false) => {
        if (isSubmitting) return;
        setServerError("");

        const finalStoreName = skipPersonalization
            ? (storeName.trim() || `${firstName.trim()}'s Store`)
            : storeName.trim();

        if (!skipPersonalization && !finalStoreName) {
            setErrors((prev) => ({ ...prev, storeName: "Please enter a business or store name (or choose Skip setup)." }));
            return;
        }

        setIsSubmitting(true);
        try {
            const finalSlug = toStoreSlug(storeSlug || finalStoreName);
            const res = await businessAuthService.registerBusiness({
                firstName: firstName.trim(),
                lastName: lastName.trim(),
                emailAddress: email.trim(),
                phoneNumber: phone.trim(),
                password,
                storeName: finalStoreName,
                storeSlug: finalSlug,
                sellingChannels,
            });

            if (res.success) {
                navigate(res.redirectTo || "/dashboard", { replace: true });
            } else {
                setServerError(res.message || "Could not create your store account. Please try again.");
            }
        } catch (err) {
            setServerError(err.message || "Connection error. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleStepTwoSubmit = (e) => {
        e.preventDefault();
        submitRegistration(false);
    };

    return (
        <section className="auth-section">
            <div className="auth-background">
                <div className="overlay-bg">
                    <div className="form-container customer-auth-container">
                        <div className="form-content">
                            <div className="inner-form">
                                <BrandLogo to="/" />

                                <div className="form-header">
                                    <div className="business-step-indicator">
                                        Step {step} of 2
                                    </div>
                                    <h2>{step === 1 ? "Open Your Store" : "Set Up Your Store"}</h2>
                                    <p>
                                        {step === 1 ? (
                                            <>
                                                Already have a store?{" "}
                                                <Link to="/signin" state={{ email: email.trim() }} className="link">
                                                    Sign In
                                                </Link>
                                            </>
                                        ) : (
                                            "Tell us how you plan to sell and name your workspace."
                                        )}
                                    </p>
                                </div>

                                {serverError && (
                                    <div className="auth-error-alert" role="alert">
                                        <i className="bi bi-exclamation-triangle-fill"></i> {serverError}
                                    </div>
                                )}

                                {step === 1 ? (
                                    <form onSubmit={handleNextStep} className="input-container" noValidate>
                                        <div className="name-input-grid">
                                            <div className="input-wrapper">
                                                <label htmlFor="bizFirstName">First Name</label>
                                                <input
                                                    type="text"
                                                    className={`text-field ${errors.firstName ? "is-invalid" : ""}`}
                                                    id="bizFirstName"
                                                    placeholder="e.g. Layi"
                                                    value={firstName}
                                                    onChange={(e) => {
                                                        setFirstName(e.target.value);
                                                        if (errors.firstName) setErrors((prev) => ({ ...prev, firstName: "" }));
                                                    }}
                                                    autoComplete="given-name"
                                                />
                                                {errors.firstName && (
                                                    <span className="inline-error">
                                                        <i className="bi bi-exclamation-circle"></i> {errors.firstName}
                                                    </span>
                                                )}
                                            </div>

                                            <div className="input-wrapper">
                                                <label htmlFor="bizLastName">Last Name</label>
                                                <input
                                                    type="text"
                                                    className={`text-field ${errors.lastName ? "is-invalid" : ""}`}
                                                    id="bizLastName"
                                                    placeholder="e.g. Olawale"
                                                    value={lastName}
                                                    onChange={(e) => {
                                                        setLastName(e.target.value);
                                                        if (errors.lastName) setErrors((prev) => ({ ...prev, lastName: "" }));
                                                    }}
                                                    autoComplete="family-name"
                                                />
                                                {errors.lastName && (
                                                    <span className="inline-error">
                                                        <i className="bi bi-exclamation-circle"></i> {errors.lastName}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="input-wrapper">
                                            <label htmlFor="bizEmail">Work E-mail Address</label>
                                            <input
                                                type="text"
                                                inputMode="email"
                                                className={`text-field ${errors.email ? "is-invalid" : ""}`}
                                                id="bizEmail"
                                                placeholder="owner@yourbusiness.com"
                                                value={email}
                                                onChange={(e) => {
                                                    setEmail(e.target.value);
                                                    if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
                                                }}
                                                autoComplete="email"
                                            />
                                            {errors.email && (
                                                <span className="inline-error">
                                                    <i className="bi bi-exclamation-circle"></i> {errors.email}
                                                </span>
                                            )}
                                        </div>

                                        <div className="input-wrapper">
                                            <label htmlFor="bizPhone">Phone Number</label>
                                            <input
                                                type="text"
                                                inputMode="tel"
                                                className={`text-field ${errors.phone ? "is-invalid" : ""}`}
                                                id="bizPhone"
                                                placeholder="+234 801 234 5678"
                                                value={phone}
                                                onChange={(e) => {
                                                    setPhone(e.target.value);
                                                    if (errors.phone) setErrors((prev) => ({ ...prev, phone: "" }));
                                                }}
                                                autoComplete="tel"
                                            />
                                            {errors.phone && (
                                                <span className="inline-error">
                                                    <i className="bi bi-exclamation-circle"></i> {errors.phone}
                                                </span>
                                            )}
                                        </div>

                                        <div className="input-wrapper">
                                            <label htmlFor="bizPassword">Password</label>
                                            <div className="password-input-group">
                                                <input
                                                    type={showPassword ? "text" : "password"}
                                                    className={`text-field ${errors.password ? "is-invalid" : ""}`}
                                                    id="bizPassword"
                                                    placeholder="Create strong password"
                                                    value={password}
                                                    onChange={(e) => {
                                                        setPassword(e.target.value);
                                                        if (errors.password) setErrors((prev) => ({ ...prev, password: "" }));
                                                    }}
                                                    autoComplete="new-password"
                                                />
                                                <button
                                                    type="button"
                                                    className="password-toggle-btn"
                                                    onClick={() => setShowPassword(!showPassword)}
                                                    title="Toggle Password Visibility"
                                                >
                                                    <i className={`bi bi-eye${showPassword ? "-slash" : ""}`}></i>
                                                </button>
                                            </div>
                                            {errors.password && (
                                                <span className="inline-error">
                                                    <i className="bi bi-exclamation-circle"></i> {errors.password}
                                                </span>
                                            )}
                                        </div>

                                        <button
                                            className="btn-primary customer-primary-btn"
                                            type="submit"
                                            title="Continue to Store Setup"
                                        >
                                            <span>Continue to Store Setup</span>
                                            <i className="bi bi-arrow-right"></i>
                                        </button>

                                        <p className="biz-alt-link-row">
                                            Shopping as a customer?{" "}
                                            <Link to="/customer/signup" className="link">
                                                Create Customer Account
                                            </Link>
                                        </p>
                                    </form>
                                ) : (
                                    <form onSubmit={handleStepTwoSubmit} className="input-container" noValidate>
                                        <div className="input-wrapper">
                                            <label>Where would you like to sell?</label>
                                            <div className="biz-channel-chips">
                                                {SELLING_CHANNELS.map((ch) => {
                                                    const selected = sellingChannels.includes(ch.id);
                                                    return (
                                                        <button
                                                            key={ch.id}
                                                            type="button"
                                                            className={`biz-channel-chip ${selected ? "active" : ""}`}
                                                            onClick={() => toggleChannel(ch.id)}
                                                        >
                                                            <i className={`bi ${selected ? "bi-check-circle-fill" : "bi-plus-circle"}`}></i>
                                                            <span>{ch.label}</span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        <div className="input-wrapper">
                                            <label htmlFor="bizStoreName">Store / Business Name</label>
                                            <input
                                                type="text"
                                                className={`text-field ${errors.storeName ? "is-invalid" : ""}`}
                                                id="bizStoreName"
                                                placeholder="e.g. Layi Electronics"
                                                value={storeName}
                                                onChange={(e) => handleStoreNameChange(e.target.value)}
                                            />
                                            {errors.storeName && (
                                                <span className="inline-error">
                                                    <i className="bi bi-exclamation-circle"></i> {errors.storeName}
                                                </span>
                                            )}
                                        </div>

                                        <div className="input-wrapper">
                                            <label htmlFor="bizStoreSlug">Store URL Slug</label>
                                            <input
                                                type="text"
                                                className="text-field"
                                                id="bizStoreSlug"
                                                placeholder="layi-electronics"
                                                value={storeSlug}
                                                onChange={(e) => {
                                                    setSlugTouched(true);
                                                    setStoreSlug(e.target.value);
                                                }}
                                            />
                                            <span className="biz-slug-preview">
                                                Storefront preview handle: /s/{toStoreSlug(storeSlug || storeName || "my-store")}
                                            </span>
                                        </div>

                                        <button
                                            className="btn-primary customer-primary-btn"
                                            type="submit"
                                            disabled={isSubmitting}
                                            title="Launch Store Workspace"
                                        >
                                            {isSubmitting ? (
                                                <>
                                                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                                    Creating Store...
                                                </>
                                            ) : (
                                                <>
                                                    <i className="bi bi-shop"></i> Launch Store Workspace
                                                </>
                                            )}
                                        </button>

                                        <div className="biz-step-secondary-row">
                                            <button
                                                type="button"
                                                className="biz-text-action-btn"
                                                onClick={() => setStep(1)}
                                                disabled={isSubmitting}
                                            >
                                                <i className="bi bi-arrow-left"></i> Back
                                            </button>
                                            <button
                                                type="button"
                                                className="biz-text-action-btn"
                                                onClick={() => submitRegistration(true)}
                                                disabled={isSubmitting}
                                            >
                                                Skip setup &amp; open workspace
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
