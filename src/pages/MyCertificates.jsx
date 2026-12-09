import { useEffect, useState } from "react";
import { Award, Download, Clock, CheckCircle, XCircle, RefreshCw, FileX } from "lucide-react";
import { motion } from "framer-motion";
import { api } from "../utils/apiClient.js";
import { getCertificateTitle } from "../data/ngoConfig.js";
import { generateCertificatePDF } from "../components/CertificatePDFGenerator.js";
import ChangePasswordForm from "../components/ChangePasswordForm.jsx";

// ── Helpers ────────────────────────────────────────────────────────────────
const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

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
    approved: {
      icon: CheckCircle,
      label: "Approved",
      className: "bg-emerald-500/15 text-emerald-700 border border-emerald-300/50",
    },
    rejected: {
      icon: XCircle,
      label: "Rejected",
      className: "bg-red-500/15 text-red-600 border border-red-300/50",
    },
    pending: {
      icon: Clock,
      label: "Pending Review",
      className: "bg-amber-400/15 text-amber-700 border border-amber-300/50",
    },
  };
  const cfg = map[status] || map.pending;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${cfg.className}`}>
      <Icon size={12} />
      {cfg.label}
    </span>
  );
};

// ── Certificate card ───────────────────────────────────────────────────────
const CertCard = ({ req }) => {
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await generateCertificatePDF(req);
    } catch (err) {
      console.error("PDF generation error:", err);
      alert("Failed to generate PDF. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="glass-card border border-slate-300 rounded-2xl p-5 space-y-4 hover:border-amber-300/50 transition-colors"
    >
      {/* Card header */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-white/90 border border-slate-200 grid place-items-center text-amber-600 shrink-0">
            <Award size={18} />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 text-sm leading-tight">
              {getCertificateTitle(req.certificateType)}
            </h3>
            {req.certificateNumber && (
              <p className="text-xs text-slate-500 mt-0.5">
                {req.certificateNumber}
              </p>
            )}
          </div>
        </div>
        <StatusBadge status={req.status} />
      </div>

      {/* Card body — details grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 text-xs text-slate-600">
        <div>
          <span className="uppercase tracking-wide text-slate-400 text-[10px] block">Role</span>
          <span className="font-medium text-slate-700">{req.role || "—"}</span>
        </div>
        <div className="col-span-2 sm:col-span-2">
          <span className="uppercase tracking-wide text-slate-400 text-[10px] block">Programme</span>
          <span className="font-medium text-slate-700">{req.programName || "—"}</span>
        </div>
        <div className="col-span-2 sm:col-span-3">
          <span className="uppercase tracking-wide text-slate-400 text-[10px] block">Duration</span>
          <span className="font-medium text-slate-700">
            {formatDuration(req.durationStart, req.durationEnd)}
          </span>
        </div>
        {req.issuedAt && (
          <div className="col-span-2 sm:col-span-3">
            <span className="uppercase tracking-wide text-slate-400 text-[10px] block">Issued On</span>
            <span className="font-medium text-emerald-700">{formatShortDate(req.issuedAt)}</span>
          </div>
        )}
        <div className="col-span-2 sm:col-span-3">
          <span className="uppercase tracking-wide text-slate-400 text-[10px] block">Requested On</span>
          <span className="font-medium text-slate-700">{formatShortDate(req.createdAt)}</span>
        </div>
      </div>

      {/* Download button — only for approved certs */}
      {req.status === "approved" && (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          onClick={handleDownload}
          disabled={downloading}
          id={`download-cert-${req._id}`}
          className="w-full flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-amber-300 px-4 py-2.5 text-sm font-semibold text-white shadow-sm disabled:opacity-60 transition-opacity"
        >
          {downloading ? (
            <>
              <RefreshCw size={14} className="animate-spin" />
              Generating PDF…
            </>
          ) : (
            <>
              <Download size={14} />
              Download Certificate
            </>
          )}
        </motion.button>
      )}

      {req.status === "pending" && (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          Your request is under review. You'll be able to download your certificate once the admin approves it.
        </p>
      )}

      {req.status === "rejected" && (
        <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
          This request was not approved. You may submit a new request if needed.
        </p>
      )}
    </motion.div>
  );
};

// ══════════════════════════════════════════════════════════════════════════════
// Main page
// ══════════════════════════════════════════════════════════════════════════════

const MyCertificates = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchRequests = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api("/api/certificates/my-requests", { auth: "user" });
      setRequests(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  // ── Loading state ────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="section-shell flex items-center justify-center min-h-[40vh]">
        <div className="flex flex-col items-center gap-4 text-slate-500">
          <RefreshCw size={28} className="animate-spin text-emerald-500" />
          <p className="text-sm">Loading your certificates…</p>
        </div>
      </div>
    );
  }

  // ── Error state ──────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="section-shell flex items-center justify-center min-h-[40vh]">
        <div className="glass-card border border-red-200 rounded-2xl p-8 max-w-md w-full text-center space-y-4">
          <XCircle size={36} className="mx-auto text-red-400" />
          <p className="text-sm text-red-600 font-medium">{error}</p>
          <button
            onClick={fetchRequests}
            className="inline-flex items-center gap-2 rounded-full bg-white border border-slate-300 px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <RefreshCw size={14} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="section-shell space-y-8 pb-12">
      <title>My Certificates — ARV Foundation</title>
      <meta name="robots" content="noindex" />
      {/* Page header */}
      <div className="space-y-1">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-emerald-400 to-amber-300 grid place-items-center text-white">
            <Award size={20} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">My Certificates</h1>
            <p className="text-sm text-slate-500">
              Track your certificate requests and download approved certificates.
            </p>
          </div>
        </div>
      </div>

      {/* Empty state */}
      {requests.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center gap-5 py-20 text-center"
        >
          <div className="h-20 w-20 rounded-2xl bg-white/80 border border-slate-200 grid place-items-center text-slate-300 shadow-sm">
            <FileX size={36} />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-slate-700">No certificate requests yet</h2>
            <p className="text-sm text-slate-500 max-w-xs">
              Once you submit a certificate request from the{" "}
              <a href="/services" className="text-amber-600 hover:underline font-medium">
                Services page
              </a>
              , your requests will appear here.
            </p>
          </div>
        </motion.div>
      ) : (
        /* Certificate cards grid */
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {requests.map((req) => (
            <CertCard key={req._id} req={req} />
          ))}
        </div>
      )}

      {/* Summary stats */}
      {requests.length > 0 && (
        <div className="grid grid-cols-3 gap-4 pt-2">
          {[
            { label: "Total", count: requests.length, color: "text-slate-700" },
            { label: "Approved", count: requests.filter((r) => r.status === "approved").length, color: "text-emerald-600" },
            { label: "Pending", count: requests.filter((r) => r.status === "pending").length, color: "text-amber-600" },
          ].map(({ label, count, color }) => (
            <div key={label} className="glass-card border border-slate-200 rounded-2xl p-4 text-center">
              <p className={`text-2xl font-bold ${color}`}>{count}</p>
              <p className="text-xs text-slate-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Account security: Change Password */}
      <ChangePasswordForm mode="user" idPrefix="user-change" />
    </div>
  );
};

export default MyCertificates;
