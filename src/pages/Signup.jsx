import SectionHeading from "../components/SectionHeading.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { motion } from "framer-motion";
import { useState } from "react";
import { Mail, Lock, User, Eye, EyeOff, Phone, Check } from "lucide-react";
import { API_URL } from '../config';
import { Link, useNavigate } from "react-router-dom";
import ConsentCheckbox from "../components/ConsentCheckbox.jsx";
import { evaluatePassword } from "../utils/passwordRule.js";

const Signup = () => {
    const { lang } = useLanguage();
    const isHindi = lang === "hi";
    const [showPassword, setShowPassword] = useState(false);
    const [form, setForm] = useState({ username: "", email: "", phone: "", password: "" });
    const [consent, setConsent] = useState(false);
    const [status, setStatus] = useState({ type: "", message: "" });
    const [submitting, setSubmitting] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => {
        setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStatus({ type: "", message: "" });
        const pwCheck = evaluatePassword(form.password);
        if (!pwCheck.valid) {
            setStatus({ type: "error", message: pwCheck.error });
            return;
        }
        if (!consent) {
            setStatus({ type: "error", message: "Please agree to the Privacy Policy before creating an account." });
            return;
        }
        setSubmitting(true);
        try {
            const response = await fetch(`${API_URL}/api/auth/signup`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ ...form, consent: true })
            });
            const data = await response.json();
            if (response.ok) {
                setStatus({ type: "success", message: "Account created successfully. Redirecting to login..." });
                setTimeout(() => navigate('/login'), 800);
            } else {
                const validationMessage = Array.isArray(data.errors)
                    ? data.errors.map((error) => error.msg).join(", ")
                    : data.message;
                setStatus({ type: "error", message: validationMessage || "Signup failed" });
            }
        } catch (error) {
            console.error("Signup error:", error);
            setStatus({ type: "error", message: "Error connecting to server" });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="section-shell flex items-center justify-center min-h-[70vh] pb-12 pt-12">
            <title>Sign Up — ARV Foundation</title>
            <meta name="robots" content="noindex" />
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="w-full max-w-md glass-card p-6 sm:p-8 border border-slate-300 rounded-2xl space-y-6"
            >
                <div className="text-center space-y-2">
                    <div className="h-14 w-14 mx-auto rounded-2xl bg-white/90 border border-slate-300 grid place-items-center text-amber-600">
                        <User size={28} />
                    </div>
                    <h2 className={`text-xl sm:text-2xl font-semibold ${isHindi ? "font-devanagari" : ""}`}>
                        {isHindi ? "साइन अप करें" : "Sign Up"}
                    </h2>
                    <p className={`text-xs sm:text-sm text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                        {isHindi
                            ? "नया खाता बनाएँ"
                            : "Create a new account"}
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-sm text-slate-600 flex items-center gap-2">
                            <User size={14} />
                            {isHindi ? "उपयोगकर्ता नाम" : "Username"}
                        </label>
                        <input
                            type="text"
                            name="username"
                            value={form.username}
                            onChange={handleChange}
                            required
                            className="w-full rounded-lg border border-slate-300 bg-white/80 px-4 py-2.5 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-300/50 transition"
                            placeholder={isHindi ? "आपका नाम" : "Your Name"}
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm text-slate-600 flex items-center gap-2">
                            <Mail size={14} />
                            {isHindi ? "ईमेल" : "Email"}
                        </label>
                        <input
                            type="email"
                            name="email"
                            value={form.email}
                            onChange={handleChange}
                            required
                            className="w-full rounded-lg border border-slate-300 bg-white/80 px-4 py-2.5 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-300/50 transition"
                            placeholder={isHindi ? "आपका ईमेल" : "you@example.com"}
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm text-slate-600 flex items-center gap-2">
                            <Phone size={14} />
                            {isHindi ? "फ़ोन नंबर" : "Phone Number"}
                        </label>
                        <input
                            type="tel"
                            name="phone"
                            value={form.phone}
                            onChange={handleChange}
                            required
                            minLength={10}
                            maxLength={10}
                            className="w-full rounded-lg border border-slate-300 bg-white/80 px-4 py-2.5 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-300/50 transition"
                            placeholder="+91 xxxxxxxxxx"
                        />
                    </div>

                    <div className="space-y-2">
                        <label htmlFor="signup-password" className="text-sm text-slate-600 flex items-center gap-2">
                            <Lock size={14} />
                            {isHindi ? "पासवर्ड" : "Password"}
                        </label>
                        <div className="relative">
                            <input
                                id="signup-password"
                                type={showPassword ? "text" : "password"}
                                name="password"
                                value={form.password}
                                onChange={handleChange}
                                required
                                className="w-full rounded-lg border border-slate-300 bg-white/80 px-4 py-2.5 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-300/50 transition pr-10"
                                placeholder="••••••••"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((v) => !v)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700"
                            >
                                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                        {(() => {
                            const pw = evaluatePassword(form.password);
                            return (
                                <ul className="text-xs space-y-1 pt-1 text-slate-600">
                                    <li className={`flex items-center gap-1.5 ${pw.minLengthOk && pw.maxLengthOk ? "text-emerald-700" : ""}`}>
                                        <Check size={12} className={pw.minLengthOk && pw.maxLengthOk ? "opacity-100" : "opacity-30"} />
                                        8–128 characters
                                    </li>
                                    <li className={`flex items-center gap-1.5 ${pw.hasLetter ? "text-emerald-700" : ""}`}>
                                        <Check size={12} className={pw.hasLetter ? "opacity-100" : "opacity-30"} />
                                        At least one letter
                                    </li>
                                    <li className={`flex items-center gap-1.5 ${pw.hasNumber ? "text-emerald-700" : ""}`}>
                                        <Check size={12} className={pw.hasNumber ? "opacity-100" : "opacity-30"} />
                                        At least one number
                                    </li>
                                </ul>
                            );
                        })()}
                    </div>

                    <ConsentCheckbox
                        id="signup-privacy-consent"
                        checked={consent}
                        onChange={setConsent}
                        disabled={submitting}
                    />

                    <motion.button
                        type="submit"
                        disabled={submitting}
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.98 }}
                        className="w-full rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-emerald-300 py-2.5 text-sm font-semibold text-black shadow-lg disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                        {submitting ? "Creating account..." : isHindi ? "साइन अप" : "Sign Up"}
                    </motion.button>

                    {status.message && (
                        <p className={`text-xs ${status.type === "success" ? "text-emerald-700" : "text-red-500"}`}>
                            {status.message}
                        </p>
                    )}
                </form>

                <p className={`text-center text-xs text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                    {isHindi
                        ? "क्या आपके पास पहले से एक खाता मौजूद है? "
                        : "Already have an account? "}
                    <Link to="/login" className="text-amber-600 hover:underline">
                        {isHindi ? "लॉग इन करें" : "Login"}
                    </Link>
                </p>
            </motion.div>
        </div>
    );
};

export default Signup;
