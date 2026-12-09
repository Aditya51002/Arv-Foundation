import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext.jsx";
import { ngoConfig } from "../data/ngoConfig.js";
import { Mail, Phone, MapPin, Heart, Facebook, Instagram, Twitter, Youtube } from "lucide-react";

const Footer = () => {
  const { lang, t } = useLanguage();
  const isHindi = lang === "hi";

  const quickLinks = [
    { label: isHindi ? "होम" : "Home", path: "/" },
    { label: isHindi ? "परिचय" : "About", path: "/about" },
    { label: isHindi ? "कार्य" : "Work", path: "/work" },
    { label: isHindi ? "पहल" : "Initiatives", path: "/initiatives" },
    { label: isHindi ? "दान" : "Donate", path: "/donate" },
  ];

  const moreLinks = [
    { label: isHindi ? "संस्थापक" : "Founder", path: "/founder" },
    { label: isHindi ? "साथी" : "Partners", path: "/partners" },
    { label: isHindi ? "समाचार और पत्र" : "News & Letter", path: "/newsletter" },
    { label: isHindi ? "सेवाएँ" : "Services", path: "/services" },
    { label: isHindi ? "संपर्क" : "Contact", path: "/contact" },
  ];

  const socialLinks = [
    { icon: Facebook, href: "https://facebook.com", label: "Facebook" },
    { icon: Instagram, href: "https://instagram.com", label: "Instagram" },
    { icon: Twitter, href: "https://twitter.com", label: "Twitter" },
    { icon: Youtube, href: "https://youtube.com", label: "YouTube" },
  ];

  return (
    <footer className="mt-16 border-t border-slate-300 bg-black/20 backdrop-blur-md">
      {/* Main footer grid */}
      <div className="mx-auto max-w-7xl px-6 py-6">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">

        {/* Brand & About */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-800 tracking-wide">ARV Foundation</h3>
            <p className="text-sm leading-relaxed text-slate-500">
              {isHindi
                ? "शिक्षा, स्वास्थ्य, भोजन, आश्रय और पर्यावरण पहलों के माध्यम से वंचित समुदायों के उत्थान के लिए समर्पित।"
                : "Dedicated to uplifting underprivileged communities through education, healthcare, food, shelter & environmental initiatives."}
            </p>

            <form
                className="mt-4 flex max-w-sm items-center gap-1 overflow-hidden rounded-full border border-slate-300 bg-white/80 p-1 pl-4 drop-shadow-sm focus-within:border-amber-400 focus-within:ring-1 focus-within:ring-amber-400 transition"
                onSubmit={(e) => {
                  e.preventDefault();
                  // Minimal redirect to newsletter page holding email
                  const formData = new FormData(e.currentTarget);
                  window.location.href = `/newsletter?email=${encodeURIComponent(formData.get("email"))}`;
                }}
              >
                <input
                  type="email"
                  name="email"
                  aria-label={isHindi ? "समाचार पत्र के लिए ईमेल" : "Email address for newsletter"}
                  placeholder={isHindi ? "न्यूज़लेटर की सदस्यता लें..." : "Subscribe to newsletter..."}
                  required
                  className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-full bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-600"
                >
                  {isHindi ? "शामिल हों" : "Join"}
                </button>
              </form>

            {/* Social icons */}
            <div className="flex gap-3 pt-2">
              {socialLinks.map(({ icon: Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="rounded-full border border-slate-300 bg-white/80 p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 icon-pop icon-tilt focus-outline"
                >
                  <Icon size={16} />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-700">
              {isHindi ? "त्वरित लिंक" : "Quick Links"}
            </h4>
            <ul className="space-y-2">
              {quickLinks.map(({ label, path }) => (
                <li key={path}>
                  <Link
                    to={path}
                    className="text-sm text-slate-600 transition hover:text-amber-700"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* More Links */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-700">
              {isHindi ? "अधिक" : "Explore"}
            </h4>
            <ul className="space-y-2">
              {moreLinks.map(({ label, path }) => (
                <li key={path}>
                  <Link
                    to={path}
                    className="text-sm text-slate-600 transition hover:text-amber-700"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-700">
              {isHindi ? "संपर्क" : "Contact Us"}
            </h4>
            <ul className="space-y-3 text-sm text-slate-500">
              <li className="flex items-start gap-2">
                <Mail size={16} className="mt-0.5 shrink-0 text-amber-600" />
                <a href={`mailto:${ngoConfig.email}`} className="transition hover:text-slate-800">
                  {ngoConfig.email}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <Phone size={16} className="mt-0.5 shrink-0 text-amber-600" />
                <a href={`tel:${ngoConfig.phone.replace(/\s+/g, "")}`} className="transition hover:text-slate-800">
                  {ngoConfig.phone}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <MapPin size={16} className="mt-0.5 shrink-0 text-amber-600" />
                <span>{isHindi ? ngoConfig.addressHi : ngoConfig.address}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-slate-300 py-4">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-6 sm:flex-row">
          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} ARV Foundation. {isHindi ? "सर्वाधिकार सुरक्षित।" : "All Rights Reserved."}
          </p>
          <div className="flex items-center gap-4 text-xs text-slate-500">
            <Link to="/privacy" className="hover:text-slate-800 underline">
              {isHindi ? "गोपनीयता नीति" : "Privacy Policy"}
            </Link>
            <Link to="/terms" className="hover:text-slate-800 underline">
              {isHindi ? "नियम एवं शर्तें" : "Terms"}
            </Link>
          </div>
          <p className="flex items-center gap-1 text-xs text-slate-500">
            {isHindi ? "से बनाया गया" : "Made with"}
            <Heart size={12} className="text-red-500 icon-pop icon-tilt" fill="currentColor" />
            {isHindi ? "भारत में" : "in India"}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;