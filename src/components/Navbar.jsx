import { useState, useRef, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Languages, Menu, X, ChevronDown, LogIn, LogOut, Sun, Moon } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { createPortal } from "react-dom";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { isAdminAuthed, logoutAdmin } from "../utils/adminAuth.js";
import { isUserAuthed, logoutUser } from "../utils/userAuth.js";

const navItemVariants = {
  hidden: { opacity: 0, y: -6 },
  show: { opacity: 1, y: 0 },
};

/* ── top-level links (Contact removed, Partners + Services added) ── */
const getNavLinks = (lang) => [
  { key: "home", path: "/", label: lang === "hi" ? "होम" : "Home" },
  { key: "work", path: "/work", label: lang === "hi" ? "कार्य" : "Work" },
  { key: "initiatives", path: "/initiatives", label: lang === "hi" ? "पहल" : "Initiatives" },
  { key: "gallery", path: "/gallery", label: lang === "hi" ? "गैलरी" : "Gallery" },
  { key: "partners", path: "/partners", label: lang === "hi" ? "साथी" : "Partners" },
  { key: "about", path: "/about", label: lang === "hi" ? "परिचय" : "About" },
  {
    key: "services",
    label: lang === "hi" ? "सेवाएँ" : "Services",
    path: "/services",
  },
];

