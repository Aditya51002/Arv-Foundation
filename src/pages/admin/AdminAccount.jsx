import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Users, Send, Loader2, Shield } from "lucide-react";
import AdminLayout from "../../components/AdminLayout.jsx";
import ChangePasswordForm from "../../components/ChangePasswordForm.jsx";
import { api } from "../../utils/apiClient.js";
import { logoutAdmin } from "../../utils/adminAuth.js";
import { useAdminRole } from "../../utils/useAdminRole.js";

const AdminAccount = () => {
  const navigate = useNavigate();
  const { isOwner, loading: roleLoading } = useAdminRole();

  const [currentAdminId, setCurrentAdminId] = useState(null);
  const [admins, setAdmins] = useState([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [sendingId, setSendingId] = useState(null);
  const [toast, setToast] = useState({ type: "", message: "" });

  const loadOwnerDirectory = useCallback(async () => {
    try {
      setLoadingAdmins(true);
      const [meData, listData] = await Promise.all([
        api("/api/admin/me", { auth: "admin" }),
        api("/api/admin/admins", { auth: "admin" }),
      ]);
      setCurrentAdminId(meData?.id ? String(meData.id) : null);
      setAdmins(Array.isArray(listData?.items) ? listData.items : []);
    } catch (err) {
      setToast({
        type: "error",
        message: err.message || "Failed to load admin directory.",
      });
    } finally {
      setLoadingAdmins(false);
    }
  }, []);

  useEffect(() => {
    if (!roleLoading && isOwner) {
      loadOwnerDirectory();
    }
  }, [roleLoading, isOwner, loadOwnerDirectory]);

  const handleLogout = () => {
    logoutAdmin();
    navigate("/login", { state: { loginType: "admin" }, replace: true });
  };

  const handleSendReset = async (targetAdmin) => {
    if (
      !window.confirm(
        `Send a 15-minute password reset link to ${targetAdmin.email}?`
      )
    ) {
      return;
    }

    setToast({ type: "", message: "" });
    setSendingId(targetAdmin._id);
    try {
      const res = await api(`/api/admin/admins/${targetAdmin._id}/send-reset`, {
        method: "POST",
        auth: "admin",
      });
      setToast({
        type: "success",
        message: res?.message || `Reset link sent to ${targetAdmin.email}.`,
      });
    } catch (err) {
      setToast({
        type: "error",
        message: err.message || "Failed to send reset link.",
      });
    } finally {
      setSendingId(null);
    }
  };

  return (
    <AdminLayout
      title="Account"
      subtitle="Update your password and manage administrator recovery links."
      onLogout={handleLogout}
    >
      <ChangePasswordForm mode="admin" idPrefix="admin-change" />

      {!roleLoading && isOwner && (
        <div className="glass-card border border-slate-300 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-white/90 border border-slate-300 grid place-items-center text-emerald-700">
              <Users size={18} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800">
                Admin Directory (Owner Tools)
              </h2>
              <p className="text-xs text-slate-500">
                Send a temporary reset link to another admin without seeing their password. Keep at least two owner accounts.
              </p>
            </div>
          </div>

          <div aria-live="polite" className="min-h-[1.25rem]">
            {toast.message && (
              <p
                className={`text-xs font-medium px-3 py-2 rounded-lg border ${
                  toast.type === "success"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-red-50 border-red-200 text-red-700"
                }`}
              >
                {toast.message}
              </p>
            )}
          </div>

          {loadingAdmins ? (
            <div className="py-8 flex items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 size={18} className="animate-spin text-emerald-600" />
              Loading admins…
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="text-xs uppercase tracking-wide text-slate-500 border-b border-slate-300">
                    <th className="py-2.5 pr-4">Admin</th>
                    <th className="py-2.5 pr-4">Email</th>
                    <th className="py-2.5 pr-4">Role</th>
                    <th className="py-2.5 pr-4">Password Updated</th>
                    <th className="py-2.5 text-right">Recovery</th>
                  </tr>
                </thead>
                <tbody>
                  {admins.map((a) => {
                    const isSelf = currentAdminId && String(a._id) === currentAdminId;
                    return (
                      <tr key={a._id} className="border-b border-slate-200 last:border-b-0">
                        <td className="py-3 pr-4 font-medium text-slate-800">
                          {a.username}
                          {isSelf && (
                            <span className="ml-2 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                              You
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-slate-600">{a.email}</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${
                              a.role === "owner"
                                ? "bg-amber-100 text-amber-900 border border-amber-300"
                                : "bg-slate-100 text-slate-700 border border-slate-300"
                            }`}
                          >
                            <Shield size={11} />
                            {a.role || "editor"}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-500">
                          {a.passwordChangedAt
                            ? new Date(a.passwordChangedAt).toLocaleDateString("en-IN", {
                                dateStyle: "medium",
                              })
                            : "—"}
                        </td>
                        <td className="py-3 text-right">
                          {isSelf ? (
                            <span className="text-xs text-slate-400">Use form above</span>
                          ) : (
                            <button
                              type="button"
                              disabled={sendingId === a._id}
                              onClick={() => handleSendReset(a)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                            >
                              {sendingId === a._id ? (
                                <Loader2 size={12} className="animate-spin" />
                              ) : (
                                <Send size={12} />
                              )}
                              Send reset link
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminAccount;
