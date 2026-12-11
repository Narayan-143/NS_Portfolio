import React from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Send,
  Terminal,
  Layers,
  Database,
  Server,
  Cpu,
  DownloadCloud
} from 'lucide-react';
import { usePortfolioData } from '../data/PortfolioDataContext';
import { getResumeSource, resolveResumeHref } from '../data/resumeUrl';

const heroCardStyles = [
  {
    card: 'flex items-center space-x-2.5 px-3.5 py-2 rounded-xl bg-chocolate-800/80 border border-cream/10 hover:border-emerald-500/50 hover:bg-chocolate-700/60 transition-all duration-300 group',
    icon: 'w-7 h-7 rounded-lg bg-emerald-950/80 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform',
  },
  {
    card: 'flex items-center space-x-2.5 px-3.5 py-2 rounded-xl bg-chocolate-800/80 border border-cream/10 hover:border-cream/40 hover:bg-chocolate-700/60 transition-all duration-300 group',
    icon: 'w-7 h-7 rounded-lg bg-stone-900 border border-cream/20 flex items-center justify-center text-cream group-hover:scale-110 transition-transform',
  },
  {
    card: 'flex items-center space-x-2.5 px-3.5 py-2 rounded-xl bg-chocolate-800/80 border border-cream/10 hover:border-cyan-500/50 hover:bg-chocolate-700/60 transition-all duration-300 group',
    icon: 'w-7 h-7 rounded-lg bg-cyan-950/80 border border-cyan-500/30 flex items-center justify-center text-cyan-400 group-hover:scale-110 transition-transform',
  },
  {
    card: 'flex items-center space-x-2.5 px-3.5 py-2 rounded-xl bg-chocolate-800/80 border border-cream/10 hover:border-lime-500/50 hover:bg-chocolate-700/60 transition-all duration-300 group',
    icon: 'w-7 h-7 rounded-lg bg-lime-950 border border-lime-500/30 flex items-center justify-center text-lime-400 group-hover:scale-110 transition-transform',
  },
];

function cardStyle(card, index) {
  const name = String(card.name || '').toLowerCase();
  if (name.includes('mongo')) return heroCardStyles[0];
  if (name.includes('express')) return heroCardStyles[1];
  if (name.includes('react')) return heroCardStyles[2];
  if (name.includes('node')) return heroCardStyles[3];
  return heroCardStyles[index] || heroCardStyles[0];
}

function cardCategory(card) {
  const name = String(card.name || '').toLowerCase();
  if (name.includes('mongo') && card.category === 'Database') return 'NoSQL Database';
  if (name.includes('express') && card.category === 'Backend') return 'API Framework';
  if (name.includes('react') && card.category === 'Frontend') return 'Frontend UI';
  if (name.includes('node') && card.category === 'Runtime') return 'Runtime Engine';
  return card.category;
}

function cardIcon(card, iconMap) {
  const name = String(card.name || '').toLowerCase();
  if (name.includes('node') && card.icon === 'Cpu') return <Layers className="w-4 h-4" />;
  return iconMap[card.icon] || <Cpu className="w-4 h-4" />;
}

