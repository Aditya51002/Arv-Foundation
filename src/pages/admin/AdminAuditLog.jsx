import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, AlertCircle, ShieldAlert, Inbox } from "lucide-react";
import AdminLayout from "../../components/AdminLayout.jsx";
import PaginationControls from "../../components/PaginationControls.jsx";
import { api } from "../../utils/apiClient.js";
import { logoutAdmin } from "../../utils/adminAuth.js";
import { useAdminRole } from "../../utils/useAdminRole.js";

const AdminAuditLog = () => {
  const navigate = useNavigate();
  const { isOwner, loading: roleLoading } = useAdminRole();
  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 50;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (roleLoading) return;
    if (!isOwner) {
      setLoading(false);
      return;
    }

    const fetchAudit = async () => {
      try {
        setLoading(true);
        const data = await api(`/api/admin/audit?page=${page}&limit=${limit}`, {
          auth: "admin",
        });
        const items = Array.isArray(data?.items) ? data.items : [];
        setLogs(items);
        setTotal(data?.total ?? items.length);
      } catch (err) {
        setError(err.message || "Failed to load audit log.");
      } finally {
        setLoading(false);
      }
    };

    fetchAudit();
  }, [page, isOwner, roleLoading]);

  const handleLogout = () => {
    logoutAdmin();
    navigate("/login", { state: { loginType: "admin" }, replace: true });
  };

  return (
    <AdminLayout
      title="Audit Log"
      subtitle="Read-only trail of sensitive admin actions (owner only)."
      onLogout={handleLogout}
    >
      {(loading || roleLoading) && (
        <div className="glass-card border border-slate-300 rounded-2xl p-16 flex flex-col items-center justify-center gap-4">
          <Loader2 size={36} className="animate-spin text-emerald-600" />
          <p className="text-slate-500 text-sm">Loading audit trail…</p>
        </div>
      )}

      {!loading && !roleLoading && !isOwner && (
        <div className="glass-card border border-amber-400/40 rounded-2xl p-10 flex flex-col items-center gap-3 text-center">
          <ShieldAlert size={36} className="text-amber-600" />
          <h2 className="text-lg font-semibold text-slate-800">Owner Access Required</h2>
          <p className="text-sm text-slate-600 max-w-md">
            Audit logs are restricted to owner accounts. Contact an owner administrator if you need access.
          </p>
        </div>
      )}

      {!loading && !roleLoading && isOwner && error && (
        <div className="glass-card border border-red-400/30 rounded-2xl p-8 flex flex-col items-center gap-3">
          <AlertCircle size={32} className="text-red-500" />
          <p className="text-red-600 text-sm">{error}</p>
        </div>
      )}

      {!loading && !roleLoading && isOwner && !error && (
        <>
          {logs.length > 0 ? (
            <div className="glass-card border border-slate-300 rounded-2xl overflow-hidden">
              <div className="max-h-[60vh] overflow-y-auto scrollbar-thin">
                <table className="w-full text-sm text-left">
                  <thead className="sticky top-0 z-10 bg-white/90 backdrop-blur-md">
                    <tr className="text-xs uppercase tracking-wide text-slate-500 border-b border-slate-300">
                      <th className="px-4 py-3">Timestamp</th>
                      <th className="px-4 py-3">Admin</th>
                      <th className="px-4 py-3">Action</th>
                      <th className="px-4 py-3">Target</th>
                      <th className="px-4 py-3">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map((entry) => (
                      <tr key={entry._id} className="border-b border-slate-200 hover:bg-white/40">
                        <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                          {entry.createdAt
                            ? new Date(entry.createdAt).toLocaleString("en-IN", {
                                dateStyle: "medium",
                                timeStyle: "short",
                              })
                            : "—"}
                        </td>
                        <td className="px-4 py-3 text-slate-800 font-medium whitespace-nowrap">
                          {entry.adminId?.email || entry.adminId?.username || "Admin"}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-emerald-700 whitespace-nowrap">
                          {entry.action}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                          {entry.targetType}
                          {entry.targetId ? ` (${entry.targetId})` : ""}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 font-mono max-w-[260px] truncate">
                          {entry.meta ? JSON.stringify(entry.meta) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="glass-card border border-slate-300 rounded-2xl py-16 flex flex-col items-center gap-3">
              <Inbox size={28} className="text-slate-400" />
              <p className="text-slate-500 text-sm">No audit log entries recorded yet.</p>
            </div>
          )}

          <PaginationControls page={page} limit={limit} total={total} onPageChange={setPage} />
        </>
      )}
    </AdminLayout>
  );
};

export default AdminAuditLog;
