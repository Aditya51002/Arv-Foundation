// ==========================================================
// ADMIN API ENDPOINTS
// GET    /api/admin/internships        - Fetch all applications
// DELETE /api/admin/internships/:id    - Delete an application
// ==========================================================

import { useNavigate } from "react-router-dom";
import { useState, useEffect, useMemo } from "react";
import { logoutAdmin } from "../../utils/adminAuth.js";
import AdminLayout from "../../components/AdminLayout.jsx";
import PaginationControls from "../../components/PaginationControls.jsx";
import EmailFailedBadge from "../../components/EmailFailedBadge.jsx";
import { api } from "../../utils/apiClient.js";
import { useAdminRole } from "../../utils/useAdminRole.js";
import {
  Trash2,
  Download,
  Search,
  Loader2,
  AlertCircle,
  Inbox,
  X,
} from "lucide-react";

const AdminInternships = () => {
  const navigate = useNavigate();
  const { isOwner } = useAdminRole();
  const [internships, setInternships] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 50;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null); // id to confirm
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const fetchInternships = async () => {
      try {
        setLoading(true);
        const data = await api(`/api/admin/internships?page=${page}&limit=${limit}`, {
          auth: "admin",
        });
        const items = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
        setInternships(items);
        setTotal(data?.total ?? items.length);
      } catch (_err) {
        setError("Failed to load internship applications.");
      } finally {
        setLoading(false);
      }
    };
    fetchInternships();
  }, [page]);

  // Logout
  const handleLogout = () => {
    logoutAdmin();
    navigate("/login", { state: { loginType: "admin" }, replace: true });
  };

  // ---------- Delete ----------
  const confirmDelete = (id) => setDeleteTarget(id);
  const cancelDelete = () => setDeleteTarget(null);

  const handleDeleteInternship = async (id) => {
    try {
      await api(`/api/admin/internships/${id}`, {
        method: "DELETE",
        auth: "admin",
      });

      setInternships((prev) => prev.filter((item) => item._id !== id));
      setDeleteTarget(null);
      showToast("Application deleted successfully.");
    } catch (err) {
      showToast(err.message || "An error occurred while deleting.");
      setDeleteTarget(null);
    }
  };

  // ---------- Toast ----------
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleViewResume = async (id) => {
    try {
      const data = await api(`/api/admin/internships/${id}/resume`, { auth: "admin" });
      if (data?.url) {
        window.open(data.url, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      showToast(err.message || "Failed to generate resume download link.");
    }
  };

  // ---------- Search ----------
  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return internships;
    const q = searchQuery.toLowerCase();
    return internships.filter(
      (i) =>
        i.fullName?.toLowerCase().includes(q) ||
        i.email?.toLowerCase().includes(q) ||
        i.college?.toLowerCase().includes(q) ||
        i.areaOfInterest?.toLowerCase().includes(q)
    );
  }, [internships, searchQuery]);

  // ---------- Render helpers ----------
  const StatCard = ({ label, value, color = "text-amber-600" }) => (
    <div className="glass-card p-3 sm:p-5 border border-slate-300 rounded-2xl">
      <p className="text-[10px] sm:text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1 sm:mt-2 text-xl sm:text-3xl font-semibold ${color}`}>{value}</p>
    </div>
  );

  return (
    <>
      <AdminLayout
        title="Internship Applications"
        subtitle="View and manage incoming internship requests."
        onLogout={handleLogout}
      >
        {/* -------- Loading -------- */}
        {loading && (
          <div className="glass-card border border-slate-300 rounded-2xl p-16 flex flex-col items-center justify-center gap-4">
            <Loader2 size={36} className="animate-spin text-emerald-600" />
            <p className="text-slate-500 text-sm">Loading applications…</p>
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
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 mb-4 sm:mb-6">
              <StatCard label="Total Applications" value={total} />
              <StatCard
                label="Displayed"
                value={filtered.length}
                color="text-emerald-700"
              />
              <StatCard
                label="Search Active"
                value={searchQuery ? "Yes" : "No"}
                color="text-slate-500"
              />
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
                  placeholder="Search by name, email, college, interest…"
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
                        <th className="px-4 py-3">City / State</th>
                        <th className="px-4 py-3">College</th>
                        <th className="px-4 py-3">Field</th>
                        <th className="px-4 py-3">Interest</th>
                        <th className="px-4 py-3">Duration</th>
                        <th className="px-4 py-3">Availability</th>
                        <th className="px-4 py-3">Resume</th>
                        <th className="px-4 py-3">Applied</th>
                        <th className="px-4 py-3 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((item) => (
                        <tr
                          key={item._id}
                          className="border-b border-slate-200 hover:bg-white/[0.03] transition"
                        >
                          <td className="px-4 py-3 text-slate-800 font-medium whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <span>{item.fullName}</span>
                              <EmailFailedBadge emailStatus={item.emailStatus} emailError={item.emailError} />
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                            {item.email}
                          </td>
                          <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                            {item.phone}
                          </td>
                          <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                            {item.city}
                          </td>
                          <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                            {item.college}
                          </td>
                          <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                            {item.fieldOfStudy}
                          </td>
                          <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                            {item.areaOfInterest}
                          </td>
                          <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                            {item.preferredDuration}
                          </td>
                          <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                            {item.availability}
                          </td>
                          <td className="px-4 py-3">
                            {item.hasResume ? (
                              <button
                                type="button"
                                onClick={() => handleViewResume(item._id)}
                                className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-400/30 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/20 transition"
                              >
                                <Download size={12} /> Resume
                              </button>
                            ) : (
                              <span className="text-slate-400 text-xs">N/A</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-500 whitespace-nowrap text-xs">
                            {item.appliedDate
                              ? new Date(item.appliedDate).toLocaleDateString(
                                  "en-IN",
                                  { dateStyle: "medium" }
                                )
                              : "—"}
                          </td>
                          <td className="px-4 py-3 text-center">
                            {isOwner && (
                              <button
                                onClick={() => confirmDelete(item._id)}
                                title="Delete application"
                                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition
                                  bg-gradient-to-r from-red-500/80 to-orange-500/80 text-slate-800 shadow-lg shadow-red-500/20
                                  hover:from-red-500 hover:to-orange-500 hover:shadow-red-500/30"
                              >
                                <Trash2 size={13} /> Delete
                              </button>
                            )}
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
                            <p className="font-semibold text-slate-800 flex items-center gap-2 flex-wrap">
                              <span>{item.fullName}</span>
                              <EmailFailedBadge emailStatus={item.emailStatus} emailError={item.emailError} />
                            </p>
                            <p className="text-xs text-slate-500">{item.email}</p>
                          </div>
                          {isOwner && (
                            <button
                              onClick={() => confirmDelete(item._id)}
                              className="shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition
                                bg-gradient-to-r from-red-500/80 to-orange-500/80 text-slate-800
                                hover:from-red-500 hover:to-orange-500"
                            >
                              <Trash2 size={12} /> Delete
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-500">
                          <span>Phone: {item.phone}</span>
                          <span>City: {item.city}</span>
                          <span>College: {item.college}</span>
                          <span>Field: {item.fieldOfStudy}</span>
                          <span>Interest: {item.areaOfInterest}</span>
                          <span>Duration: {item.preferredDuration}</span>
                          <span>Avail: {item.availability}</span>
                          <span>
                            Applied:{" "}
                            {item.appliedDate
                              ? new Date(item.appliedDate).toLocaleDateString(
                                  "en-IN",
                                  { dateStyle: "medium" }
                                )
                              : "—"}
                          </span>
                        </div>
                        {item.hasResume && (
                          <button
                            type="button"
                            onClick={() => handleViewResume(item._id)}
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-400/30 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/20 transition mt-1"
                          >
                            <Download size={12} /> Download Resume
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* No data */
              <div className="glass-card border border-slate-300 rounded-2xl py-16 flex flex-col items-center gap-3">
                <div className="w-16 h-16 rounded-full bg-white/80 border border-slate-300 flex items-center justify-center">
                  <Inbox size={28} className="text-slate-400" />
                </div>
                <p className="text-slate-500 text-sm">
                  No internship applications found.
                </p>
              </div>
            )}
            <PaginationControls page={page} limit={limit} total={total} onPageChange={setPage} />
          </>
        )}
        </AdminLayout>

        {/* -------- Delete Confirmation Modal -------- */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[100] grid place-items-center bg-black/50 backdrop-blur-sm p-4">
          <div className="glass-card border border-slate-300 rounded-2xl p-5 sm:p-6 w-full max-w-sm space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Confirm Delete</h3>
              <button
                onClick={cancelDelete}
                className="p-1 rounded-lg hover:bg-white/90 transition text-slate-500"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-sm text-slate-600">
              Are you sure you want to delete this internship application? This
              action cannot be undone.
            </p>
            <div className="flex items-center gap-3 justify-end">
              <button
                onClick={cancelDelete}
                className="rounded-full border border-slate-300 bg-white/90 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteInternship(deleteTarget)}
                className="rounded-full px-4 py-2 text-sm font-semibold transition
                  bg-gradient-to-r from-red-500 to-orange-500 text-slate-800 shadow-lg shadow-red-500/25
                  hover:shadow-red-500/40"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* -------- Toast -------- */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-[fadeInUp_0.3s_ease] glass-card border border-emerald-400/30 rounded-xl px-5 py-3 text-sm font-medium text-emerald-700 shadow-lg">
          {toast}
        </div>
      )}
    </>
  );
};

export default AdminInternships;


