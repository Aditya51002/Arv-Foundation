import Hero from "../components/Hero.jsx";
import StorySection from "../components/StorySection.jsx";
import OngoingDrives from "../components/OngoingDrives.jsx";
import Branches from "../components/Branches.jsx";
/* mport PhotoGallery from "../components/PhotoGallery.jsx";
import PartnersSection from "../components/PartnersSection.jsx"; */
// Parallax moved into StorySection to avoid transforming the heading
// (wrapping the whole StorySection caused the heading to be translated under the fixed navbar)

const Home = () => {
  return (
    <div className="pb-14 space-y-12">
      <title>ARV Foundation — Serving Humanity with Compassion &amp; Hope</title>
      <meta
        name="description"
        content="ARV Foundation is an NGO established in 2017 uplifting communities through food drives, healthcare, education, shelter support, and environmental protection."
      />
      <Hero />
      <StorySection />
      <OngoingDrives />
      <Branches />
    </div>
  );
};

export default Home;
