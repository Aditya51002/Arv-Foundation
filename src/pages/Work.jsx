import SectionHeading from "../components/SectionHeading.jsx";
import WorkGrid from "../components/WorkGrid.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";

const Work = () => {
  const { lang } = useLanguage();

  return (
    <div className="section-shell space-y-6 pb-12">
      <title>Our Work — ARV Foundation</title>
      <meta
        name="description"
        content="Explore ARV Foundation's grassroots programs: orphanage support, old age homes, education, healthcare, food drives, and environmental care."
      />
      <SectionHeading
        // eyebrow={lang === "hi" ? "हमारा कार्य" : "Our Work"}
        title={lang === "hi" ? "सम्मान के साथ सेवा" : "Serving with Dignity"}
      />
      <WorkGrid />
    </div>
  );
};

export default Work;