export const Hero = () => {
  const { personalInfo, heroTechnologyCards, assets, contentText } = usePortfolioData();
  const resumeHref = resolveResumeHref(personalInfo, assets?.resume);
  const externalResume = getResumeSource(personalInfo, assets?.resume) === 'external';
  const portrait = assets?.portrait?.secureUrl || assets?.portrait?.localPath || '/narayan-portrait.png';
  const heroIconMap = {
    Database: <Database className="w-4 h-4" />,
    Server: <Server className="w-4 h-4" />,
    Atom: <Cpu className="w-4 h-4" />,
    Cpu: <Cpu className="w-4 h-4" />,
    Layers: <Layers className="w-4 h-4" />,
  };
  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section
      id="home"
      className="relative min-h-[92vh] pt-28 md:pt-36 pb-0 flex flex-col justify-between bg-chocolate-900 bg-grid-pattern overflow-hidden isolate"
    >
      {/* Background ambient canvas lighting */}
      <div className="absolute top-1/4 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-burnt/10 rounded-full blur-[140px] pointer-events-none -z-10" />
      <div className="absolute bottom-10 left-10 w-[350px] h-[350px] bg-chocolate-500/20 rounded-full blur-[100px] pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-6 md:px-8 w-full flex-1 flex items-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-end w-full">

          {/* LEFT COLUMN: Personal identity, Heading, Bio, Tech Icons, CTA Buttons */}
          <motion.div
            className="lg:col-span-7 order-2 lg:order-1 flex flex-col mx-auto items-start text-left pb-8 lg:pb-16"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          >
            {/* Main Heading: Narayan (Cream) Sahu (Burnt Orange) */}
            <motion.h1
              className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.1] mb-3"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.6 }}
            >
              <span className="text-burnt">{personalInfo.firstName} </span>
              <span className="text-burnt">{personalInfo.lastName}</span>
            </motion.h1>

            {/* Subtitle */}
            <motion.h2
              className="text-xl sm:text-2xl lg:text-3xl font-semibold text-cream/80 mb-6 font-mono"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.6 }}
            >
              {personalInfo.role}
            </motion.h2>

            {/* Introduction paragraph */}
            <motion.p
              className="text-base sm:text-lg text-cream/80 leading-relaxed max-w-2xl mb-8 font-light"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.6 }}
            >
              {personalInfo.shortBio}
            </motion.p>

            {/* Technology Icons: MongoDB, Express.js, React.js, Node.js */}
            <motion.div
              className="w-full mb-10"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.6 }}
            >
              <div className="text-xs font-mono uppercase tracking-widest text-cream/50 mb-3 flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-burnt" />
                <span>{contentText('heroTechnologyHeading', 'Core MERN Technology Stack') || 'Core MERN Technology Stack'}</span>
              </div>

              <div className="flex flex-wrap gap-3 sm:gap-4">
                {heroTechnologyCards.map((card, index) => {
                  const style = cardStyle(card, index);
                  const isReact = /react/i.test(card.name);
                  return <div key={card.id || card.name || index} className={style.card}>
                    <div className={style.icon}>
                      {isReact
                        ? <Cpu className="w-4 h-4 animate-spin" style={{ animationDuration: '8s' }} />
                        : cardIcon(card, heroIconMap)}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-semibold text-cream">{card.name}</span>
                      <span className="text-[10px] text-cream/50 font-mono">{cardCategory(card)}</span>
                    </div>
                  </div>;
                })}
              </div>
            </motion.div>

            {/* Three Hero CTA Buttons */}
            <motion.div
              className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5 w-full sm:w-auto"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.6 }}
            >
              {/* 1. View My Projects (Burnt-orange filled button) */}
              <button
                onClick={() => scrollTo('projects')}
                className="inline-flex items-center justify-center space-x-2.5 px-6 py-3.5 rounded-xl bg-burnt hover:bg-burnt-600 text-cream font-semibold text-sm sm:text-base shadow-lg shadow-burnt/25 hover:shadow-burnt/40 transition-all duration-300 hover:scale-[1.02] active:scale-95 cursor-pointer"
              >
                <span>View My Projects</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* 2. Contact Me (Outlined button) */}
              <button
                onClick={() => scrollTo('contact')}
                className="inline-flex items-center justify-center space-x-2.5 px-6 py-3.5 rounded-xl bg-transparent border-2 border-cream/30 hover:border-cream text-cream font-semibold text-sm sm:text-base hover:bg-cream/10 transition-all duration-300 hover:scale-[1.02] active:scale-95 cursor-pointer"
              >
                <span>Contact Me</span>
                <Send className="w-4 h-4 text-burnt" />
              </button>

              {/* 3. Download Resume (Outlined button with download icon, connected to uploaded resume PDF) */}
              <a
                href={resumeHref}
                {...(!externalResume ? { download: 'Narayan_Sahu_Resume.pdf' } : { target: '_blank', rel: 'noopener noreferrer' })}
                className="inline-flex items-center justify-center space-x-2.5 px-6 py-3.5 rounded-xl bg-transparent border-2 border-burnt/70 hover:border-burnt text-cream font-semibold text-sm sm:text-base hover:bg-burnt/10 transition-all duration-300 hover:scale-[1.02] active:scale-95 group cursor-pointer"
                title="Download Narayan Sahu's Resume"
              >
                <DownloadCloud className="w-4 h-4 text-burnt group-hover:translate-y-0.5 transition-transform" />
                <span>Resume</span>
              </a>
            </motion.div>

          </motion.div>

          {/* RIGHT COLUMN: Permanent Ambient Lighting + Seamless Integrated Transparent Portrait */}
          {/* Note: Stacking context is explicitly isolated with 'isolate' to permanently prevent glow vanishing */}
          <div className="lg:col-span-5 order-1 lg:order-2 flex justify-center items-end relative w-full pt-8 lg:pt-0 isolate z-10">

            {/* AMBIENT BACKGROUND GLOW & TECH OUTLINES (Rock-solid, non-animating, 100% permanent visibility) */}
            <div
              className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0"
              style={{ transform: 'translate3d(0, 0, 0)' }}
            >
              {/* 1. Large Burnt-Orange Radial Lighting Glow */}
              <div className="absolute w-[360px] h-[360px] sm:w-[480px] sm:h-[480px] lg:w-[540px] lg:h-[540px] rounded-full bg-gradient-to-tr from-burnt/50 via-burnt/30 to-chocolate-500/15 blur-[80px] -translate-y-10 pointer-events-none" />

              {/* 2. Core Intense Warm Glow */}
              <div className="absolute w-[240px] h-[240px] sm:w-[320px] sm:h-[320px] rounded-full bg-burnt/40 blur-[50px] -translate-y-14 pointer-events-none" />

              {/* 3. Subtle Circular Tech Outlines */}
              {/* Outer Dashed Tech Orbit */}
              <div className="absolute w-[440px] h-[440px] sm:w-[460px] sm:h-[460px] lg:w-[640px] lg:h-[640px] rounded-full border-2 border-burnt/30 border-dashed -translate-y-10" />

              {/* Mid Concentric Ring */}
              <div className="absolute w-[360px] h-[360px] sm:w-[370px] sm:h-[370px] lg:w-[480px] lg:h-[480px] rounded-full border border-cream/20 -translate-y-10" />

              {/* Inner Accent Ring with Radiant Shadow */}
              <div className="absolute w-[280px] h-[280px] sm:w-[280px] sm:h-[280px] lg:w-[320px] lg:h-[320px] rounded-full border-2 border-burnt/40 -translate-y-10 shadow-[0_0_35px_rgba(204,85,0,0.35)]" />

              {/* Minimal Decorative Geometric Ticks & Code Elements in Background */}
              <div className="absolute -top-8 -right-14 text-[11px] font-mono text-burnt/60 tracking-widest hidden sm:block">
                // FULL_STACK_ENGINEER
              </div>
              <div className="absolute top-1/4 left-12 text-xs font-mono text-cream/30 hidden sm:block">
                &lt;/code&gt;
              </div>
              <div className="absolute bottom-1/3 -left-6 text-xs font-mono text-cream/30 hidden sm:block">
                &#123; MERN &#125;
              </div>
              <div className="absolute bottom-1/6 -right-14 text-xs font-mono text-cream/30 hidden sm:block">
                &#123; tags &#125;
              </div>

              {/* Glowing Nodes */}
              <div className="absolute w-2.5 h-2.5 rounded-full bg-burnt -top-4 right-1/4 shadow-[0_0_10px_#CC5500]" />
              <div className="absolute w-2 h-2 rounded-full bg-cream/60 bottom-1/3 -left-11" />
              <div className="absolute w-2.5 h-2.5 rounded-full bg-emerald-400 top-1/4 left-7 shadow-[0_0_8px_#34d399]" />
            </div>

            {/* SEAMLESS FULL-SIZE TRANSPARENT PORTRAIT */}
            {/* Directly integrated against website background, positioned in front of glow at z-10 */}
            <motion.div
              className="relative z-10 w-full flex justify-center items-end max-w-[380px] sm:max-w-[460px] lg:max-w-[620px] xl:max-w-[660px]"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.6, ease: "easeOut" }}
            >
              {portrait && <img
                src={portrait}
                alt={(personalInfo.name || 'Portfolio profile') + ' - ' + (personalInfo.role || 'Developer')}
                className="relative z-10 w-full h-auto object-contain select-none pointer-events-none drop-shadow-[0_15px_35px_rgba(0,0,0,0.7)] filter contrast-[1.02]"
                style={{
                  maskImage: 'linear-gradient(to bottom, black 82%, transparent 100%)',
                  WebkitMaskImage: 'linear-gradient(to bottom, black 82%, transparent 100%)'
                }}
              />}
            </motion.div>

          </div>

        </div>
      </div>

    </section>
  );
};

export default Hero;
