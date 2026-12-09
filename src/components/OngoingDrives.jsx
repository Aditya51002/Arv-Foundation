import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, Clock, Megaphone, Loader2, X, Share2, HeartHandshake, Eye, Check } from "lucide-react";
import { Link } from "react-router-dom";
import { getDrives } from "../utils/driveApi.js";
import { useLanguage } from "../context/LanguageContext.jsx";
import { cldUrl } from "../utils/cloudinaryUrl.js";

const DriveDetailModal = ({ drive, onClose }) => {
  const { lang } = useLanguage();
  const isHindi = lang === "hi";
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  if (!drive) return null;

  const formattedDate = new Date(drive.dateTime).toLocaleString(isHindi ? "hi-IN" : "en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const handleShare = async () => {
    const text = `${drive.category} - ARV Foundation Drive\nLocation: ${drive.location}\nDate: ${formattedDate}`;
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (err) {
        console.error("Failed to copy:", err);
      }
    }
  };

  return createPortal(
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      >
        {/* Backdrop */}
        <motion.div
          initial={{ backdropFilter: "blur(0px)" }}
          animate={{ backdropFilter: "blur(8px)" }}
          exit={{ backdropFilter: "blur(0px)" }}
          className="fixed inset-0 bg-slate-900/60 transition-opacity"
          onClick={onClose}
        />

        {/* Modal Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 30 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="relative w-full max-w-2xl my-8 overflow-hidden rounded-3xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl z-10 max-h-[90vh] flex flex-col"
        >
          {/* Top accent gradient bar */}
          <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 via-emerald-400 to-amber-500" />

          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-20 p-2 rounded-full bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shadow-md"
            aria-label="Close details"
          >
            <X size={18} />
          </button>

          {/* Scrollable Container */}
          <div className="overflow-y-auto p-6 sm:p-8 space-y-6 scrollbar-thin">
            {/* Banner Image */}
            {drive.image && (
              <div className="relative w-full h-56 sm:h-72 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
                <img
                  src={cldUrl(drive.image, { width: 1200 })}
                  width={1200}
                  height={576}
                  decoding="async"
                  alt={drive.category}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/90 text-white backdrop-blur-md shadow">
                    <Megaphone size={13} />
                    {drive.active ? (isHindi ? "वर्तमान ड्राइव" : "Present Drive") : (isHindi ? "विगत ड्राइव" : "Past Drive")}
                  </span>
                </div>
              </div>
            )}

            {/* Header Info */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="h-7 w-7 rounded-lg bg-amber-500/15 border border-amber-500/30 grid place-items-center">
                  <Megaphone size={14} className="text-amber-500" />
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  {drive.active ? (isHindi ? "सक्रिय सामाजिक पहल" : "Active Social Drive") : (isHindi ? "संपन्न ड्राइव" : "Completed Drive")}
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-white leading-tight">
                {drive.category}
              </h2>
            </div>

            {/* Location & Time details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mt-0.5">
                  <MapPin size={18} />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    {isHindi ? "स्थान" : "Location"}
                  </p>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {drive.location}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 mt-0.5">
                  <Clock size={18} />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    {isHindi ? "दिनांक एवं समय" : "Date & Time"}
                  </p>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {formattedDate}
                  </p>
                </div>
              </div>
            </div>

            {/* Full Unclamped Description */}
            <div className="space-y-2">
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
                {isHindi ? "ड्राइव विवरण एवं उद्देश्य" : "Drive Details & Objective"}
              </h3>
              <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {drive.description}
              </p>
            </div>

            {/* Actions Footer */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center gap-3 justify-between">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={handleShare}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                >
                  {copied ? <Check size={16} className="text-emerald-500" /> : <Share2 size={16} />}
                  <span>{copied ? (isHindi ? "कॉपी किया गया!" : "Copied!") : (isHindi ? "शेयर करें" : "Share")}</span>
                </button>
              </div>

              {drive.active && (
                <Link
                  to="/donate#volunteer"
                  onClick={onClose}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-amber-500 via-amber-400 to-emerald-500 text-slate-950 font-bold text-sm shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  <HeartHandshake size={18} />
                  <span>{isHindi ? "इस ड्राइव में योगदान दें" : "Volunteer for this Drive"}</span>
                </Link>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
};

const OngoingDrives = () => {
  const { lang } = useLanguage();
  const isHindi = lang === "hi";
  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDrive, setSelectedDrive] = useState(null);

  useEffect(() => {
    const fetchDrives = async () => {
      try {
        setLoading(true);
        const data = await getDrives();
        setDrives(data);
      } catch (error) {
        console.error("Failed to load drives:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDrives();
  }, []);

  const ongoingDrives = drives.filter((d) => d.active);
  const pastDrives = drives.filter((d) => !d.active);

  const DriveCard = ({ drive, isOngoing }) => {
    const formattedDate = new Date(drive.dateTime).toLocaleString(isHindi ? "hi-IN" : "en-IN", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        onClick={() => setSelectedDrive(drive)}
        className="glass-card p-5 rounded-2xl border border-slate-300 dark:border-slate-700/80 hover:border-amber-400/60 dark:hover:border-amber-400/60 transition-all cursor-pointer group shadow-sm hover:shadow-xl hover:-translate-y-1 relative flex flex-col justify-between"
      >
        <div>
          {drive.image && (
            <div className="w-full h-44 overflow-hidden rounded-xl mb-4 relative">
              <img
                src={cldUrl(drive.image, { width: 600 })}
                width={600}
                height={352}
                loading="lazy"
                decoding="async"
                alt={drive.category}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <span className="px-3 py-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 text-xs font-bold text-slate-800 dark:text-white shadow-lg flex items-center gap-1.5 transform translate-y-2 group-hover:translate-y-0 transition-transform">
                  <Eye size={14} className="text-amber-500" />
                  {isHindi ? "विस्तार से देखें" : "Read Full Info"}
                </span>
              </div>
            </div>
          )}
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded-lg bg-amber-400/15 border border-amber-400/30 grid place-items-center">
                <Megaphone size={12} className="text-amber-500" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                {isOngoing ? (isHindi ? "वर्तमान ड्राइव" : "Present Drive") : (isHindi ? "विगत ड्राइव" : "Past Drive")}
              </span>
            </div>
          </div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2 group-hover:text-amber-500 transition-colors">
            {drive.category}
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4 line-clamp-3">
            {drive.description}
          </p>
        </div>

        <div>
          <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <MapPin size={14} className="text-emerald-500 flex-shrink-0" />
              <span className="truncate">{drive.location}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Clock size={14} className="text-emerald-500 flex-shrink-0" />
              <span>{formattedDate}</span>
            </div>
          </div>

          <div className="mt-4 pt-2 flex items-center justify-end text-xs font-semibold text-amber-600 dark:text-amber-400 group-hover:translate-x-1 transition-transform">
            <span>{isHindi ? "पूरी जानकारी पढ़ें →" : "Read Full Details →"}</span>
          </div>
        </div>
      </motion.div>
    );
  };

  if (loading) {
    return (
      <div className="py-20 text-center">
        <Loader2 className="animate-spin mx-auto text-amber-400 mb-4" size={32} />
        <p className="text-slate-500 dark:text-slate-400">Loading drives from database...</p>
      </div>
    );
  }

  return (
    <section className="section-shell py-12 relative z-20" aria-label="Ongoing Drives">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold mb-2 text-slate-800 dark:text-white">
            {isHindi ? "वर्तमान एवं प्रमुख पहल" : "Ongoing Initiatives"}
          </h2>
          <div className="h-1 w-20 bg-amber-400 mx-auto rounded-full"></div>
        </div>

        {ongoingDrives.length > 0 && (
          <div className="mb-16">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                {isHindi ? "वर्तमान ड्राइव" : "Present Drives"}
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {isHindi ? "कार्ड पर क्लिक करके पूरी जानकारी देखें" : "Click card to view full details"}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {ongoingDrives.map((drive) => (
                <DriveCard key={drive._id} drive={drive} isOngoing={true} />
              ))}
            </div>
          </div>
        )}

        {pastDrives.length > 0 && (
          <div>
            <h3 className="text-xl font-semibold mb-6 text-slate-500 dark:text-slate-400">
              {isHindi ? "विगत ड्राइव" : "Past Drives"}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pastDrives.map((drive) => (
                <DriveCard key={drive._id} drive={drive} isOngoing={false} />
              ))}
            </div>
          </div>
        )}

        {drives.length === 0 && (
          <div className="glass-card p-10 rounded-3xl border border-slate-200 dark:border-slate-800 text-center mb-16">
            <p className="text-slate-500 dark:text-slate-400 italic">
              {isHindi ? "वर्तमान में कोई भी ड्राइव प्रकाशित नहीं है।" : "No drives are currently published."}
            </p>
          </div>
        )}
      </div>

      {/* Drive detail modal */}
      {selectedDrive && (
        <DriveDetailModal
          drive={selectedDrive}
          onClose={() => setSelectedDrive(null)}
        />
      )}
    </section>
  );
};

export default OngoingDrives;