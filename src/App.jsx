import { MotionConfig } from "motion/react";
import { Route,Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import About from "./components/About";
import Skills from "./components/Skills";
import Projects from "./components/Projects";
import Education from "./components/Education";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import KineticGrid from "./components/KineticGrid";

export default function App() {
  return (
    <KineticGrid>
    {/* reducedMotion="user" turns off movement animations for people who prefer reduced motion
  */}  
  <MotionConfig reducedMotion="user">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="min-h-screen h-auto">
        <Routes>
        <Route path="/" element={<Hero />} />
        <Route path="/about" element={<About />} />
        <Route path="/skills" element={<Skills />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/education" element={<Education />} />
        
        </Routes>
      </main>
      <Footer />
    </MotionConfig>
    </KineticGrid>
  );
}