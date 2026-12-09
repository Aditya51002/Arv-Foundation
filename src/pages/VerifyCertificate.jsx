import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Award, CheckCircle2, Search, XCircle, Loader2 } from "lucide-react";
import SectionHeading from "../components/SectionHeading.jsx";
import { api } from "../utils/apiClient.js";
import { getCertificateTitle } from "../data/ngoConfig.js";

const formatShortDate = (dateStr) => {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-IN", { dateStyle: "medium" });
};

const VerifyCertificate = () => {
  const { number: urlNumber } = useParams();
  const navigate = useNavigate();
  const [inputNumber, setInputNumber] = useState(urlNumber || "");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const runVerify = async (certNumber) => {
    const trimmed = String(certNumber || "").trim();
    if (!trimmed) return;

    setLoading(true);
    setResult(null);
    setErrorMsg("");

    try {
      const data = await api(`/api/certificates/verify/${encodeURIComponent(trimmed)}`);
      if (data && data.valid) {
        setResult(data);
      } else {
        setErrorMsg("Certificate not found or not approved.");
      }
    } catch (err) {
      setErrorMsg(err.message || "Certificate not found or invalid number.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (urlNumber) {
      setInputNumber(urlNumber);
      runVerify(urlNumber);
    }
  }, [urlNumber]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = inputNumber.trim();
    if (!trimmed) return;
    navigate(`/verify/${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className="section-shell space-y-8 pb-16 max-w-2xl mx-auto">
      <title>Verify Certificate — ARV Foundation</title>
      <meta
        name="description"
        content="Verify the authenticity of an official volunteering or internship certificate issued by ARV Foundation."
      />
      <SectionHeading title="Verify Certificate" />

      <form
        onSubmit={handleSubmit}
        className="glass-card border border-slate-300 rounded-2xl p-6 space-y-4"
      >
        <p className="text-sm text-slate-600">
          Enter the certificate number (for example, <span className="font-mono">ARV/2026/0001</span>)
          to verify its authenticity.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={inputNumber}
              onChange={(e) => setInputNumber(e.target.value)}
              placeholder="ARV/2026/0001"
              required
              className="w-full rounded-xl border border-slate-300 bg-white/80 pl-10 pr-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-300/50"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="accent-gradient rounded-xl px-6 py-2.5 text-sm font-semibold text-[#0b1411] disabled:opacity-60 transition"
          >
            {loading ? "Checking…" : "Verify"}
          </button>
        </div>
      </form>

      {loading && (
        <div className="glass-card border border-slate-300 rounded-2xl p-10 flex flex-col items-center gap-3">
          <Loader2 size={28} className="animate-spin text-emerald-600" />
          <p className="text-sm text-slate-500">Checking certificate record…</p>
        </div>
      )}

      {!loading && errorMsg && (
        <div className="glass-card border border-red-300 rounded-2xl p-6 flex items-start gap-3 text-red-700">
          <XCircle size={22} className="shrink-0 mt-0.5 text-red-500" />
          <div>
            <h2 className="font-semibold text-base">Verification Failed</h2>
            <p className="text-sm text-red-600 mt-1">{errorMsg}</p>
          </div>
        </div>
      )}

      {!loading && result && (
        <div className="glass-card border border-emerald-400/40 rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-3 text-emerald-700">
            <CheckCircle2 size={24} className="text-emerald-600 shrink-0" />
            <div>
              <h2 className="font-semibold text-lg">Valid ARV Foundation Certificate</h2>
              <p className="text-xs text-slate-500 font-mono">{inputNumber}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-white/60 rounded-xl p-4 border border-slate-200">
            <div>
              <span className="text-[11px] uppercase tracking-wide text-slate-400 block">Recipient</span>
              <span className="font-semibold text-slate-800">{result.userName}</span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wide text-slate-400 block">Certificate Type</span>
              <span className="font-semibold text-slate-800 inline-flex items-center gap-1.5">
                <Award size={14} className="text-amber-500" />
                {getCertificateTitle(result.certificateType)}
              </span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wide text-slate-400 block">Role</span>
              <span className="font-medium text-slate-700">{result.role}</span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wide text-slate-400 block">Programme</span>
              <span className="font-medium text-slate-700">{result.programName}</span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wide text-slate-400 block">Duration</span>
              <span className="font-medium text-slate-700">
                {formatShortDate(result.durationStart)} – {formatShortDate(result.durationEnd)}
              </span>
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wide text-slate-400 block">Issued On</span>
              <span className="font-medium text-emerald-700">{formatShortDate(result.issuedAt)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VerifyCertificate;
