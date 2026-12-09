// ==========================================================
// ADMIN API ENDPOINTS
// GET   /api/admin/contributions     - Fetch paginated contribution inquiries
// PATCH /api/admin/contributions/:id - Update status (pending / contacted / completed)
// ==========================================================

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
  CheckCircle2,
  Clock,
  PhoneCall,
} from "lucide-react";

const AdminContributions = () => {
  const navigate = useNavigate();
  const [contributions, setContributions] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 50;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const fetchContributions = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("adminToken");
        const res = await fetch(`${API_URL}/api/admin/contributions?page=${page}&limit=${limit}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.message || "Failed to load contributions.");
        }
        const items = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
        setContributions(items);
        setTotal(data?.total ?? items.length);
      } catch (_err) {
        setError("Failed to load contributions.");
      } finally {
        setLoading(false);
      }
    };
    fetchContributions();
  }, [page]);

  // Logout
  const handleLogout = () => {
    logoutAdmin();
    navigate("/admin/login", { replace: true });
  };

  const handleStatusChange = async (id, newStatus) => {
    const existing = contributions.find((c) => c._id === id);
    if (!existing || existing.status === newStatus) return;

    setContributions((prev) =>
      prev.map((c) => (c._id === id ? { ...c, status: newStatus } : c))
    );

    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_URL}/api/admin/contributions/${id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) throw new Error("Failed to update status");
    } catch (err) {
      setContributions((prev) =>
        prev.map((c) => (c._id === id ? { ...c, status: existing.status } : c))
      );
      setError("Failed to update status: " + err.message);
      setTimeout(() => setError(null), 3000);
    }
  };

  // ---------- Search ----------
  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return contributions;
    const q = searchQuery.toLowerCase();
    return contributions.filter(
      (c) =>
        c.fullName?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        (Array.isArray(c.types) && c.types.some((t) => t.toLowerCase().includes(q))) ||
        c.message?.toLowerCase().includes(q)
    );
  }, [contributions, searchQuery]);

  // ---------- Derived stats ----------
  const completedCount = contributions.filter((c) => c.status === "completed").length;
  const contactedCount = contributions.filter((c) => c.status === "contacted").length;
  const pendingCount = contributions.filter((c) => (c.status || "pending") === "pending").length;

  // ---------- Helpers ----------
  const StatCard = ({ label, value, color = "text-amber-600" }) => (
    <div className="glass-card p-3 sm:p-5 border border-slate-300 rounded-2xl">
      <p className="text-[10px] sm:text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1 sm:mt-2 text-xl sm:text-3xl font-semibold ${color}`}>{value}</p>
    </div>
  );

  const StatusBadge = ({ status }) => {
    const map = {
      completed: {
        icon: <CheckCircle2 size={13} />,
        text: "Completed",
        cls: "bg-emerald-400/15 text-emerald-600 border-emerald-400/30",
      },
      contacted: {
        icon: <PhoneCall size={13} />,
        text: "Contacted",
        cls: "bg-sky-400/15 text-sky-700 border-sky-400/30",
      },
      pending: {
        icon: <Clock size={13} />,
        text: "Pending",
        cls: "bg-amber-400/15 text-amber-700 border-amber-400/30",
      },
    };
    const s = map[status] || map.pending;
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${s.cls}`}
      >
        {s.icon} {s.text}
      </span>
    );
  };

  return (
    <AdminLayout
      title="Contributions"
      subtitle="View and manage contribution inquiries."
      onLogout={handleLogout}
    >
      {/* -------- Loading -------- */}
      {loading && (
        <div className="glass-card border border-slate-300 rounded-2xl p-16 flex flex-col items-center justify-center gap-4">
          <Loader2 size={36} className="animate-spin text-emerald-600" />
          <p className="text-slate-500 text-sm">Loading contributions…</p>
        </div>
      )}

      {/* -------- Error -------- */}
      {!loading && error && (
        <div className="glass-card border border-red-400/30 rounded-2xl p-8 flex flex-col items-center gap-3">
          <AlertCircle size={32} className="text-red-500" />
          <p className="text-red-600 text-sm">{error}</p>
        </div>
      )}

      {/* -------- Content -------- */}
      {!loading && !error && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
            <StatCard label="Total" value={total} />
            <StatCard label="Pending" value={pendingCount} color="text-amber-600" />
            <StatCard label="Contacted" value={contactedCount} color="text-sky-700" />
            <StatCard label="Completed" value={completedCount} color="text-emerald-700" />
          </div>

          {/* Search */}
          <div className="flex items-center gap-3 mb-4 sm:mb-6">
            <div className="relative flex-1">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                placeholder="Search by name, email, type, message…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white/80 pl-9 pr-4 py-2.5 sm:py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-400/40 transition"
              />
            </div>
          </div>

          {/* Table / Cards */}
          {filtered.length > 0 ? (
            <div className="glass-card border border-slate-300 rounded-2xl overflow-hidden">
              <div className="max-h-[55vh] sm:max-h-[600px] overflow-y-auto scrollbar-thin">
                {/* Desktop table */}
                <table className="hidden lg:table w-full text-sm text-left">
                  <thead className="sticky top-0 z-10 bg-white/80 backdrop-blur-md">
                    <tr className="text-xs uppercase tracking-wide text-slate-500 border-b border-slate-300">
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Phone</th>
                      <th className="px-4 py-3">Message</th>
                      <th className="px-4 py-3">Types</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((item) => (
                      <tr
                        key={item._id}
                        className="border-b border-slate-200 hover:bg-white/[0.03] transition"
                      >
                        <td className="px-4 py-3 text-slate-800 font-medium whitespace-nowrap">
                          {item.fullName}
                        </td>
                        <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                          {item.email}
                        </td>
                        <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                          {item.phone}
                        </td>
                        <td className="px-4 py-3 text-slate-500 max-w-[200px] truncate">
                          {item.message || "—"}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          <div className="flex flex-wrap gap-1">
                            {Array.isArray(item.types) && item.types.length > 0 ? (
                              item.types.map((t, idx) => (
                                <span
                                  key={idx}
                                  className="rounded-full bg-amber-400/15 border border-amber-400/30 px-2 py-0.5 text-xs text-amber-700"
                                >
                                  {t}
                                </span>
                              ))
                            ) : (
                              "—"
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-slate-500 whitespace-nowrap text-xs">
                          {item.date
                            ? new Date(item.date).toLocaleDateString("en-IN", {
                                dateStyle: "medium",
                              })
                            : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <StatusBadge status={item.status} />
                            <select
                              aria-label={`Update status for ${item.fullName}`}
                              value={item.status || "pending"}
                              onChange={(e) => handleStatusChange(item._id, e.target.value)}
                              className="rounded-lg border border-slate-300 bg-white/90 px-2 py-1 text-xs text-slate-700 focus:outline-none cursor-pointer"
                            >
                              <option value="pending">Pending</option>
                              <option value="contacted">Contacted</option>
                              <option value="completed">Completed</option>
                            </select>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Mobile cards */}
                <div className="lg:hidden space-y-3 p-4">
                  {filtered.map((item) => (
                    <div
                      key={item._id}
                      className="glass-card border border-slate-300 rounded-2xl p-4 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-800">{item.fullName}</p>
                          <p className="text-xs text-slate-500">{item.email}</p>
                        </div>
                        <StatusBadge status={item.status} />
                      </div>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span>Phone: {item.phone}</span>
                        <span>
                          Date:{" "}
                          {item.date
                            ? new Date(item.date).toLocaleDateString("en-IN", {
                                dateStyle: "medium",
                              })
                            : "—"}
                        </span>
                      </div>
                      {Array.isArray(item.types) && item.types.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {item.types.map((t, idx) => (
                            <span
                              key={idx}
                              className="rounded-full bg-amber-400/15 border border-amber-400/30 px-2 py-0.5 text-[11px] text-amber-700"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                      {item.message && (
                        <p className="text-xs text-slate-500 italic">
                          &ldquo;{item.message}&rdquo;
                        </p>
                      )}
                      <div>
                        <select
                          aria-label={`Update status for ${item.fullName}`}
                          value={item.status || "pending"}
                          onChange={(e) => handleStatusChange(item._id, e.target.value)}
                          className="rounded-lg border border-slate-300 bg-white/90 px-2.5 py-1 text-xs text-slate-700 focus:outline-none cursor-pointer"
                        >
                          <option value="pending">Pending</option>
                          <option value="contacted">Contacted</option>
                          <option value="completed">Completed</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-card border border-slate-300 rounded-2xl py-16 flex flex-col items-center gap-3">
              <div className="w-16 h-16 rounded-full bg-white/80 border border-slate-300 flex items-center justify-center">
                <Inbox size={28} className="text-slate-400" />
              </div>
              <p className="text-slate-500 text-sm">No contributions found.</p>
            </div>
          )}

          <PaginationControls page={page} limit={limit} total={total} onPageChange={setPage} />
        </>
      )}
    </AdminLayout>
  );
};

export default AdminContributions;
