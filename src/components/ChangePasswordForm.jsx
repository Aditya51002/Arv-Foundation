import { useState } from "react";
import { Lock, Eye, EyeOff, Check, Loader2 } from "lucide-react";
import { api } from "../utils/apiClient.js";
import { evaluatePassword } from "../utils/passwordRule.js";
import { loginUser } from "../utils/userAuth.js";
import { loginAdmin } from "../utils/adminAuth.js";
import { useLanguage } from "../context/LanguageContext.jsx";

const ChangePasswordForm = ({ mode = "user", idPrefix = "change" }) => {
  const { lang } = useLanguage();
  const isHindi = lang === "hi";
  const isAdmin = mode === "admin";

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });

  const checks = evaluatePassword(newPassword);
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: "", message: "" });

    if (!currentPassword) {
      setStatus({
        type: "error",
        message: isHindi ? "वर्तमान पासवर्ड आवश्यक है।" : "Current password is required.",
      });
      return;
    }

    if (!checks.valid) {
      setStatus({ type: "error", message: checks.error });
      return;
    }

    if (newPassword !== confirmPassword) {
      setStatus({
        type: "error",
        message: isHindi ? "नए पासवर्ड मेल नहीं खाते।" : "New passwords do not match.",
      });
      return;
    }

    if (newPassword === currentPassword) {
      setStatus({
        type: "error",
        message: isHindi
          ? "नया पासवर्ड वर्तमान पासवर्ड से अलग होना चाहिए।"
          : "New password must differ from current password.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = isAdmin ? "/api/admin/change-password" : "/api/auth/change-password";
      const data = await api(endpoint, {
        method: "POST",
        auth: isAdmin ? "admin" : "user",
        body: { currentPassword, newPassword },
      });

      if (data?.token) {
        if (isAdmin) {
          loginAdmin(data.token);
        } else {
          loginUser(data.token);
        }
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setStatus({
        type: "success",
        message: isHindi
          ? "पासवर्ड सफलतापूर्वक अपडेट किया गया। अन्य डिवाइस से सत्र लॉग आउट कर दिए गए हैं।"
          : "Password changed. Other signed-in sessions have been logged out.",
      });
    } catch (err) {
      setStatus({
        type: "error",
        message: err.message || "Failed to update password.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="glass-card border border-slate-300 rounded-2xl p-6 space-y-5">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-white/90 border border-slate-300 grid place-items-center text-amber-600">
          <Lock size={18} />
        </div>
        <div>
          <h2 className={`text-lg font-semibold text-slate-800 ${isHindi ? "font-devanagari" : ""}`}>
            {isHindi ? "पासवर्ड बदलें" : "Change Password"}
          </h2>
          <p className="text-xs text-slate-500">
            {isHindi
              ? "नया पासवर्ड चुनें। इससे अन्य सभी डिवाइस लॉग आउट हो जाएँगे।"
              : "Choose a strong password. Changing it logs out other devices."}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
        <div className="space-y-1.5">
          <label htmlFor={`${idPrefix}-current`} className="block text-sm text-slate-700 font-medium">
            {isHindi ? "वर्तमान पासवर्ड" : "Current Password"}
          </label>
          <div className="relative">
            <input
              id={`${idPrefix}-current`}
              type={showCurrent ? "text" : "password"}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="w-full rounded-lg border border-slate-300 bg-white/80 px-4 py-2.5 pr-10 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-300/60"
            />
            <button
              type="button"
              onClick={() => setShowCurrent((v) => !v)}
              aria-label={showCurrent ? "Hide current password" : "Show current password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700"
            >
              {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor={`${idPrefix}-new`} className="block text-sm text-slate-700 font-medium">
            {isHindi ? "नया पासवर्ड" : "New Password"}
          </label>
          <div className="relative">
            <input
              id={`${idPrefix}-new`}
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
              aria-label={showNew ? "Hide new password" : "Show new password"}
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
          <label htmlFor={`${idPrefix}-confirm`} className="block text-sm text-slate-700 font-medium">
            {isHindi ? "नए पासवर्ड की पुष्टि करें" : "Confirm New Password"}
          </label>
          <div className="relative">
            <input
              id={`${idPrefix}-confirm`}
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

        <div aria-live="polite" className="min-h-[1.25rem]">
          {status.message && (
            <p className={`text-xs font-medium ${status.type === "success" ? "text-emerald-700" : "text-red-600"}`}>
              {status.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-emerald-300 px-6 py-2.5 text-sm font-semibold text-black shadow-lg disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {submitting && <Loader2 size={15} className="animate-spin" />}
          {submitting
            ? isHindi ? "सहेजा जा रहा है..." : "Updating..."
            : isHindi ? "पासवर्ड अपडेट करें" : "Update Password"}
        </button>
      </form>
    </div>
  );
};

export default ChangePasswordForm;
