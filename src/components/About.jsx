import React from 'react';
import { motion } from 'framer-motion';
import { 
  Layers, 
  Database, 
  ShieldCheck, 
  Sparkles, 
  ArrowUpRight,
  Code2
} from 'lucide-react';
import { usePortfolioData } from '../data/PortfolioDataContext';

function renderBioParagraph(paragraph, socialLinks = {}) {
  const parts = String(paragraph).split(/(GitHub|LinkedIn|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/gi);
  return parts.map((part, index) => {
    const key = part.toLowerCase();
    const url = key === 'github' ? socialLinks.github : key === 'linkedin' ? socialLinks.linkedin : '';
    if (url) {
      try {
        const parsed = new URL(url);
        if (!['http:', 'https:'].includes(parsed.protocol)) return part;
      } catch { return part; }
      return <a key={index} href={url} target="_blank" rel="noopener noreferrer" className="text-burnt font-semibold underline decoration-burnt/40 underline-offset-2">{part}</a>;
    }
    if (part.includes('@')) return <a key={index} href={`mailto:${part}`} className="text-burnt font-bold underline decoration-burnt/40 underline-offset-2">{part}</a>;
    return part;
  });
}

/**
 * About Component
 * Rendered on the Cream (#F8F4E7) background introduced by the WaveDivider.
 * Features dark chocolate typography, My Journey & Philosophy card, and 2x2 Pillar cards.
 */
export const About = () => {
  const { keyTraits, isPreview, isPublishedContent, about, personalInfo, contentText } = usePortfolioData();
  const iconMap = {
    Layers: <Layers className="w-6 h-6 text-burnt" />,
    Database: <Database className="w-6 h-6 text-burnt" />,
    ShieldCheck: <ShieldCheck className="w-6 h-6 text-burnt" />,
    Sparkles: <Sparkles className="w-6 h-6 text-burnt" />,
  };

  return (
    <section 
      id="about" 
      className="relative bg-cream text-chocolate-900 pt-10 sm:pt-24 pb-4 sm:pb-6 px-4 sm:px-6 lg:px-8 -mt-16 bg-grid-pattern-cream overflow-hidden"
    >
      <div className="max-w-7xl mx-auto">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 sm:mb-20">
          <motion.div 
            className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-chocolate/10 border border-chocolate/20 text-chocolate-900 text-xs sm:text-sm font-mono tracking-wider uppercase mb-4"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <Code2 className="w-3.5 h-3.5 text-burnt" />
            <span>Behind The Code</span>
          </motion.div>

          <motion.h2 
            className="text-3xl sm:text-5xl font-extrabold text-chocolate-900 tracking-tight leading-tight mb-4"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1, duration: 0.5 }}
          >
            {contentText('aboutHeading', <>Building Tomorrow&apos;s Web with MERN <span className="text-burnt">Excellence</span></>)}
          </motion.h2>

          <motion.p 
            className="text-base sm:text-lg text-chocolate-700 leading-relaxed font-light"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2, duration: 0.5 }}
          >
            {contentText('aboutIntro', 'A dedicated software engineer bringing together technical rigor, intuitive UI engineering, and scalable backend services.')}
          </motion.p>
        </div>

        {/* Two-Column Content: Bio on Left, Key Trait 2x2 Grid on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* LEFT: Detailed Bio & Key Highlights */}
          <motion.div 
            className="lg:col-span-6 flex flex-col h-full"
            initial={{ opacity: 0, x: -25 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <div className="p-8 sm:p-9 rounded-3xl bg-white/75 border border-chocolate/10 shadow-sm backdrop-blur-sm flex flex-col justify-between h-full space-y-6">
              <div className="space-y-5">
                <h3 className="text-xl sm:text-2xl font-bold text-chocolate-900 flex items-center gap-2">
                  <span className="text-burnt font-mono font-bold text-xl">&gt;_</span>
                  <span>My Journey & Philosophy</span>
                </h3>

                <div className="space-y-4 text-chocolate-800 leading-relaxed text-sm sm:text-base">
                  {isPreview || isPublishedContent ? ((about.paragraphs || []).length
                    ? about.paragraphs.map((paragraph, index) => <p key={index}>{renderBioParagraph(paragraph, personalInfo.socialLinks)}</p>)
                    : (isPreview ? <p className="text-chocolate-700/60">No About paragraphs have been added to this draft.</p> : null)) : <>
                  <p>
                    I’m Narayan Sahu, a Full-Stack Developer and B.Tech CSE (AIML) student who builds clean, scalable web applications that solve practical problems. With hands-on MERN stack experience—including shipping core features, REST API integrations, and a multi-role ERP platform during my internship at SyrAnexoom Software—I bridge responsive React and Tailwind frontends with reliable Node, Express, and MongoDB backends.
                  </p>

                  <p>
                    My approach combines end-to-end ownership with a strong systems foundation. Starting from a Diploma in IT and earning Cisco CCNA and cybersecurity certifications gave me a solid grasp of networking, security, and how applications run under the hood. I focus on real-world utility, whether streamlining internal workflows or building an Android E-Attendance system used by 300+ users.
                  </p>

                  <p>
                    Outside of core web development, I enjoy exploring how AI/ML can make everyday tools smarter, such as building Agri Sphere with AI-powered crop disease diagnosis and chatbot support. I’m currently open to software engineering internships and full-stack roles—feel free to check out my work on{' '}
                    <a
                      href="https://www.github.com/Narayan-143"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-burnt hover:text-burnt-700 font-semibold underline decoration-burnt/40 underline-offset-2 transition-colors"
                    >
                      GitHub
                    </a>
                    , connect on{' '}
                    <a
                      href="https://www.linkedin.com/in/narayan-sahu-ns"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-burnt hover:text-burnt-700 font-semibold underline decoration-burnt/40 underline-offset-2 transition-colors"
                    >
                      LinkedIn
                    </a>
                    , or reach out at{' '}
                    <a
                      href="mailto:narayan32057@gmail.com"
                      className="text-chocolate-950 hover:text-burnt font-bold underline decoration-burnt/40 underline-offset-2 transition-colors"
                    >
                      narayan32057@gmail.com
                    </a>
                    .
                  </p>
                  </>}
                </div>
              </div>

              {/* Hashtag pills */}
              <div className="pt-4 border-t border-chocolate/10 flex flex-wrap gap-2">
                {["RESTful Architecture", "MongoDB Aggregation", "React State Management", "Clean Code", "Agile Sprints"].map((tag, i) => (
                  <span 
                    key={i} 
                    className="px-3 py-1 text-xs font-mono rounded-lg bg-chocolate-100 text-chocolate-800 border border-chocolate/15 font-medium"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          </motion.div>

          {/* RIGHT: Key Engineering Pillars (2x2 Grid) */}
          <motion.div 
            className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 sm:grid-rows-2 gap-4 h-full"
            initial={{ opacity: 0, x: 25 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            {keyTraits.map((trait, index) => (
              <div 
                key={index}
                className="p-6 rounded-2xl bg-white/85 border border-chocolate/10 shadow-sm hover:shadow-md hover:border-burnt/40 transition-all duration-300 flex flex-col justify-between group h-full"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-burnt/10 border border-burnt/20 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                    {iconMap[trait.icon] || <Sparkles className="w-6 h-6 text-burnt" />}
                  </div>
                  <h4 className="text-lg font-bold text-chocolate-900 mb-2">
                    {trait.title}
                  </h4>
                  <p className="text-xs sm:text-sm text-chocolate-700 leading-relaxed">
                    {trait.desc}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-chocolate/10 flex items-center justify-between text-xs font-mono text-burnt font-semibold">
                  <span>Pillar 0{index + 1}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </div>
              </div>
            ))}
          </motion.div>

        </div>

      </div>
    </section>
  );
};

export default About;
