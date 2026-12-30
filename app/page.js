import Navbar from "../components/navigation/Navbar";
import Hero from "../components/hero/Hero";
import ProjectGrid from "../components/projects/ProjectGrid";
import ChessPreview from "../components/chess/ChessPreview";
import SkillsSection from "../components/about/SkillsSection";
import ContactSection from "../components/contact/ContactSection";
import Footer from "../components/Footer";

export default function Home() {
  return (
    <>
      <Navbar />

      <main id="main-content" className="flex flex-col">
        <Hero />
        <ProjectGrid />
        <ChessPreview />
        <SkillsSection />
        <ContactSection />
      </main>

      <Footer />
    </>
  );
}