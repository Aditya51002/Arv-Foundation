import { useEffect, useState } from "react";
import { CheckCircle, XCircle, Trash2, Clock, Award, X, User, Calendar, FileText } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { API_URL } from "../../config";
import { ngoConfig, getCertificateTitle } from "../../data/ngoConfig.js";
import PaginationControls from "../../components/PaginationControls.jsx";

// ── Helpers ────────────────────────────────────────────────────────────────
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

const formatShortDate = (dateStr) => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

const formatDuration = (start, end) =>
  start && end ? `${formatShortDate(start)} – ${formatShortDate(end)}` : "—";

// ── Status badge ───────────────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const map = {
    approved: "bg-emerald-500/20 text-emerald-700 border border-emerald-300/50",
    rejected: "bg-red-500/20 text-red-600 border border-red-300/50",
    pending:  "bg-amber-400/20 text-amber-700 border border-amber-300/50",
  };
  return (
    <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${map[status] || map.pending}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
};

// ── Approval modal ─────────────────────────────────────────────────────────
const ApprovalModal = ({ req, onClose, onApprove }) => {
  const [form, setForm] = useState({
    placeOfIssue: req.placeOfIssue || ngoConfig.defaultPlaceOfIssue,
    signatoryName: req.signatoryName || ngoConfig.defaultSignatory.name,
    signatoryDesignation: req.signatoryDesignation || ngoConfig.defaultSignatory.designation,
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    await onApprove(req._id, form);
    setSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-slate-900/50 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-5"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Approve Certificate</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Review and confirm the certificate details for{" "}
              <span className="font-semibold text-slate-700">{req.userName}</span>.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 bg-slate-100 text-slate-500 hover:bg-slate-200 transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* Summary of request */}
        <div className="bg-slate-50 rounded-xl border border-slate-100 p-4 space-y-2 text-sm text-slate-600">
          <p><span className="text-slate-400 text-xs uppercase tracking-wide">Type</span><br />
            <strong>{getCertificateTitle(req.certificateType)}</strong></p>
          <p><span className="text-slate-400 text-xs uppercase tracking-wide">Role</span><br />
            {req.role || "—"}</p>
          <p><span className="text-slate-400 text-xs uppercase tracking-wide">Programme</span><br />
            {req.programName || "—"}</p>
          <p><span className="text-slate-400 text-xs uppercase tracking-wide">Duration</span><br />
            {formatDuration(req.durationStart, req.durationEnd)}</p>
        </div>

        {/* Editable approval fields */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs uppercase tracking-wide text-slate-400">Place of Issue</span>
            <input
              type="text"
              value={form.placeOfIssue}
              onChange={(e) => setForm({ ...form, placeOfIssue: e.target.value })}
              className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 bg-white focus:border-emerald-300 focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs uppercase tracking-wide text-slate-400">Signatory Name</span>
              <input
                type="text"
                value={form.signatoryName}
                onChange={(e) => setForm({ ...form, signatoryName: e.target.value })}
                className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 bg-white focus:border-emerald-300 focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs uppercase tracking-wide text-slate-400">Designation</span>
              <input
                type="text"
                value={form.signatoryDesignation}
                onChange={(e) => setForm({ ...form, signatoryDesignation: e.target.value })}
                className="border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 bg-white focus:border-emerald-300 focus:outline-none"
              />
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-full border border-slate-300 text-sm text-slate-600 hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2 rounded-full bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-60 transition"
            >
              {submitting ? "Approving…" : "Confirm Approval"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════════════════
// Main page
// ══════════════════════════════════════════════════════════════════════════════

const AdminCertificates = () => {
  const [requests, setRequests] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 50;
  const [loading, setLoading] = useState(true);
  const [approvalTarget, setApprovalTarget] = useState(null); // req object for modal

  const fetchRequests = async (targetPage = page) => {
    try {
      const adminToken = localStorage.getItem("adminToken");
      const res = await fetch(`${API_URL}/api/admin/certificates?page=${targetPage}&limit=${limit}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to load");
      const items = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
      setRequests(items);
      setTotal(data?.total ?? items.length);
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to load certificate requests");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests(page);
  }, [page]);

  // ── Approve (called from modal) ────────────────────────────────────────
  const handleApprove = async (id, overrides) => {
    try {
      const adminToken = localStorage.getItem("adminToken");
      const res = await fetch(`${API_URL}/api/admin/certificates/${id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status: "approved", ...overrides }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to approve");
      setApprovalTarget(null);
      alert(`Certificate approved! Number: ${data.certificateNumber}`);
      fetchRequests();
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to approve");
    }
  };

  // ── Reject ─────────────────────────────────────────────────────────────
  const handleReject = async (id) => {
    if (!window.confirm("Reject this certificate request?")) return;
    try {
      const adminToken = localStorage.getItem("adminToken");
      const res = await fetch(`${API_URL}/api/admin/certificates/${id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status: "rejected" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to reject");
      fetchRequests();
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to reject");
    }
  };

  // ── Delete ─────────────────────────────────────────────────────────────
  const deleteRequest = async (id) => {
    if (!window.confirm("Permanently delete this request?")) return;
    try {
      const adminToken = localStorage.getItem("adminToken");
      const res = await fetch(`${API_URL}/api/admin/certificates/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to delete");
      fetchRequests();
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to delete");
    }
  };

  if (loading) return <div className="p-8 text-slate-600">Loading…</div>;

  return (
    <div className="space-y-6 pt-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto pb-12">
      <div className="flex items-center gap-3">
        <Award size={22} className="text-amber-500" />
        <h1 className="text-2xl font-bold text-slate-800">Certificate Requests</h1>
        <span className="ml-auto text-sm text-slate-500">{total} total</span>
      </div>

      <div className="grid gap-4">
        {requests.map((req) => (
          <motion.div
            key={req._id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass border border-slate-200 rounded-2xl p-5 space-y-4"
          >
            {/* Top row: name + status */}
            <div className="flex flex-wrap items-start gap-3 justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <User size={15} className="text-slate-400" />
                  <span className="font-semibold text-slate-800">{req.userName}</span>
                  <StatusBadge status={req.status} />
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{req.email}</p>
              </div>
              {req.certificateNumber && (
                <span className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-700 px-2.5 py-1 rounded-full font-mono">
                  {req.certificateNumber}
                </span>
              )}
            </div>

            {/* Details grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-slate-600 bg-slate-50/60 rounded-xl p-3 border border-slate-100">
              <div>
                <span className="text-slate-400 uppercase tracking-wide text-[10px] block">Type</span>
                <span className="font-medium">{getCertificateTitle(req.certificateType)}</span>
              </div>
              <div>
                <span className="text-slate-400 uppercase tracking-wide text-[10px] block">Role</span>
                <span className="font-medium">{req.role || "—"}</span>
              </div>
              <div className="col-span-2">
                <span className="text-slate-400 uppercase tracking-wide text-[10px] block">Programme</span>
                <span className="font-medium">{req.programName || "—"}</span>
              </div>
              <div className="col-span-2">
                <span className="text-slate-400 uppercase tracking-wide text-[10px] block flex items-center gap-1">
                  <Calendar size={9} /> Duration
                </span>
                <span className="font-medium">{formatDuration(req.durationStart, req.durationEnd)}</span>
              </div>
              <div className="col-span-2">
                <span className="text-slate-400 uppercase tracking-wide text-[10px] block">Requested</span>
                <span className="font-medium">{formatShortDate(req.createdAt)}</span>
              </div>
              {req.description && (
                <div className="col-span-2 sm:col-span-4">
                  <span className="text-slate-400 uppercase tracking-wide text-[10px] flex items-center gap-1 block">
                    <FileText size={9} /> Description
                  </span>
                  <p className="font-medium text-slate-700 line-clamp-2">"{req.description}"</p>
                </div>
              )}
              {req.issuedAt && (
                <div className="col-span-2 sm:col-span-4">
                  <span className="text-slate-400 uppercase tracking-wide text-[10px] block">Issued</span>
                  <span className="font-medium text-emerald-700">
                    {formatShortDate(req.issuedAt)}
                    {req.placeOfIssue ? ` — ${req.placeOfIssue}` : ""}
                  </span>
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-2 flex-wrap">
              {req.status === "pending" && (
                <>
                  <button
                    onClick={() => setApprovalTarget(req)}
                    className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-emerald-500/15 text-emerald-700 text-xs font-semibold hover:bg-emerald-500/30 transition"
                  >
                    <CheckCircle size={14} /> Approve
                  </button>
                  <button
                    onClick={() => handleReject(req._id)}
                    className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-red-500/15 text-red-600 text-xs font-semibold hover:bg-red-500/30 transition"
                  >
                    <XCircle size={14} /> Reject
                  </button>
                </>
              )}
              <button
                onClick={() => deleteRequest(req._id)}
                className="ml-auto p-2 rounded-lg bg-white border border-slate-200 text-slate-400 hover:bg-red-50 hover:text-red-500 hover:border-red-200 transition"
                title="Delete"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </motion.div>
        ))}

        {requests.length === 0 && (
          <p className="text-slate-500 text-sm py-8 text-center">No certificate requests found.</p>
        )}
      </div>

      <PaginationControls page={page} limit={limit} total={total} onPageChange={setPage} />

      {/* Approval modal */}
      <AnimatePresence>
        {approvalTarget && (
          <ApprovalModal
            req={approvalTarget}
            onClose={() => setApprovalTarget(null)}
            onApprove={handleApprove}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminCertificates;
