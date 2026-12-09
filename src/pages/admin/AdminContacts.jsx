import { useNavigate } from "react-router-dom";
import { useState, useEffect, useMemo } from "react";
import { logoutAdmin } from "../../utils/adminAuth.js";
import AdminLayout from "../../components/AdminLayout.jsx";
import PaginationControls from "../../components/PaginationControls.jsx";
import { API_URL } from "../../config";
import { Trash2, Search, Loader2, AlertCircle, Inbox, X } from "lucide-react";

const AdminContacts = () => {
  const navigate = useNavigate();
  const [contacts, setContacts] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 50;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const fetchContacts = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("adminToken");
        const res = await fetch(`${API_URL}/api/admin/contacts?page=${page}&limit=${limit}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.message || "Failed to load contacts.");
        }
        const items = Array.isArray(data?.items) ? data.items : [];
        setContacts(items);
        setTotal(data?.total ?? items.length);
      } catch (_err) {
        setError("Failed to load contact messages.");
      } finally {
        setLoading(false);
      }
    };
    fetchContacts();
  }, [page]);

  const handleLogout = () => {
    logoutAdmin();
    navigate("/admin/login", { replace: true });
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleStatusChange = async (id, newStatus) => {
    const existing = contacts.find((c) => c._id === id);
    if (!existing || (existing.status || "new") === newStatus) return;

    setContacts((prev) =>
      prev.map((c) => (c._id === id ? { ...c, status: newStatus } : c))
    );

    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_URL}/api/admin/contacts/${id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      showToast("Contact status updated.");
    } catch (err) {
      setContacts((prev) =>
        prev.map((c) => (c._id === id ? { ...c, status: existing.status } : c))
      );
      showToast(err.message || "Failed to update status.");
    }
  };

  const handleDelete = async (id) => {
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${API_URL}/api/admin/contacts/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to delete contact");
      setContacts((prev) => prev.filter((item) => item._id !== id));
      setTotal((t) => Math.max(0, t - 1));
      setDeleteTarget(null);
      showToast("Contact deleted successfully.");
    } catch (err) {
      showToast(err.message || "An error occurred while deleting.");
      setDeleteTarget(null);
    }
  };

  const filtered = useMemo(() => {
    let result = contacts;
    if (statusFilter !== "all") {
      result = result.filter((c) => (c.status || "new") === statusFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (c) =>
          c.name?.toLowerCase().includes(q) ||
          c.email?.toLowerCase().includes(q) ||
          c.phone?.toLowerCase().includes(q) ||
          c.message?.toLowerCase().includes(q)
      );
    }
    return result;
  }, [contacts, searchQuery, statusFilter]);

  const StatusBadge = ({ status }) => {
    const normalized = status || "new";
    const styles = {
      new: "bg-amber-400/15 text-amber-700 border-amber-400/30",
      contacted: "bg-sky-400/15 text-sky-700 border-sky-400/30",
      closed: "bg-emerald-400/15 text-emerald-700 border-emerald-400/30",
    };
    return (
      <span
        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
          styles[normalized] || styles.new
        }`}
      >
        {normalized}
      </span>
    );
  };

  return (
    <>
      <AdminLayout
        title="Contact Messages"
        subtitle="View and respond to incoming contact inquiries."
        onLogout={handleLogout}
      >
        {loading && (
          <div className="glass-card border border-slate-300 rounded-2xl p-16 flex flex-col items-center justify-center gap-4">
            <Loader2 size={36} className="animate-spin text-emerald-600" />
            <p className="text-slate-500 text-sm">Loading contacts…</p>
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
                <p className="text-[10px] sm:text-xs uppercase tracking-wide text-slate-500">New</p>
                <p className="mt-1 sm:mt-2 text-xl sm:text-3xl font-semibold text-amber-600">
                  {contacts.filter((c) => (c.status || "new") === "new").length}
                </p>
              </div>
              <div className="glass-card p-3 sm:p-5 border border-slate-300 rounded-2xl">
                <p className="text-[10px] sm:text-xs uppercase tracking-wide text-slate-500">Closed</p>
                <p className="mt-1 sm:mt-2 text-xl sm:text-3xl font-semibold text-emerald-700">
                  {contacts.filter((c) => c.status === "closed").length}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 mb-4 sm:mb-6">
              <div className="relative flex-1 min-w-[200px]">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by name, email, phone, message…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white/80 pl-9 pr-4 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-400/40 transition"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white/80 px-3 py-2 text-sm text-slate-800 focus:outline-none cursor-pointer"
              >
                <option value="all">All</option>
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            {filtered.length > 0 ? (
              <div className="glass-card border border-slate-300 rounded-2xl overflow-hidden">
                <div className="max-h-[55vh] sm:max-h-[600px] overflow-y-auto scrollbar-thin">
                  <table className="hidden lg:table w-full text-sm text-left">
                    <thead className="sticky top-0 z-10 bg-white/80 backdrop-blur-md">
                      <tr className="text-xs uppercase tracking-wide text-slate-500 border-b border-slate-300">
                        <th className="px-4 py-3">Name</th>
                        <th className="px-4 py-3">Email</th>
                        <th className="px-4 py-3">Phone</th>
                        <th className="px-4 py-3">Message</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((item) => (
                        <tr key={item._id} className="border-b border-slate-200 hover:bg-white/[0.03] transition">
                          <td className="px-4 py-3 text-slate-800 font-medium whitespace-nowrap">{item.name}</td>
                          <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{item.email}</td>
                          <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{item.phone || "—"}</td>
                          <td className="px-4 py-3 text-slate-500 max-w-[260px] truncate">{item.message}</td>
                          <td className="px-4 py-3 text-slate-500 whitespace-nowrap text-xs">
                            {item.createdAt ? new Date(item.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" }) : "—"}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <StatusBadge status={item.status} />
                              <select
                                aria-label={`Update status for ${item.name}`}
                                value={item.status || "new"}
                                onChange={(e) => handleStatusChange(item._id, e.target.value)}
                                className="rounded-lg border border-slate-300 bg-white/90 px-2 py-1 text-xs text-slate-700 cursor-pointer"
                              >
                                <option value="new">New</option>
                                <option value="contacted">Contacted</option>
                                <option value="closed">Closed</option>
                              </select>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button
                              onClick={() => setDeleteTarget(item._id)}
                              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold bg-red-500/15 text-red-600 hover:bg-red-500/25 transition"
                            >
                              <Trash2 size={13} /> Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="lg:hidden space-y-3 p-4">
                    {filtered.map((item) => (
                      <div key={item._id} className="glass-card border border-slate-300 rounded-2xl p-4 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-slate-800">{item.name}</p>
                            <p className="text-xs text-slate-500">{item.email}</p>
                          </div>
                          <StatusBadge status={item.status} />
                        </div>
                        <p className="text-xs text-slate-500">Phone: {item.phone || "—"}</p>
                        <p className="text-xs text-slate-600">{item.message}</p>
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <select
                            value={item.status || "new"}
                            onChange={(e) => handleStatusChange(item._id, e.target.value)}
                            className="rounded-lg border border-slate-300 bg-white/90 px-2 py-1 text-xs text-slate-700"
                          >
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="closed">Closed</option>
                          </select>
                          <button
                            onClick={() => setDeleteTarget(item._id)}
                            className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold bg-red-500/15 text-red-600"
                          >
                            <Trash2 size={12} /> Delete
                          </button>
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
                <p className="text-slate-500 text-sm">No contact messages found.</p>
              </div>
            )}

            <PaginationControls page={page} limit={limit} total={total} onPageChange={setPage} />
          </>
        )}
      </AdminLayout>

      {deleteTarget && (
        <div className="fixed inset-0 z-[100] grid place-items-center bg-black/50 backdrop-blur-sm p-4">
          <div className="glass-card border border-slate-300 rounded-2xl p-5 sm:p-6 w-full max-w-sm space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Confirm Delete</h3>
              <button onClick={() => setDeleteTarget(null)} className="p-1 rounded-lg hover:bg-white/90 text-slate-500">
                <X size={18} />
              </button>
            </div>
            <p className="text-sm text-slate-600">
              Are you sure you want to delete this contact message? This action cannot be undone.
            </p>
            <div className="flex items-center gap-3 justify-end">
              <button
                onClick={() => setDeleteTarget(null)}
                className="rounded-full border border-slate-300 bg-white/90 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteTarget)}
                className="rounded-full px-4 py-2 text-sm font-semibold bg-red-600 text-white hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 glass-card border border-emerald-400/30 rounded-xl px-5 py-3 text-sm font-medium text-emerald-700 shadow-lg">
          {toast}
        </div>
      )}
    </>
  );
};

export default AdminContacts;
