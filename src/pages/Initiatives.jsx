import SectionHeading from "../components/SectionHeading.jsx";
import InitiativesGrid from "../components/InitiativesGrid.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";

const Initiatives = () => {
  const { lang } = useLanguage();
  return (
    <div className="glass-card p-6  pb-14 ">
      <title>Initiatives — ARV Foundation</title>
      <meta
        name="description"
        content="Discover ARV Foundation's community initiatives connecting volunteers, resources, and sustainable social impact."
      />
    <div className="section-shell space-y-10 pb-12">
      
      <SectionHeading
        // eyebrow={lang === "hi" ? "विशेष अभियान" : "Featured Initiatives"}
        title={lang === "hi" ? "समुदाय को जोड़ना" : "Connecting Communities"}
      />
      <InitiativesGrid />
    </div>
    </div>
  );
};

export default Initiatives;
