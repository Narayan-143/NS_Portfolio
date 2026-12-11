import React from 'react';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import WaveDivider, { CreamToDarkWaveDivider } from '../components/WaveDivider';
import About from '../components/About';
import Projects from '../components/Projects';
import Skills from '../components/Skills';
import Experience from '../components/Experience';
import Education from '../components/Education';
import Contact from '../components/Contact';
import Footer from '../components/Footer';
import { PortfolioDataProvider, usePortfolioData } from '../data/PortfolioDataContext';
import { getPublicLoadMessage } from '../data/portfolioDataView';

function PortfolioDataStatus() {
  const { isPreview, dataStatus, dataError } = usePortfolioData();
  if (isPreview || dataStatus === 'published') return null;
  const message = getPublicLoadMessage(dataStatus);
  return <div role="status" className="border-b border-amber-200/20 bg-chocolate-950 px-4 py-2 text-center text-xs text-cream/65">
    {message}{dataStatus === 'fallback-error' && dataError ? ` ${dataError}` : ''}
  </div>;
}

export const Home = ({ portfolioContent, assets, mode }) => {
  return (
    <PortfolioDataProvider content={portfolioContent} assets={assets} mode={mode}>
    <div className="relative min-h-screen bg-chocolate-900 text-cream selection:bg-burnt selection:text-cream">
      <PortfolioDataStatus />
      {/* Sticky Navigation */}
      <Navbar />

      {/* Hero Section */}
      <Hero />

      {/* Hero-to-About Organic Cream Wave Divider (Fills with #F8F4E7, 0 gap) */}
      <WaveDivider />

      {/* About Me Section (Cream #F8F4E7 Background) */}
      <About />

      {/* Smooth Transition Wave from Cream About into Dark Projects */}
      <CreamToDarkWaveDivider />

      {/* Projects Section */}
      <Projects />

      {/* Technical Skills Section */}
      <Skills />

      {/* Work Experience Section */}
      <Experience />

      <WaveDivider />

      {/* Education & Certifications Section */}
      <Education />

      <CreamToDarkWaveDivider />

      {/* Contact Section */}
      <Contact />

      {/* Footer */}
      <Footer />
    </div>
    </PortfolioDataProvider>
  );
};

export default Home;
