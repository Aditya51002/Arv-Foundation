// App.jsx
import { Routes, Route, useLocation, BrowserRouter } from "react-router-dom";
import { useEffect, lazy, Suspense } from "react";

// Components
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AdminProtectedRoute from "./components/AdminProtectedRoute.jsx";
import DriveAnnouncementPopup from "./components/DriveAnnouncementPopup.jsx";

// Public Pages
import Home from "./pages/Home.jsx";
const About = lazy(() => import("./pages/About.jsx"));
const Work = lazy(() => import("./pages/Work.jsx"));
const WorkDetail = lazy(() => import("./pages/WorkDetail.jsx"));
const Initiatives = lazy(() => import("./pages/Initiatives.jsx"));
const InitiativeDetail = lazy(() => import("./pages/InitiativeDetail.jsx"));
const Donate = lazy(() => import("./pages/Donate.jsx"));
const Contact = lazy(() => import("./pages/Contact.jsx"));
const Gallery = lazy(() => import("./pages/Gallery.jsx"));
const Founder = lazy(() => import("./pages/Founder.jsx"));
const Partners = lazy(() => import("./pages/Partners.jsx"));
const PartnerDetail = lazy(() => import("./pages/PartnerDetail.jsx"));
const Services = lazy(() => import("./pages/Services.jsx"));
const Newsletter = lazy(() => import("./pages/Newsletter.jsx"));
const Login = lazy(() => import("./pages/Login.jsx"));
const Signup = lazy(() => import("./pages/Signup.jsx"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword.jsx"));
const ResetPassword = lazy(() => import("./pages/ResetPassword.jsx"));
const VerifyCertificate = lazy(() => import("./pages/VerifyCertificate.jsx"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy.jsx"));
const Terms = lazy(() => import("./pages/Terms.jsx"));

// Lazy-loaded heavy/authenticated pages (code-splitting jsPDF, Recharts, and admin bundle)
const MyCertificates = lazy(() => import("./pages/MyCertificates.jsx"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard.jsx"));
const AdminGallery = lazy(() => import("./pages/admin/AdminGallery.jsx"));
const AdminDrives = lazy(() => import("./pages/admin/AdminDrives.jsx"));
const AdminContent = lazy(() => import("./pages/admin/AdminContent.jsx"));
const AdminInternships = lazy(() => import("./pages/admin/AdminInternships.jsx"));
const AdminPartnerships = lazy(() => import("./pages/admin/AdminPartnerships.jsx"));
const AdminContributions = lazy(() => import("./pages/admin/AdminContributions.jsx"));
const AdminCertificates = lazy(() => import("./pages/admin/AdminCertificates.jsx"));
const AdminContacts = lazy(() => import("./pages/admin/AdminContacts.jsx"));
const AdminVolunteers = lazy(() => import("./pages/admin/AdminVolunteers.jsx"));
const AdminSubscribers = lazy(() => import("./pages/admin/AdminSubscribers.jsx"));
const AdminAuditLog = lazy(() => import("./pages/admin/AdminAuditLog.jsx"));
const AdminAccount = lazy(() => import("./pages/admin/AdminAccount.jsx"));

const PageFallback = () => (
  <div className="min-h-[50vh] flex items-center justify-center text-sm text-slate-500">
    Loading…
  </div>
);

// Scroll to top on route change
const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [pathname]);
  return null;
};

// Main App Layout
const AppShell = () => {
  return (
    <div className="min-h-screen relative">
      {/* Background Blur Blobs */}
      <div className="app-blur-layer" aria-hidden="true">
        <div className="blur-blob -left-24 -top-16 h-72 w-72 bg-emerald-400/20" />
        <div className="blur-blob right-[-6%] top-12 h-80 w-80 bg-amber-300/20" />
        <div className="blur-blob left-[20%] bottom-[-10%] h-96 w-96 bg-emerald-300/15" />
      </div>

      <Navbar />

      <main className="page-wrapper pb-8">
        <Suspense fallback={<PageFallback />}>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/work" element={<Work />} />
            <Route path="/work/:slug" element={<WorkDetail />} />
            <Route path="/initiatives" element={<Initiatives />} />
            <Route path="/initiatives/:slug" element={<InitiativeDetail />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/donate" element={<Donate />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/founder" element={<Founder />} />
            <Route path="/partners" element={<Partners />} />
            <Route path="/partners/:slug" element={<PartnerDetail />} />
            <Route path="/services" element={<Services />} />
            <Route path="/newsletter" element={<Newsletter />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/verify" element={<VerifyCertificate />} />
            <Route path="/verify/:number" element={<VerifyCertificate />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<Terms />} />
            <Route
              path="/my-certificates"
              element={
                <ProtectedRoute>
                  <MyCertificates />
                </ProtectedRoute>
              }
            />

            {/* Admin Routes (protected) */}
            <Route
              path="/admin"
              element={
                <AdminProtectedRoute>
                  <AdminDashboard />
                </AdminProtectedRoute>
              }
            />
            <Route
              path="/admin/gallery"
              element={
                <AdminProtectedRoute>
                  <AdminGallery />
                </AdminProtectedRoute>
              }
            />
            <Route
              path="/admin/drives"
              element={
                <AdminProtectedRoute>
                  <AdminDrives />
                </AdminProtectedRoute>
              }
            />
            <Route
              path="/admin/content"
              element={
                <AdminProtectedRoute>
                  <AdminContent />
                </AdminProtectedRoute>
              }
            />
            <Route
              path="/admin/internships"
              element={
                <AdminProtectedRoute>
                  <AdminInternships />
                </AdminProtectedRoute>
              }
            />
            <Route
              path="/admin/partnerships"
              element={
                <AdminProtectedRoute>
                  <AdminPartnerships />
                </AdminProtectedRoute>
              }
            />
            <Route
              path="/admin/contributions"
              element={
                <AdminProtectedRoute>
                  <AdminContributions />
                </AdminProtectedRoute>
              }
            />
            <Route
              path="/admin/certificates"
              element={
                <AdminProtectedRoute>
                  <AdminCertificates />
                </AdminProtectedRoute>
              }
            />
            <Route
              path="/admin/contacts"
              element={
                <AdminProtectedRoute>
                  <AdminContacts />
                </AdminProtectedRoute>
              }
            />
            <Route
              path="/admin/volunteers"
              element={
                <AdminProtectedRoute>
                  <AdminVolunteers />
                </AdminProtectedRoute>
              }
            />
            <Route
              path="/admin/subscribers"
              element={
                <AdminProtectedRoute>
                  <AdminSubscribers />
                </AdminProtectedRoute>
              }
            />
            <Route
              path="/admin/audit"
              element={
                <AdminProtectedRoute>
                  <AdminAuditLog />
                </AdminProtectedRoute>
              }
            />
            <Route
              path="/admin/account"
              element={
                <AdminProtectedRoute>
                  <AdminAccount />
                </AdminProtectedRoute>
              }
            />
            {/* Fallback route for unknown admin paths */}
            <Route
              path="/admin/*"
              element={
                <AdminProtectedRoute>
                  <AdminDashboard />
                </AdminProtectedRoute>
              }
            />
          </Routes>
        </Suspense>
      </main>

      <Footer />
    </div>
  );
};

// App Wrapper
const App = () => {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AppShell />
      <DriveAnnouncementPopup />
    </BrowserRouter>
  );
};

export default App;
