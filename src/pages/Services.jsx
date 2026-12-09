import { useEffect, useState } from "react";
import SectionHeading from "../components/SectionHeading.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { motion } from "framer-motion";
import { GraduationCap, Newspaper, Mail, ArrowRight, X, Award } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../utils/apiClient.js";
import { isUserAuthed } from "../utils/userAuth.js";
import { CERTIFICATE_TYPES, RECIPIENT_ROLES } from "../data/ngoConfig.js";
import ConsentCheckbox from "../components/ConsentCheckbox.jsx";

const servicesContent = {
  en: {
    // eyebrow: "Services",
    title: "What We Offer",
    cards: [
      {
        id: "internship",
        icon: GraduationCap,
        title: "Internship Program",
        text: "Gain hands-on experience working with grassroots communities. Our internship program is open to students and young professionals who want to make a difference through social-sector work. Interns participate in fieldwork, event management, content creation, and community engagement.",
        cta: "Apply Now",
      },
      {
        id: "newsletter",
        icon: Newspaper,
        title: "News & Letter",
        text: "Stay updated with ARV Foundation's latest activities, impact stories, success highlights, and upcoming events. Our monthly newsletter delivers meaningful stories of change directly to your inbox.",
        cta: "Subscribe",
      },
      {
        id: "certificate",
        icon: Award,
        title: "Request Certificate",
        text: "Registered participants can request a completion certificate for their contributions to our drives and internships. Certificates are digitally verified by ARV Foundation.",
        cta: "Request Now",
      },
    ],
    contactHeading: "Contact Us",
    form: {
      title: "Internship Application",
      subtitle: "Share a few details so we can match you with the right internship opportunity.",
      labels: {
        fullName: "Full Name *",
        email: "Email Address *",
        phone: "Phone Number *",
        age: "Age (optional)",
        cityState: "City / State *",
        qualification: "Current Qualification *",
        college: "College / University Name *",
        fieldOfStudy: "Field of Study *",
        interests: "Area of Interest (select one or more)",
        duration: "Preferred Duration *",
        availability: "Availability *",
        motivation: "Why do you want to intern with ARV Foundation? *",
        experience: "Previous experience (optional)",
        resume: "Resume / CV (PDF Only)" // CHANGED: Clarified format
      },
      placeholders: {
        fullName: "Your full name",
        email: "you@example.com",
        phone: "+91 90000 00000",
        cityState: "City, State",
        qualification: "e.g. B.A., B.Com, 12th",
        college: "Name of institution",
        fieldOfStudy: "e.g. Social Work, Commerce, Engineering",
        motivation: "Tell us what excites you about working with ARV, and how you hope to contribute.",
        experience: "Share any relevant internships, volunteering, or project experience."
      },
      options: {
        duration: {
          placeholder: "Select duration",
          oneMonth: "1 Month",
          threeMonths: "3 Months",
          sixMonths: "6 Months"
        },
        availability: {
          placeholder: "Select availability",
          partTime: "Part-time",
          fullTime: "Full-time"
        }
      },
      interestsList: [
        "Field Work",
        "Event Management",
        "Content Creation",
        "Community Engagement",
        "Research & Documentation"
      ],
      error: "Please complete all required fields and select at least one area of interest.",
      cancel: "Cancel",
      submit: "Submit Application"
    }
  },
  hi: {
    title: "हम क्या प्रदान करते हैं",
    cards: [
      {
        id: "internship",
        icon: GraduationCap,
        title: "इंटर्नशिप कार्यक्रम",
        text: "जमीनी स्तर के समुदायों के साथ काम करने का व्यावहारिक अनुभव प्राप्त करें। हमारा इंटर्नशिप कार्यक्रम उन छात्रों और युवा पेशेवरों के लिए खुला है जो सामाजिक क्षेत्र के माध्यम से बदलाव लाना चाहते हैं।",
        cta: "आवेदन करें",
      },
      {
        id: "newsletter",
        icon: Newspaper,
        title: "समाचार और पत्र",
        text: "ARV Foundation की नवीनतम गतिविधियों, प्रभाव कहानियों, सफलता की झलकियों और आगामी कार्यक्रमों से अपडेट रहें। हमारा मासिक समाचार पत्र सीधे आपके इनबॉक्स में बदलाव की सार्थक कहानियाँ पहुँचाता है।",
        cta: "सदस्यता लें",
      },
      {
        id: "certificate",
        icon: Award,
        title: "प्रमाणपत्र अनुरोध",
        text: "पंजीकृत भागीदार हमारे अभियानों और इंटर्नशिप में उनके योगदान के लिए पूर्णता प्रमाणपत्र का अनुरोध कर सकते हैं। प्रमाणपत्र ARV Foundation द्वारा डिजिटल रूप से सत्यापित किए जाते हैं।",
        cta: "प्रमाणपत्र का अनुरोध करें",
      },
    ],
    contactHeading: "हमसे संपर्क करें",
    form: {
      title: "इंटर्नशिप आवेदन",
      subtitle: "कुछ जानकारी साझा करें ताकि हम आपको सही इंटर्नशिप अवसर से जोड़ सकें।",
      labels: {
        fullName: "पूरा नाम *",
        email: "ईमेल पता *",
        phone: "फोन नंबर *",
        age: "उम्र (वैकल्पिक)",
        cityState: "शहर / राज्य *",
        qualification: "वर्तमान योग्यता *",
        college: "कॉलेज / विश्वविद्यालय नाम *",
        fieldOfStudy: "अध्ययन क्षेत्र *",
        interests: "रुचि का क्षेत्र (एक या अधिक चुनें)",
        duration: "पसंदीदा अवधि *",
        availability: "उपलब्धता *",
        motivation: "आप ARV Foundation में इंटर्नशिप क्यों करना चाहते हैं? *",
        experience: "पिछला अनुभव (वैकल्पिक)",
        resume: "रेज़्यूमे / सीवी (PDF Only)" // CHANGED: Clarified format
      },
      placeholders: {
        fullName: "अपना पूरा नाम",
        email: "you@example.com",
        phone: "+91 90000 00000",
        cityState: "शहर, राज्य",
        qualification: "जैसे B.A., B.Com, 12th",
        college: "संस्थान का नाम",
        fieldOfStudy: "जैसे सोशल वर्क, कॉमर्स, इंजीनियरिंग",
        motivation: "ARV के साथ काम करने में आपकी रुचि क्या है और आप कैसे योगदान देना चाहते हैं?",
        experience: "कोई भी संबंधित इंटर्नशिप, स्वयंसेवा या प्रोजेक्ट अनुभव साझा करें।"
      },
      options: {
        duration: {
          placeholder: "अवधि चुनें",
          oneMonth: "1 महीना",
          threeMonths: "3 महीने",
          sixMonths: "6 महीने"
        },
        availability: {
          placeholder: "उपलब्धता चुनें",
          partTime: "आंशिक समय",
          fullTime: "पूर्ण समय"
        }
      },
      interestsList: [
        "फील्ड वर्क",
        "इवेंट प्रबंधन",
        "कंटेंट निर्माण",
        "समुदाय सहभागिता",
        "रिसर्च और डॉक्यूमेंटेशन"
      ],
      error: "कृपया सभी आवश्यक फ़ील्ड भरें और कम से कम एक रुचि क्षेत्र चुनें।",
      cancel: "रद्द करें",
      submit: "आवेदन जमा करें"
    }
  },
};

