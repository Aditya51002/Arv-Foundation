import { useNavigate } from "react-router-dom";
import { useState, useEffect, useMemo } from "react";
import { logoutAdmin } from "../../utils/adminAuth.js";
import AdminLayout from "../../components/AdminLayout.jsx";
import PaginationControls from "../../components/PaginationControls.jsx";
import { API_URL } from "../../config";
import {
  Search,
  Loader2,
  AlertCircle,
  Inbox,
  Download,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";

const AdminSubscribers = () => {
  const navigate = useNavigate();
  const [subscribers, setSubscribers] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 50;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const fetchSubscribers = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("adminToken");
        const res = await fetch(`${API_URL}/api/admin/subscribers?page=${page}&limit=${limit}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.message || "Failed to load subscribers.");
        }
        const items = Array.isArray(data?.items) ? data.items : [];
        setSubscribers(items);
        setTotal(data?.total ?? items.length);
      } catch (_err) {
        setError("Failed to load subscribers.");
      } finally {
        setLoading(false);
      }
    };
    fetchSubscribers();
  }, [page]);

  const handleLogout = () => {
    logoutAdmin();
    navigate("/admin/login", { replace: true });
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleToggleActive = async (id) => {
    const existing = subscribers.find((s) => s._id === id);
    if (!existing) return;

    const nextActive = !existing.active;
    setSubscribers((prev) =>
      prev.map((s) => (s._id === id ? { ...s, active: nextActive } : s))
    );

    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_URL}/api/admin/subscribers/${id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ active: nextActive }),
      });
      if (!res.ok) throw new Error("Failed to update subscriber");
      showToast("Subscriber status updated.");
    } catch (err) {
      setSubscribers((prev) =>
        prev.map((s) => (s._id === id ? { ...s, active: existing.active } : s))
      );
      showToast(err.message || "Failed to update subscriber.");
    }
  };

  const handleExportCsv = async () => {
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_URL}/api/admin/subscribers/export.csv`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "subscribers.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast(err.message || "Failed to export CSV.");
    }
  };

  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return subscribers;
    const q = searchQuery.toLowerCase();
    return subscribers.filter((s) => s.email?.toLowerCase().includes(q));
  }, [subscribers, searchQuery]);

  const activeCount = subscribers.filter((s) => s.active).length;

  return (
    <>
      <AdminLayout
        title="Newsletter Subscribers"
        subtitle="Manage newsletter subscribers and export mailing lists."
        onLogout={handleLogout}
      >
        {loading && (
          <div className="glass-card border border-slate-300 rounded-2xl p-16 flex flex-col items-center justify-center gap-4">
            <Loader2 size={36} className="animate-spin text-emerald-600" />
            <p className="text-slate-500 text-sm">Loading subscribers…</p>
          </div>
        )}

        {!loading && error && (
          <div className="glass-card border border-red-400/30 rounded-2xl p-8 flex flex-col items-center gap-3">
            <AlertCircle size={32} className="text-red-500" />
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        {!loading && !error && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 mb-4 sm:mb-6">
              <div className="glass-card p-3 sm:p-5 border border-slate-300 rounded-2xl">
                <p className="text-[10px] sm:text-xs uppercase tracking-wide text-slate-500">Total</p>
                <p className="mt-1 sm:mt-2 text-xl sm:text-3xl font-semibold text-amber-600">{total}</p>
              </div>
              <div className="glass-card p-3 sm:p-5 border border-slate-300 rounded-2xl">
                <p className="text-[10px] sm:text-xs uppercase tracking-wide text-slate-500">Active (Page)</p>
                <p className="mt-1 sm:mt-2 text-xl sm:text-3xl font-semibold text-emerald-700">{activeCount}</p>
              </div>
              <div className="glass-card p-3 sm:p-5 border border-slate-300 rounded-2xl">
                <p className="text-[10px] sm:text-xs uppercase tracking-wide text-slate-500">Inactive (Page)</p>
                <p className="mt-1 sm:mt-2 text-xl sm:text-3xl font-semibold text-slate-500">
                  {subscribers.length - activeCount}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 sm:mb-6">
              <div className="relative flex-1 min-w-[200px]">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by email…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white/80 pl-9 pr-4 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-400/40 transition"
                />
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-4 py-2 text-xs sm:text-sm font-semibold text-emerald-700 hover:bg-emerald-500/20 transition"
              >
                <Download size={15} /> Export CSV
              </button>
            </div>

            {filtered.length > 0 ? (
              <div className="glass-card border border-slate-300 rounded-2xl overflow-hidden">
                <div className="max-h-[55vh] sm:max-h-[600px] overflow-y-auto scrollbar-thin">
                  <table className="w-full text-sm text-left">
                    <thead className="sticky top-0 z-10 bg-white/80 backdrop-blur-md">
                      <tr className="text-xs uppercase tracking-wide text-slate-500 border-b border-slate-300">
                        <th className="px-4 py-3">Email</th>
                        <th className="px-4 py-3">Subscribed At</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-center">Toggle</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((item) => (
                        <tr key={item._id} className="border-b border-slate-200 hover:bg-white/[0.03] transition">
                          <td className="px-4 py-3 text-slate-800 font-medium">{item.email}</td>
                          <td className="px-4 py-3 text-slate-500 text-xs">
                            {item.subscribedAt
                              ? new Date(item.subscribedAt).toLocaleDateString("en-IN", { dateStyle: "medium" })
                              : "—"}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                                item.active
                                  ? "bg-emerald-400/15 text-emerald-700 border-emerald-400/30"
                                  : "bg-white/80 text-slate-500 border-slate-300"
                              }`}
                            >
                              {item.active ? "Active" : "Unsubscribed"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleActive(item._id)}
                              title={item.active ? "Deactivate" : "Activate"}
                              className="p-1.5 rounded-lg hover:bg-white/90 transition text-slate-500 hover:text-slate-800"
                            >
                              {item.active ? (
                                <ToggleRight size={22} className="text-emerald-600" />
                              ) : (
                                <ToggleLeft size={22} />
                              )}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="glass-card border border-slate-300 rounded-2xl py-16 flex flex-col items-center gap-3">
                <div className="w-16 h-16 rounded-full bg-white/80 border border-slate-300 flex items-center justify-center">
                  <Inbox size={28} className="text-slate-400" />
                </div>
                <p className="text-slate-500 text-sm">No subscribers found.</p>
              </div>
            )}

            <PaginationControls page={page} limit={limit} total={total} onPageChange={setPage} />
          </>
        )}
      </AdminLayout>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 glass-card border border-emerald-400/30 rounded-xl px-5 py-3 text-sm font-medium text-emerald-700 shadow-lg">
          {toast}
        </div>
      )}
    </>
  );
};

export default AdminSubscribers;
