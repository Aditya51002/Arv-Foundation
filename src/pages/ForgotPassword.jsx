import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Mail, Loader2, ArrowLeft } from "lucide-react";
import { API_URL } from "../config";
import { useLanguage } from "../context/LanguageContext.jsx";

const GENERIC_SUCCESS =
  "If an account exists for that email, a reset link has been sent.";

const ForgotPassword = () => {
  const { lang } = useLanguage();
  const isHindi = lang === "hi";
  const [searchParams] = useSearchParams();

  const [accountType, setAccountType] = useState(() =>
    searchParams.get("type") === "admin" ? "admin" : "user"
  );
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });

  useEffect(() => {
    const paramType = searchParams.get("type");
    if (paramType === "admin" || paramType === "user") {
      setAccountType(paramType);
    }
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: "", message: "" });
    setSubmitting(true);

    const endpoint =
      accountType === "admin"
        ? "/api/admin/forgot-password"
        : "/api/auth/forgot-password";

    try {
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      if (res.status === 429) {
        setStatus({
          type: "error",
          message: isHindi
            ? "बहुत अधिक अनुरोध, 15 मिनट बाद पुनः प्रयास करें।"
            : "Too many requests, try again in 15 minutes.",
        });
        return;
      }

      setStatus({
        type: "success",
        message: isHindi
          ? "यदि इस ईमेल से कोई खाता जुड़ा है, तो रीसेट लिंक भेज दिया गया है।"
          : GENERIC_SUCCESS,
      });
    } catch {
      setStatus({
        type: "success",
        message: isHindi
          ? "यदि इस ईमेल से कोई खाता जुड़ा है, तो रीसेट लिंक भेज दिया गया है।"
          : GENERIC_SUCCESS,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="section-shell flex items-center justify-center min-h-[70vh] pb-12">
      <title>Forgot Password — ARV Foundation</title>
      <meta name="robots" content="noindex" />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="w-full max-w-md glass-card p-6 sm:p-8 border border-slate-300 rounded-2xl space-y-6"
      >
        <div className="text-center space-y-2">
          <div className="h-14 w-14 mx-auto rounded-2xl bg-white/90 border border-slate-300 grid place-items-center text-amber-600">
            <Mail size={26} />
          </div>
          <h1 className={`text-xl sm:text-2xl font-semibold ${isHindi ? "font-devanagari" : ""}`}>
            {isHindi ? "पासवर्ड भूल गए?" : "Forgot Password"}
          </h1>
          <p className={`text-xs sm:text-sm text-slate-600 ${isHindi ? "font-devanagari" : ""}`}>
            {isHindi
              ? "अपना ईमेल दर्ज करें और हम आपको रीसेट लिंक भेजेंगे।"
              : "Enter your email address to receive a password reset link."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <span className="block text-sm text-slate-600">
              {isHindi ? "खाता प्रकार" : "Account Type"}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAccountType("user")}
                className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  accountType === "user"
                    ? "bg-slate-100 text-slate-800 border border-slate-300"
                    : "bg-white/80 text-slate-600 border border-slate-300 hover:bg-white/90"
                }`}
              >
                {isHindi ? "यूज़र" : "User"}
              </button>
              <button
                type="button"
                onClick={() => setAccountType("admin")}
                className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  accountType === "admin"
                    ? "bg-slate-100 text-slate-800 border border-slate-300"
                    : "bg-white/80 text-slate-600 border border-slate-300 hover:bg-white/90"
                }`}
              >
                {isHindi ? "एडमिन" : "Admin"}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="forgot-email" className="text-sm text-slate-700 flex items-center gap-2">
              <Mail size={14} />
              {isHindi ? "ईमेल" : "Email"}
            </label>
            <input
              id="forgot-email"
              type="email"
              name="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="w-full rounded-lg border border-slate-300 bg-white/80 px-4 py-2.5 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-300/60"
              placeholder={isHindi ? "आपका ईमेल" : "you@example.com"}
            />
          </div>

          <div aria-live="polite" className="min-h-[1.25rem]">
            {status.message && (
              <p
                className={`text-xs font-medium ${
                  status.type === "error" ? "text-red-600" : "text-emerald-700"
                }`}
              >
                {status.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-emerald-300 py-2.5 text-sm font-semibold text-black shadow-lg disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {submitting && <Loader2 size={15} className="animate-spin" />}
            {submitting
              ? isHindi ? "भेज रहे हैं..." : "Sending..."
              : isHindi ? "रीसेट लिंक भेजें" : "Send Reset Link"}
          </button>
        </form>

        <div className="text-center">
          <Link
            to="/login"
            state={{ loginType: accountType }}
            className="inline-flex items-center gap-1.5 text-xs text-amber-700 hover:underline font-medium"
          >
            <ArrowLeft size={13} />
            {isHindi ? "लॉगिन पर वापस जाएँ" : "Back to Login"}
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default ForgotPassword;