const Navbar = () => {
  const { t, lang, toggleLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(null);
  const navRef = useRef(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const navLinks = getNavLinks(lang);

  useEffect(() => {
    const checkAuth = () => {
      // TODO: Replace mock auth with JWT API
      const adminAuthed = isAdminAuthed();
      const userAuthed = isUserAuthed();
      setIsAdmin(adminAuthed);
      setIsLoggedIn(adminAuthed || userAuthed);
    };

    checkAuth();
    // Re-check on location change to catch login/logout updates
  }, [location]);

  const handleLogout = () => {
    // TODO: Replace mock auth with JWT API
    logoutAdmin();
    logoutUser();
    setIsLoggedIn(false);
    setIsAdmin(false);
    navigate("/login");
  };

  useEffect(() => {
    const handleDocClick = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setDropdownOpen(null);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setDropdownOpen(null);
    };
    document.addEventListener("click", handleDocClick);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("click", handleDocClick);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  useEffect(() => {
    const updateNavbarHeight = () => {
      if (!navRef.current) return;
      const { height } = navRef.current.getBoundingClientRect();
      document.documentElement.style.setProperty("--navbar-height", `${Math.ceil(height)}px`);
    };
    updateNavbarHeight();
    window.addEventListener("resize", updateNavbarHeight);
    return () => window.removeEventListener("resize", updateNavbarHeight);
  }, []);

  const isActive = (path) => path && location.pathname === path;

  return (
    <motion.header
      ref={navRef}
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="fixed top-0 left-0 right-0 z-50"
    >
      <div className="section-shell pt-3 sm:pt-4">
        <div className="glass rounded-2xl px-3 py-3 sm:px-4 lg:px-6 lg:py-4 border border-slate-300">
          <div className="flex items-center justify-between gap-3">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full overflow-hidden border border-slate-300 bg-transparent flex items-center justify-center p-0 logo-parallax">
                <img
                  src="/ngo-logo.jpeg"
                  alt="ARV Foundation logo"
                  width={48}
                  height={48}
                  className="h-full w-full object-cover object-center transform scale-110"
                />
              </div>
              <div className="leading-tight">
                <p className="text-xs sm:text-sm uppercase tracking-[0.2em] text-slate-600">ARV</p>
                <p className="text-base sm:text-lg font-semibold">Foundation</p>
              </div>
            </Link>

            {/* ── Desktop nav ── */}
            <div className="hidden lg:flex items-center gap-1">
              {navLinks.map((link, idx) => (
                <motion.div
                  key={link.key}
                  variants={navItemVariants}
                  initial="hidden"
                  animate="show"
                  transition={{ delay: idx * 0.04 + 0.1 }}
                  className="relative"
                >
                  {link.dropdown ? (
                    /* Dropdown trigger */
                    <>
                      <button
                        onClick={() =>
                          setDropdownOpen((prev) => (prev === link.key ? null : link.key))
                        }
                        className={`inline-flex items-center gap-1 px-3 py-2 text-sm font-medium rounded-full transition hover:text-slate-800 ${dropdownOpen === link.key || location.pathname.startsWith("/services")
                            ? "text-slate-800 bg-white/90 border border-slate-300"
                            : "text-slate-600 hover:bg-white/80"
                          }`}
                      >
                        {link.label}
                        <ChevronDown
                          size={14}
                          className={`transition-transform ${dropdownOpen === link.key ? "rotate-180" : ""}`}
                        />
                      </button>

                      <AnimatePresence>
                        {dropdownOpen === link.key && (
                          <motion.div
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.2 }}
                            className="absolute top-full left-0 mt-2 w-48 rounded-xl glass border border-slate-300 py-1 shadow-xl z-50"
                          >
                            {link.dropdown.map((sub) => (
                              <Link
                                key={sub.path}
                                to={sub.path}
                                onClick={() => setDropdownOpen(null)}
                                className="block px-4 py-2 text-sm text-slate-700 hover:bg-white/90 hover:text-slate-800 transition"
                              >
                                {sub.label}
                              </Link>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </>
                  ) : (
                    /* Normal link */
                    <Link
                      to={link.path}
                      className={`px-3 py-2 text-sm font-medium rounded-full transition hover:text-slate-800 ${isActive(link.path)
                          ? "text-slate-800 bg-white/90 border border-slate-300"
                          : "text-slate-600 hover:bg-white/80"
                        }`}
                    >
                      {link.label}
                    </Link>
                  )}
                </motion.div>
              ))}
            </div>

            {/* ── Right side: language toggle, login, donate CTA, mobile burger ── */}
            <div className="flex items-center gap-2">
              {/* Language toggle */}
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.98 }}
                onClick={toggleLanguage}
                className="relative inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-emerald-300 px-4 py-2 text-sm font-semibold text-black shadow-lg cta-raise"
              >
                <Languages size={16} className="icon-pop" />
                <span className="ml-2 inline-block">
                  <span className="relative inline-block">
                    <span className="relative inline-flex items-center gap-2 px-2 py-0.5">
                      <span className="hidden sm:inline">{t.navToggleLabel}</span>
                      <span className="font-semibold">{lang === "en" ? "EN" : "HI"}</span>
                    </span>
                  </span>
                </span>
              </motion.button>

              {/* Dark/Light Theme toggle */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={toggleTheme}
                aria-label="Toggle Theme"
                title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
                className="relative inline-flex items-center justify-center p-2 rounded-full border border-slate-300 bg-white/90 text-slate-700 hover:text-slate-900 shadow-md cta-raise transition-colors"
              >
                {theme === "dark" ? (
                  <Sun size={18} className="text-amber-400 icon-pop" />
                ) : (
                  <Moon size={18} className="text-slate-700 icon-pop" />
                )}
              </motion.button>

              {/* Donate CTA removed per request */}

               {/* Admin dashboard shortcut */}
              {isAdmin && (
                <Link
                  to="/admin"
                  className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-emerald-200/40 bg-gradient-to-r from-amber-400 via-amber-300 to-emerald-300 px-3 py-2 text-sm font-semibold text-black shadow-lg hover:bg-emerald-400/30 transition cta-raise"
                >
                  <span>{lang === "hi" ? "à¤à¤¡à¤®à¤¿à¤¨ à¤¡à¥ˆà¤¶à¤¬à¥‹à¤°à¥à¤¡" : "Admin"}</span>
                </Link>
              )}

              {/* Login/Logout */}
              {isLoggedIn ? (
                <button
                  onClick={handleLogout}
                  className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white/90 px-3 py-2 text-sm font-medium text-slate-700 hover:text-slate-800 hover:bg-slate-100 transition cta-raise"
                >
                  <LogOut size={15} className="icon-pop" />
                  <span>{lang === "hi" ? "लॉग आउट" : "Logout"}</span>
                </button>
              ) : (
                <Link
                  to="/login"
                  className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white/90 px-3 py-2 text-sm font-medium text-slate-700 hover:text-slate-800 hover:bg-slate-100 transition cta-raise"
                >
                  <LogIn size={15} className="icon-pop" />
                  <span>{lang === "hi" ? "लॉगिन" : "Login"}</span>
                </Link>
              )}

              {/* Mobile menu toggle */}
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-label={open ? "Close navigation menu" : "Open navigation menu"}
                aria-expanded={open}
                className="md:hidden inline-flex items-center justify-center h-10 w-10 rounded-full bg-white/90 border border-slate-300 cta-raise"
              >
                {open ? <X size={20} className="icon-pop" /> : <Menu size={20} className="icon-pop" />}
              </button>
            </div>
          </div>

          {/* ── Mobile nav ── */}
          <AnimatePresence>
            {open && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="lg:hidden overflow-hidden"
              >
                <div className="mt-3 flex flex-col gap-2 pb-2">
                  {navLinks.map((link) =>
                    link.dropdown ? (
                      <div key={link.key}>
                        <button
                          onClick={() =>
                            setDropdownOpen((prev) => (prev === link.key ? null : link.key))
                          }
                          className="w-full flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-white/80"
                        >
                          {link.label}
                          <ChevronDown
                            size={14}
                            className={`transition-transform ${dropdownOpen === link.key ? "rotate-180" : ""}`}
                          />
                        </button>
                        <AnimatePresence>
                          {dropdownOpen === link.key && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              className="pl-6 space-y-1"
                            >
                              {link.dropdown.map((sub) => (
                                <Link
                                  key={sub.path}
                                  to={sub.path}
                                  onClick={() => {
                                    setOpen(false);
                                    setDropdownOpen(null);
                                  }}
                                  className="block rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-white/80 hover:text-slate-800"
                                >
                                  {sub.label}
                                </Link>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    ) : (
                      <Link
                        key={link.key}
                        to={link.path}
                        onClick={() => setOpen(false)}
                        className={`rounded-lg px-3 py-2 text-sm font-medium ${isActive(link.path) ? "bg-white/90 text-slate-800" : "text-slate-600 hover:bg-white/80"
                          }`}
                      >
                        {link.label}
                      </Link>
                    )
                  )}
                  {/* Mobile admin shortcut */}
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setOpen(false)}
                      className="rounded-lg px-3 py-2 text-sm font-semibold text-emerald-800 bg-emerald-500/15 hover:bg-emerald-500/25 flex items-center gap-2"
                    >
                      {lang === "hi" ? "एडमिन डैशबोर्ड" : "Admin Dashboard"}
                    </Link>
                  )}

                  {/* Mobile Theme Toggle */}
                  <button
                    onClick={toggleTheme}
                    className="w-full text-left rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-white/80 flex items-center gap-2"
                  >
                    {theme === "dark" ? <Sun size={15} className="text-amber-400" /> : <Moon size={15} className="text-slate-600" />}
                    <span>{theme === "dark" ? (lang === "hi" ? "लाइट मोड पर बदलें" : "Light Mode") : (lang === "hi" ? "डार्क मोड पर बदलें" : "Dark Mode")}</span>
                  </button>

                  {/* Mobile login/logout link */}
                  {isLoggedIn ? (
                    <button
                      onClick={() => {
                        setOpen(false);
                        handleLogout();
                      }}
                      className="w-full text-left rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-white/80 flex items-center gap-2"
                    >
                      <LogOut size={15} className="icon-pop" />
                      {lang === "hi" ? "लॉग आउट" : "Logout"}
                    </button>
                  ) : (
                    <Link
                      to="/login"
                      onClick={() => setOpen(false)}
                      className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-white/80 flex items-center gap-2"
                    >
                      <LogIn size={15} className="icon-pop" />
                      {lang === "hi" ? "लॉगिन" : "Login"}
                    </Link>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.header>
  );
};

export default Navbar;

// Helper to build dropdown items for each page
function getDropdownItems(key, t, lang) {
  const slug = (s) =>
    s
      .toString()
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-");

  if (key === "about") {
    return [
      { label: lang === "hi" ? "हम कौन हैं" : "Who We Are", path: "/about#who" },
      { label: lang === "hi" ? "मिशन" : "Mission", path: "/about#mission" },
      { label: lang === "hi" ? "दृष्टि" : "Vision", path: "/about#vision" }
    ];
  }

  if (key === "work") {
    return t.work.map((item) => ({ label: item.title, path: `/work#${slug(item.title)}` }));
  }

  if (key === "initiatives") {
    return t.initiatives.map((item) => ({ label: item.title, path: `/initiatives#${slug(item.title)}` }));
  }

  if (key === "donate") {
    return [
      { label: lang === "hi" ? "दान करें" : "Make a Gift", path: "/donate#make-a-gift" },
      { label: lang === "hi" ? "स्वयंसेवक बनें" : "Volunteer", path: "/donate#volunteer" }
    ];
  }

  return [];
}

// close dropdown when clicking outside or pressing Escape
// (handled in component via useEffect)
