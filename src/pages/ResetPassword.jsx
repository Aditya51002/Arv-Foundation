import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Lock, Eye, EyeOff, Check, AlertCircle, Loader2 } from "lucide-react";
import { api } from "../utils/apiClient.js";
import { evaluatePassword } from "../utils/passwordRule.js";
import { useLanguage } from "../context/LanguageContext.jsx";

const TOKEN_FORMAT = /^[a-f0-9]{64}$/;

const ResetPassword = () => {
  const { lang } = useLanguage();
  const isHindi = lang === "hi";
  const navigate = useNavigate();

  // Capture query params synchronously on initial render so StrictMode double-effect preserves them
  const [token] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("token") || "";
  });
  const [isAdmin] = useState(() => {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).get("type") === "admin";
  });

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });

  // Strip the sensitive token from the address bar right away
  useEffect(() => {
    if (typeof window !== "undefined" && window.location.search) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  const tokenValidFormat = TOKEN_FORMAT.test(token);
  const checks = evaluatePassword(newPassword);
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;
  const forgotPath = isAdmin ? "/forgot-password?type=admin" : "/forgot-password";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: "", message: "" });

    if (!checks.valid) {
      setStatus({ type: "error", message: checks.error });
      return;
    }

    if (newPassword !== confirmPassword) {
      setStatus({
        type: "error",
        message: isHindi ? "पासवर्ड मेल नहीं खाते।" : "Passwords do not match.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = isAdmin
        ? "/api/admin/reset-password"
        : "/api/auth/reset-password";
      await api(endpoint, {
        method: "POST",
        body: { token, password: newPassword },
      });

      setStatus({
        type: "success",
        message: isHindi
          ? "पासवर्ड अपडेट हो गया। लॉगिन पर ले जा रहे हैं..."
          : "Password updated. Redirecting to login...",
      });

      setTimeout(() => {
        navigate("/login", {
          state: isAdmin ? { loginType: "admin" } : undefined,
          replace: true,
        });
      }, 2000);
    } catch (err) {
      setStatus({
        type: "error",
        message: err.message || "This reset link is invalid or has expired.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="section-shell flex items-center justify-center min-h-[70vh] pb-12">
      <title>Reset Password — ARV Foundation</title>
      <meta name="robots" content="noindex" />
      <meta name="referrer" content="no-referrer" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="w-full max-w-md glass-card p-6 sm:p-8 border border-slate-300 rounded-2xl space-y-6"
      >
        <div className="text-center space-y-2">
          <div className="h-14 w-14 mx-auto rounded-2xl bg-white/90 border border-slate-300 grid place-items-center text-amber-600">
            <Lock size={26} />
          </div>
          <h1 className={`text-xl sm:text-2xl font-semibold ${isHindi ? "font-devanagari" : ""}`}>
            {isHindi ? "पासवर्ड रीसेट करें" : "Reset Password"}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            {isAdmin ? "Administrator account recovery" : "Create a new password for your account"}
          </p>
        </div>

        {!tokenValidFormat ? (
          <div className="space-y-4 text-center" aria-live="polite">
            <div className="flex flex-col items-center gap-2 text-red-600">
              <AlertCircle size={28} />
              <p className="text-sm font-medium">This link is invalid.</p>
            </div>
            <Link
              to={forgotPath}
              className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-emerald-300 px-5 py-2.5 text-sm font-semibold text-black shadow-md"
            >
              Request a new reset link
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="reset-new-password" className="block text-sm text-slate-700 font-medium">
                {isHindi ? "नया पासवर्ड" : "New Password"}
              </label>
              <div className="relative">
                <input
                  id="reset-new-password"
                  type={showNew ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                  className="w-full rounded-lg border border-slate-300 bg-white/80 px-4 py-2.5 pr-10 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-300/60"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  aria-label={showNew ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700"
                >
                  {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <ul className="text-xs space-y-1 pt-1 text-slate-600">
                <li className={`flex items-center gap-1.5 ${checks.minLengthOk && checks.maxLengthOk ? "text-emerald-700" : ""}`}>
                  <Check size={12} className={checks.minLengthOk && checks.maxLengthOk ? "opacity-100" : "opacity-30"} />
                  8–128 characters
                </li>
                <li className={`flex items-center gap-1.5 ${checks.hasLetter ? "text-emerald-700" : ""}`}>
                  <Check size={12} className={checks.hasLetter ? "opacity-100" : "opacity-30"} />
                  At least one letter
                </li>
                <li className={`flex items-center gap-1.5 ${checks.hasNumber ? "text-emerald-700" : ""}`}>
                  <Check size={12} className={checks.hasNumber ? "opacity-100" : "opacity-30"} />
                  At least one number
                </li>
              </ul>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reset-confirm-password" className="block text-sm text-slate-700 font-medium">
                {isHindi ? "पासवर्ड की पुष्टि करें" : "Confirm Password"}
              </label>
              <div className="relative">
                <input
                  id="reset-confirm-password"
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                  className="w-full rounded-lg border border-slate-300 bg-white/80 px-4 py-2.5 pr-10 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-300/60"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={showConfirm ? "Hide confirmation password" : "Show confirmation password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700"
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {confirmPassword.length > 0 && (
                <p className={`text-xs ${passwordsMatch ? "text-emerald-700" : "text-red-600"}`}>
                  {passwordsMatch ? "Passwords match" : "Passwords do not match"}
                </p>
              )}
            </div>

            <div aria-live="polite" className="min-h-[1.25rem] space-y-1">
              {status.message && (
                <p
                  className={`text-xs font-medium ${
                    status.type === "success" ? "text-emerald-700" : "text-red-600"
                  }`}
                >
                  {status.message}
                </p>
              )}
              {status.type === "error" && (
                <p className="text-xs">
                  <Link to={forgotPath} className="text-amber-700 hover:underline font-medium">
                    Request a new reset email
                  </Link>
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || status.type === "success"}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-emerald-300 py-2.5 text-sm font-semibold text-black shadow-lg disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {submitting && <Loader2 size={15} className="animate-spin" />}
              {submitting
                ? isHindi ? "अपडेट कर रहे हैं..." : "Updating..."
                : isHindi ? "पासवर्ड अपडेट करें" : "Reset Password"}
            </button>
          </form>
        )}
      </motion.div>
    </div>
  );
};

export default ResetPassword;