const Services = () => {
  const { lang } = useLanguage();
  const isHindi = lang === "hi";
  const content = servicesContent[lang];
  const formCopy = content.form;

  const [isInternshipFormOpen, setIsInternshipFormOpen] = useState(false);
  const [internshipFormData, setInternshipFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    age: "",
    cityState: "",
    qualification: "",
    college: "",
    fieldOfStudy: "",
    availability: "",
    duration: "",
    motivation: "",
    experience: "",
    resume: null,
    resumeName: ""
  });
  const [selectedInterests, setSelectedInterests] = useState([]);
  const [internshipConsent, setInternshipConsent] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  // CHANGED: Added isSubmitting to manage the async upload process
  const [isSubmitting, setIsSubmitting] = useState(false); 
  const [isCertificateFormOpen, setIsCertificateFormOpen] = useState(false);
  const [certificateFormData, setCertificateFormData] = useState({
    userName: "",
    email: "",
    certificateType: CERTIFICATE_TYPES[0].key,
    role: "",
    programName: "",
    durationStart: "",
    durationEnd: "",
    description: "",
  });
  const [certConsent, setCertConsent] = useState(false);
  const [certSubmitAttempted, setCertSubmitAttempted] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isInternshipFormOpen && !isCertificateFormOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isInternshipFormOpen, isCertificateFormOpen]);

  const internshipInterests = formCopy.interestsList;

  const handleInternshipInputChange = (event) => {
    const { name, value } = event.target;
    setInternshipFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleInterestToggle = (interest) => {
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((item) => item !== interest) : [...prev, interest]
    );
  };

  const isFormValid = () => {
    const requiredFields = [
      "fullName",
      "email",
      "phone",
      "cityState",
      "qualification",
      "college",
      "fieldOfStudy",
      "availability",
      "duration",
      "motivation"
    ];

    const missingField = requiredFields.some(
      (field) => !internshipFormData[field]?.trim()
    );

    const noInterest = selectedInterests.length === 0;

    return !missingField && !noInterest && internshipConsent;
  };

  const handleResumeChange = (event) => {
    const file = event.target.files?.[0];
    
    // Add 1MB limit check
    if (file && file.size > 1 * 1024 * 1024) {
      alert("Resume file must be under 1MB.");
      event.target.value = ""; // Clear the input
      return;
    }

    setInternshipFormData((prev) => ({
      ...prev,
      resume: file || null,
      resumeName: file ? file.name : ""
    }));
  };

  // CHANGED: Rewrote handler to support Cloudinary workflow and loading UI
  const handleInternshipSubmit = async (event) => {
    event.preventDefault();
    
    // 1. Validate before starting submission
    if (!isFormValid()) {
      setSubmitAttempted(true);
      return;
    }

    setSubmitAttempted(false); // CHANGED: Clear error state to avoid red flashing during valid upload
    setIsSubmitting(true);     // CHANGED: Enter loading state

    try {
      const formData = new FormData();
      Object.keys(internshipFormData).forEach((key) => {
        // CHANGED: Only append data to FormData, excluding internal helper resumeName
        if (key !== "resumeName" && internshipFormData[key]) {
          formData.append(key, internshipFormData[key]);
        }
      });
      
      // CHANGED: Convert interests array to string for Multi-part form data
      formData.append("areasOfInterest", JSON.stringify(selectedInterests));
      formData.append("consent", "true");

      const data = await api("/api/internship/apply", {
        method: "POST",
        body: formData,
      });

      alert(data.message || "Application submitted successfully!");
      
      // CHANGED: Reset form fully after success
      setIsInternshipFormOpen(false);
      setInternshipFormData({
        fullName: "", email: "", phone: "", age: "",
        cityState: "", qualification: "", college: "",
        fieldOfStudy: "", availability: "", duration: "",
        motivation: "", experience: "", resume: null, resumeName: ""
      });
      setSelectedInterests([]);
      setInternshipConsent(false);
      setSubmitAttempted(false);

    } catch (error) {
      console.error(error);
      alert("Something went wrong");
    } finally {
      setIsSubmitting(false); // CHANGED: Release loading state
    }
  };

  const isCertificateFormValid = () => {
    const { userName, email, certificateType, role, programName, durationStart, durationEnd, description } = certificateFormData;
    if (!userName.trim() || !email.trim() || !certificateType || !role || !programName.trim() || !durationStart || !durationEnd || !description.trim()) return false;
    if (new Date(durationEnd) < new Date(durationStart)) return false;
    if (!certConsent) return false;
    return true;
  };

  const handleCertificateSubmit = async (event) => {
    event.preventDefault();
    setCertSubmitAttempted(true);
    if (!isCertificateFormValid()) {
      if (certificateFormData.durationStart && certificateFormData.durationEnd && new Date(certificateFormData.durationEnd) < new Date(certificateFormData.durationStart)) {
        alert(isHindi ? "समाप्ति तिथि प्रारंभ तिथि से पहले नहीं हो सकती" : "End date cannot be before start date");
      } else if (!certConsent) {
        alert("Please agree to the Privacy Policy before submitting.");
      } else {
        alert(isHindi ? "कृपया सभी आवश्यक फ़ील्ड भरें" : "Please fill in all required fields");
      }
      return;
    }
    setIsSubmitting(true);
    try {
      await api("/api/certificates/request", {
        method: "POST",
        auth: "user",
        body: { ...certificateFormData, consent: true },
      });
      alert(isHindi ? "प्रमाणपत्र अनुरोध सफलतापूर्वक जमा हुआ! अनुमोदन के बाद आप इसे डाउनलोड कर सकेंगे।" : "Certificate requested successfully! You can download it from 'My Certificates' once approved.");
      setIsCertificateFormOpen(false);
      setCertificateFormData({ userName: "", email: "", certificateType: CERTIFICATE_TYPES[0].key, role: "", programName: "", durationStart: "", durationEnd: "", description: "" });
      setCertConsent(false);
      setCertSubmitAttempted(false);
      navigate("/my-certificates");
    } catch (error) {
      console.error(error);
      alert(error.message || "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="section-shell space-y-10 pb-12">
      <title>Services &amp; Opportunities — ARV Foundation</title>
      <meta
        name="description"
        content="Apply for an internship, request a volunteer or internship certificate, or subscribe to ARV Foundation's newsletter."
      />
      <SectionHeading eyebrow={content.eyebrow} title={content.title} />

      <div className="grid gap-5 md:grid-cols-2">
        {content.cards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              id={card.id}
              key={card.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              whileHover={{ y: -4, scale: 1.01 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: idx * 0.08 }}
              className="glass-card p-6 border border-slate-300 rounded-2xl space-y-4 hover:border-amber-300/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-xl bg-white/90 border border-slate-300 grid place-items-center text-amber-600">
                  <Icon size={20} />
                </div>
                <h3 className={`text-xl font-semibold ${isHindi ? "font-devanagari" : ""}`}>
                  {card.title}
                </h3>
              </div>
              <p className={`text-sm text-slate-700 leading-relaxed ${isHindi ? "font-devanagari" : ""}`}>
                {card.text}
              </p>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  if (card.id === "internship") {
                    setIsInternshipFormOpen(true);
                  } else if (card.id === "newsletter") {
                    navigate("/newsletter");
                  } else if (card.id === "certificate") {
                    if (!isUserAuthed()) {
                      alert(isHindi ? "प्रमाणपत्र अनुरोध करने के लिए लॉग इन करें" : "Please log in to request a certificate.");
                      navigate("/login");
                    } else {
                      setIsCertificateFormOpen(true);
                    }
                  }
                }}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-emerald-300 px-4 py-2 text-sm font-semibold text-black"
              >
                {card.cta} <ArrowRight size={14} />
              </motion.button>
            </motion.div>
          );
        })}
      </div>

      {isInternshipFormOpen && (
        <div className="fixed inset-0 z-40 flex items-start justify-center px-4 pb-8 pt-[calc(var(--navbar-height)+1rem)] bg-slate-900/40 backdrop-blur-md">
          <div className="relative flex w-full max-w-2xl max-h-[calc(100vh-var(--navbar-height)-2rem)] flex-col overflow-hidden rounded-2xl border border-slate-300 bg-white/90 backdrop-blur-2xl p-6 space-y-6 shadow-[0_24px_80px_rgba(0,0,0,0.55)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className={`text-lg font-semibold ${isHindi ? "font-devanagari" : ""}`}>{formCopy.title}</h2>
                <p className={`mt-1 text-sm text-slate-600 ${isHindi ? "font-devanagari" : ""}`}>
                  {formCopy.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsInternshipFormOpen(false)}
                className="rounded-full p-1.5 bg-white/80 border border-slate-300 text-slate-600 hover:text-slate-800"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleInternshipSubmit} className="flex-1 min-h-0 space-y-5 overflow-y-auto pr-1 overscroll-contain">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-2">
                  <span className={`text-xs uppercase tracking-wide text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                    {formCopy.labels.fullName}
                  </span>
                  <input
                    type="text"
                    name="fullName"
                    value={internshipFormData.fullName}
                    onChange={handleInternshipInputChange}
                    className={`glass border rounded-xl px-4 py-3 bg-white/80 text-slate-800 placeholder:text-slate-400 focus:border-amber-200 focus:outline-none ${
                      submitAttempted && !internshipFormData.fullName.trim()
                        ? "border-red-500/70"
                        : "border-slate-300"
                    }`}
                    placeholder={formCopy.placeholders.fullName}
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className={`text-xs uppercase tracking-wide text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                    {formCopy.labels.email}
                  </span>
                  <input
                    type="email"
                    name="email"
                    value={internshipFormData.email}
                    onChange={handleInternshipInputChange}
                    className={`glass border rounded-xl px-4 py-3 bg-white/80 text-slate-800 placeholder:text-slate-400 focus:border-amber-200 focus:outline-none ${
                      submitAttempted && !internshipFormData.email.trim()
                        ? "border-red-500/70"
                        : "border-slate-300"
                    }`}
                    placeholder={formCopy.placeholders.email}
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className={`text-xs uppercase tracking-wide text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                    {formCopy.labels.phone}
                  </span>
                  <input
                    type="tel"
                    name="phone"
                    value={internshipFormData.phone}
                    onChange={handleInternshipInputChange}
                    className={`glass border rounded-xl px-4 py-3 bg-white/80 text-slate-800 placeholder:text-slate-400 focus:border-amber-200 focus:outline-none ${
                      submitAttempted && !internshipFormData.phone.trim()
                        ? "border-red-500/70"
                        : "border-slate-300"
                    }`}
                    placeholder={formCopy.placeholders.phone}
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className={`text-xs uppercase tracking-wide text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                    {formCopy.labels.age}
                  </span>
                  <input
                    type="number"
                    name="age"
                    value={internshipFormData.age}
                    onChange={handleInternshipInputChange}
                    className="glass border border-slate-300 rounded-xl px-4 py-3 bg-white/80 text-slate-800 placeholder:text-slate-400 focus:border-amber-200 focus:outline-none"
                    min="14"
                  />
                </label>
                <label className="md:col-span-2 flex flex-col gap-2">
                  <span className={`text-xs uppercase tracking-wide text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                    {formCopy.labels.cityState}
                  </span>
                  <input
                    type="text"
                    name="cityState"
                    value={internshipFormData.cityState}
                    onChange={handleInternshipInputChange}
                    className={`glass border rounded-xl px-4 py-3 bg-white/80 text-slate-800 placeholder:text-slate-400 focus:border-amber-200 focus:outline-none ${
                      submitAttempted && !internshipFormData.cityState.trim()
                        ? "border-red-500/70"
                        : "border-slate-300"
                    }`}
                    placeholder={formCopy.placeholders.cityState}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-2">
                  <span className={`text-xs uppercase tracking-wide text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                    {formCopy.labels.qualification}
                  </span>
                  <input
                    type="text"
                    name="qualification"
                    value={internshipFormData.qualification}
                    onChange={handleInternshipInputChange}
                    className={`glass border rounded-xl px-4 py-3 bg-white/80 text-slate-800 placeholder:text-slate-400 focus:border-amber-200 focus:outline-none ${
                      submitAttempted && !internshipFormData.qualification.trim()
                        ? "border-red-500/70"
                        : "border-slate-300"
                    }`}
                    placeholder={formCopy.placeholders.qualification}
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className={`text-xs uppercase tracking-wide text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                    {formCopy.labels.college}
                  </span>
                  <input
                    type="text"
                    name="college"
                    value={internshipFormData.college}
                    onChange={handleInternshipInputChange}
                    className={`glass border rounded-xl px-4 py-3 bg-white/80 text-slate-800 placeholder:text-slate-400 focus:border-amber-200 focus:outline-none ${
                      submitAttempted && !internshipFormData.college.trim()
                        ? "border-red-500/70"
                        : "border-slate-300"
                    }`}
                    placeholder={formCopy.placeholders.college}
                  />
                </label>
                <label className="md:col-span-2 flex flex-col gap-2">
                  <span className={`text-xs uppercase tracking-wide text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                    {formCopy.labels.fieldOfStudy}
                  </span>
                  <input
                    type="text"
                    name="fieldOfStudy"
                    value={internshipFormData.fieldOfStudy}
                    onChange={handleInternshipInputChange}
                    className={`glass border rounded-xl px-4 py-3 bg-white/80 text-slate-800 placeholder:text-slate-400 focus:border-amber-200 focus:outline-none ${
                      submitAttempted && !internshipFormData.fieldOfStudy.trim()
                        ? "border-red-500/70"
                        : "border-slate-300"
                    }`}
                    placeholder={formCopy.placeholders.fieldOfStudy}
                  />
                </label>
              </div>

              <div className="space-y-3">
                <p
                  className={`text-xs uppercase tracking-wide ${
                    submitAttempted && selectedInterests.length === 0
                      ? "text-red-500"
                      : "text-slate-500"
                  }`}
                >
                  {formCopy.labels.interests}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {internshipInterests.map((interest) => {
                    const isSelected = selectedInterests.includes(interest);
                    return (
                      <button
                        key={interest}
                        type="button"
                        onClick={() => handleInterestToggle(interest)}
                        className={`glass-card border text-left transition-all duration-200 rounded-2xl px-4 py-3 ${
                          isSelected
                            ? "border-amber-300/70 shadow-[0_0_20px_rgba(245,165,36,0.32)]"
                            : "border-slate-300"
                        }`}
                      >
                        <span className={`text-sm font-semibold text-slate-800 ${isHindi ? "font-devanagari" : ""}`}>
                          {interest}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-2">
                  <span className={`text-xs uppercase tracking-wide text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                    {formCopy.labels.duration}
                  </span>
                  <select
                    name="duration"
                    value={internshipFormData.duration}
                    onChange={handleInternshipInputChange}
                    className={`glass border rounded-xl px-4 py-3 bg-white/90 text-slate-800 focus:border-amber-200 focus:outline-none ${
                      submitAttempted && !internshipFormData.duration
                        ? "border-red-500/70"
                        : "border-slate-300"
                    }`}
                  >
                    <option value="" className="bg-white text-slate-800">{formCopy.options.duration.placeholder}</option>
                    <option value="1-month" className="bg-white text-slate-800">{formCopy.options.duration.oneMonth}</option>
                    <option value="3-months" className="bg-white text-slate-800">{formCopy.options.duration.threeMonths}</option>
                    <option value="6-months" className="bg-white text-slate-800">{formCopy.options.duration.sixMonths}</option>
                  </select>
                </label>
                <label className="flex flex-col gap-2">
                  <span className={`text-xs uppercase tracking-wide text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                    {formCopy.labels.availability}
                  </span>
                  <select
                    name="availability"
                    value={internshipFormData.availability}
                    onChange={handleInternshipInputChange}
                    className={`glass border rounded-xl px-4 py-3 bg-white/90 text-slate-800 focus:border-amber-200 focus:outline-none ${
                      submitAttempted && !internshipFormData.availability
                        ? "border-red-500/70"
                        : "border-slate-300"
                    }`}
                  >
                    <option value="" className="bg-white text-slate-800">{formCopy.options.availability.placeholder}</option>
                    <option value="part-time" className="bg-white text-slate-800">{formCopy.options.availability.partTime}</option>
                    <option value="full-time" className="bg-white text-slate-800">{formCopy.options.availability.fullTime}</option>
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-2">
                <span className={`text-xs uppercase tracking-wide text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                  {formCopy.labels.motivation}
                </span>
                <textarea
                  name="motivation"
                  value={internshipFormData.motivation}
                  onChange={handleInternshipInputChange}
                  className={`glass border rounded-2xl px-4 py-3 min-h-[120px] bg-white/80 text-slate-800 placeholder:text-slate-400 focus:border-amber-200 focus:outline-none ${
                    submitAttempted && !internshipFormData.motivation.trim()
                      ? "border-red-500/70"
                      : "border-slate-300"
                  }`}
                  placeholder={formCopy.placeholders.motivation}
                />
              </label>

              <label className="flex flex-col gap-2">
                <span className={`text-xs uppercase tracking-wide text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                  {formCopy.labels.experience}
                </span>
                <textarea
                  name="experience"
                  value={internshipFormData.experience}
                  onChange={handleInternshipInputChange}
                  className="glass border border-slate-300 rounded-2xl px-4 py-3 min-h-[100px] bg-white/80 text-slate-800 placeholder:text-slate-400 focus:border-amber-200 focus:outline-none"
                  placeholder={formCopy.placeholders.experience}
                />
              </label>

              <label className="flex flex-col gap-2">
                <span className={`text-xs uppercase tracking-wide text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                  {formCopy.labels.resume}
                </span>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <input
                    type="file"
                    name="resume" // CHANGED: Linked correctly to multer backend field
                    accept=".pdf,.doc,.docx"
                    onChange={handleResumeChange}
                    className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-full file:border-none file:bg-white/90 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-black file:cursor-pointer cursor-pointer"
                  />
                  {internshipFormData.resumeName && (
                    <span className="text-xs text-slate-600 truncate">
                      {internshipFormData.resumeName}
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-slate-400 mx-1 mt-1 transition">Max file size: 1MB</p>
              </label>

              <ConsentCheckbox
                id="internship-privacy-consent"
                checked={internshipConsent}
                onChange={setInternshipConsent}
                disabled={isSubmitting}
              />

              {submitAttempted && (
                <p className={`text-xs text-red-500 ${isHindi ? "font-devanagari" : ""}`}>
                  {formCopy.error}
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-3 sm:justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setIsInternshipFormOpen(false)}
                  className={`px-5 py-2 rounded-full border border-slate-400 text-sm text-slate-700 hover:bg-white/80 ${isHindi ? "font-devanagari" : ""}`}
                >
                  {formCopy.cancel}
                </button>
                {/* CHANGED: Submit button updated with disabled state and loading text */}
                <button
                  type="submit"
                  disabled={!isFormValid() || isSubmitting}
                  className="accent-gradient rounded-full px-6 py-2 text-sm font-semibold text-[#0b1411] disabled:opacity-50"
                >
                  {isSubmitting ? (isHindi ? "जमा हो रहा है..." : "Submitting...") : formCopy.submit}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isCertificateFormOpen && (
        <div className="fixed inset-0 z-40 flex items-start justify-center px-4 pb-8 pt-[calc(var(--navbar-height)+1rem)] bg-slate-900/40 backdrop-blur-md">
          <div className="relative flex w-full max-w-2xl max-h-[calc(100vh-var(--navbar-height)-2rem)] flex-col overflow-hidden rounded-2xl border border-slate-300 bg-white/90 backdrop-blur-2xl p-6 space-y-5 shadow-[0_24px_80px_rgba(0,0,0,0.55)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className={`text-lg font-semibold ${isHindi ? "font-devanagari" : ""}`}>
                  {isHindi ? "प्रमाणपत्र का अनुरोध करें" : "Request a Certificate"}
                </h2>
                <p className={`mt-1 text-sm text-slate-600 ${isHindi ? "font-devanagari" : ""}`}>
                  {isHindi ? "सभी विवरण भरें — अनुमोदन के बाद आप PDF डाउनलोड कर सकेंगे।" : "Fill in all details — you can download the PDF once approved."}
                </p>
              </div>
              <button onClick={() => { setIsCertificateFormOpen(false); setCertSubmitAttempted(false); }} className="rounded-full p-1.5 bg-white/80 border border-slate-300 text-slate-600 hover:text-slate-800">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCertificateSubmit} className="flex-1 min-h-0 space-y-4 overflow-y-auto pr-1 overscroll-contain">
              {/* Row 1: Full Name + Email */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-2">
                  <span className={`text-xs uppercase tracking-wide text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                    {isHindi ? "पूरा नाम *" : "Full Name *"}
                  </span>
                  <input
                    type="text"
                    value={certificateFormData.userName}
                    onChange={(e) => setCertificateFormData({ ...certificateFormData, userName: e.target.value })}
                    className={`glass border rounded-xl px-4 py-3 bg-white/80 text-slate-800 placeholder:text-slate-400 focus:border-amber-200 focus:outline-none ${
                      certSubmitAttempted && !certificateFormData.userName.trim() ? "border-red-500/70" : "border-slate-300"
                    }`}
                    placeholder={isHindi ? "अपना पूरा नाम" : "Your full name"}
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className={`text-xs uppercase tracking-wide text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                    {isHindi ? "ईमेल पता *" : "Email Address *"}
                  </span>
                  <input
                    type="email"
                    value={certificateFormData.email}
                    onChange={(e) => setCertificateFormData({ ...certificateFormData, email: e.target.value })}
                    className={`glass border rounded-xl px-4 py-3 bg-white/80 text-slate-800 placeholder:text-slate-400 focus:border-amber-200 focus:outline-none ${
                      certSubmitAttempted && !certificateFormData.email.trim() ? "border-red-500/70" : "border-slate-300"
                    }`}
                    placeholder="you@example.com"
                  />
                </label>
              </div>

              {/* Row 2: Certificate Type + Role */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-2">
                  <span className={`text-xs uppercase tracking-wide text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                    {isHindi ? "प्रमाणपत्र का प्रकार *" : "Certificate Type *"}
                  </span>
                  <select
                    value={certificateFormData.certificateType}
                    onChange={(e) => setCertificateFormData({ ...certificateFormData, certificateType: e.target.value })}
                    className="glass border border-slate-300 rounded-xl px-4 py-3 bg-white/90 text-slate-800 focus:border-amber-200 focus:outline-none"
                  >
                    {CERTIFICATE_TYPES.map((ct) => (
                      <option key={ct.key} value={ct.key} className="bg-white text-slate-800">{ct.label}</option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-2">
                  <span className={`text-xs uppercase tracking-wide text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                    {isHindi ? "भूमिका / पद *" : "Role / Designation *"}
                  </span>
                  <select
                    value={certificateFormData.role}
                    onChange={(e) => setCertificateFormData({ ...certificateFormData, role: e.target.value })}
                    className={`glass border rounded-xl px-4 py-3 bg-white/90 text-slate-800 focus:border-amber-200 focus:outline-none ${
                      certSubmitAttempted && !certificateFormData.role ? "border-red-500/70" : "border-slate-300"
                    }`}
                  >
                    <option value="" className="bg-white text-slate-400">{isHindi ? "भूमिका चुनें" : "Select role"}</option>
                    {RECIPIENT_ROLES.map((r) => (
                      <option key={r} value={r} className="bg-white text-slate-800">{r}</option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Row 3: Programme Name */}
              <label className="flex flex-col gap-2">
                <span className={`text-xs uppercase tracking-wide text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                  {isHindi ? "कार्यक्रम / परियोजना का नाम *" : "Program / Project Name *"}
                </span>
                <input
                  type="text"
                  value={certificateFormData.programName}
                  onChange={(e) => setCertificateFormData({ ...certificateFormData, programName: e.target.value })}
                  className={`glass border rounded-xl px-4 py-3 bg-white/80 text-slate-800 placeholder:text-slate-400 focus:border-amber-200 focus:outline-none ${
                    certSubmitAttempted && !certificateFormData.programName.trim() ? "border-red-500/70" : "border-slate-300"
                  }`}
                  placeholder={isHindi ? "जैसे: खाद्य और वस्त्र अभियान 2025" : "e.g. Food & Clothes Drive 2025"}
                />
              </label>

              {/* Row 4: Duration Start + End */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-2">
                  <span className={`text-xs uppercase tracking-wide text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                    {isHindi ? "प्रारंभ तिथि *" : "Start Date *"}
                  </span>
                  <input
                    type="date"
                    value={certificateFormData.durationStart}
                    onChange={(e) => setCertificateFormData({ ...certificateFormData, durationStart: e.target.value })}
                    className={`glass border rounded-xl px-4 py-3 bg-white/80 text-slate-800 focus:border-amber-200 focus:outline-none ${
                      certSubmitAttempted && !certificateFormData.durationStart ? "border-red-500/70" : "border-slate-300"
                    }`}
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className={`text-xs uppercase tracking-wide text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                    {isHindi ? "समाप्ति तिथि *" : "End Date *"}
                  </span>
                  <input
                    type="date"
                    value={certificateFormData.durationEnd}
                    onChange={(e) => setCertificateFormData({ ...certificateFormData, durationEnd: e.target.value })}
                    min={certificateFormData.durationStart || undefined}
                    className={`glass border rounded-xl px-4 py-3 bg-white/80 text-slate-800 focus:border-amber-200 focus:outline-none ${
                      certSubmitAttempted && (!certificateFormData.durationEnd || (certificateFormData.durationStart && new Date(certificateFormData.durationEnd) < new Date(certificateFormData.durationStart)))
                        ? "border-red-500/70" : "border-slate-300"
                    }`}
                  />
                </label>
              </div>

              {/* Row 5: Description */}
              <label className="flex flex-col gap-2">
                <span className={`text-xs uppercase tracking-wide text-slate-500 ${isHindi ? "font-devanagari" : ""}`}>
                  {isHindi ? "कार्य विवरण *" : "Description of Work *"}
                </span>
                <textarea
                  value={certificateFormData.description}
                  onChange={(e) => setCertificateFormData({ ...certificateFormData, description: e.target.value })}
                  className={`glass border rounded-xl px-4 py-3 min-h-[90px] bg-white/80 text-slate-800 placeholder:text-slate-400 focus:border-amber-200 focus:outline-none ${
                    certSubmitAttempted && !certificateFormData.description.trim() ? "border-red-500/70" : "border-slate-300"
                  }`}
                  maxLength={1000}
                  placeholder={isHindi ? "आपने किस अभियान / महीने में भाग लिया? अपना योगदान बताएं।" : "Describe your contribution — which drive/month you participated in, etc."}
                />
              </label>

              <ConsentCheckbox
                id="certificate-privacy-consent"
                checked={certConsent}
                onChange={setCertConsent}
                disabled={isSubmitting}
              />

              <div className="flex flex-col sm:flex-row justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setIsCertificateFormOpen(false); setCertSubmitAttempted(false); }}
                  className={`px-5 py-2 rounded-full border border-slate-400 text-sm text-slate-700 hover:bg-white/80 ${isHindi ? "font-devanagari" : ""}`}
                >
                  {isHindi ? "रद्द करें" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="accent-gradient rounded-full px-6 py-2 text-sm font-semibold text-[#0b1411] disabled:opacity-50"
                >
                  {isSubmitting ? (isHindi ? "जमा हो रहा है..." : "Submitting...") : (isHindi ? "अनुरोध जमा करें" : "Submit Request")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Services;
