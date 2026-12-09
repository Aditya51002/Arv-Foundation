import { useLanguage } from "../context/LanguageContext.jsx";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { Mail, Lock, User, Eye, EyeOff } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { loginAdmin } from "../utils/adminAuth.js";
import { loginUser } from "../utils/userAuth.js";
import { api } from "../utils/apiClient.js";

const Login = () => {
  const { lang } = useLanguage();
  const isHindi = lang === "hi";
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [loginType, setLoginType] = useState(() =>
    location.state?.loginType === "admin" ? "admin" : "user"
  );
  const [error, setError] = useState("");
  const [form, setForm] = useState({ email: "", password: "" });

  useEffect(() => {
    if (location.state?.loginType === "admin" || location.state?.loginType === "user") {
      setLoginType(location.state.loginType);
    }
  }, [location.state?.loginType]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      if (loginType === "admin") {
        const data = await api("/api/admin/login", {
          method: "POST",
          body: { email: form.email, password: form.password },
        });

        loginAdmin(data.token);

        const from = location.state?.from?.pathname || "/admin";
        navigate(from, { replace: true });
        return;
      }

      const data = await api("/api/auth/login", {
        method: "POST",
        body: { email: form.email, password: form.password },
      });

      loginUser(data.token);

      const from = location.state?.from?.pathname || "/";
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || (loginType === "admin" ? "Admin login failed" : "User login failed"));
    }
  };

  return (
    <div className="section-shell flex items-center justify-center min-h-[70vh] pb-12">
      <title>Login — ARV Foundation</title>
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
            {isHindi ? "लॉगिन करें" : "Login"}
          </h2>
          <p className={`text-xs sm:text-sm text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
            {isHindi ? "अपने खाते में प्रवेश करें" : "Sign in to your account"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm text-slate-600 flex items-center gap-2">
              {isHindi ? "लॉगिन प्रकार" : "Login Type"}
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setLoginType("user")}
                className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  loginType === "user"
                    ? "bg-slate-100 text-slate-800 border border-slate-300"
                    : "bg-white/80 text-slate-600 border border-slate-300 hover:bg-white/90"
                }`}
              >
                {isHindi ? "यूज़र" : "User"}
              </button>
              <button
                type="button"
                onClick={() => setLoginType("admin")}
                className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  loginType === "admin"
                    ? "bg-slate-100 text-slate-800 border border-slate-300"
                    : "bg-white/80 text-slate-600 border border-slate-300 hover:bg-white/90"
                }`}
              >
                {isHindi ? "एडमिन" : "Admin"}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="login-email" className="text-sm text-slate-600 flex items-center gap-2">
              <Mail size={14} />
              {isHindi ? "ईमेल" : "Email"}
            </label>
            <input
              id="login-email"
              type="text"
              name="email"
              value={form.email}
              onChange={handleChange}
              required
              className="w-full rounded-lg border border-slate-300 bg-white/80 px-4 py-2.5 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-300/50 transition"
              placeholder={isHindi ? "आपका ईमेल" : "you@example.com"}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="login-password" className="text-sm text-slate-600 flex items-center gap-2">
              <Lock size={14} />
              {isHindi ? "पासवर्ड" : "Password"}
            </label>
            <div className="relative">
              <input
                id="login-password"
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
            <div className="flex justify-end">
              <Link
                to={loginType === "admin" ? "/forgot-password?type=admin" : "/forgot-password"}
                className="text-xs text-amber-700 hover:underline font-medium"
              >
                {isHindi ? "पासवर्ड भूल गए?" : "Forgot password?"}
              </Link>
            </div>
          </div>

          <div aria-live="polite">
            {error && <p className="text-xs text-red-500">{error}</p>}
          </div>

          <motion.button
            type="submit"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            className="w-full rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-emerald-300 py-2.5 text-sm font-semibold text-black shadow-lg"
          >
            {loginType === "admin"
              ? isHindi
                ? "एडमिन लॉगिन"
                : "Admin Sign In"
              : isHindi
              ? "लॉगिन"
              : "Sign In"}
          </motion.button>
        </form>

        <p className={`text-center text-xs text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
          {isHindi ? "खाता नहीं है? " : "Don't have an account? "}
          <Link to="/signup" className="text-amber-600 hover:underline">
            {isHindi ? "रजिस्टर करें" : "Sign up"}
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default Login;
