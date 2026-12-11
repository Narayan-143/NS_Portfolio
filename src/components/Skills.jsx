import React from 'react';
import { motion } from 'framer-motion';
import { 
  Terminal, 
  Layout, 
  Server, 
  Database, 
  Brain, 
  Smartphone, 
  Wrench, 
  Cloud, 
  Binary, 
  Cpu 
} from 'lucide-react';
import { usePortfolioData } from '../data/PortfolioDataContext';

export const Skills = () => {
  const { skillsData, isPreview, contentText } = usePortfolioData();
  // Helper to render matching category icon
  const getCategoryIcon = (iconName) => {
    switch (iconName) {
      case 'Terminal':
        return <Terminal className="w-5 h-5 text-burnt" />;
      case 'Layout':
        return <Layout className="w-5 h-5 text-burnt" />;
      case 'Server':
        return <Server className="w-5 h-5 text-burnt" />;
      case 'Database':
        return <Database className="w-5 h-5 text-burnt" />;
      case 'Brain':
        return <Brain className="w-5 h-5 text-burnt" />;
      case 'Smartphone':
        return <Smartphone className="w-5 h-5 text-burnt" />;
      case 'Wrench':
        return <Wrench className="w-5 h-5 text-burnt" />;
      case 'Cloud':
        return <Cloud className="w-5 h-5 text-burnt" />;
      case 'Binary':
        return <Binary className="w-5 h-5 text-burnt" />;
      default:
        return <Cpu className="w-5 h-5 text-burnt" />;
    }
  };

  // Helper for knowledge bar tiers and styling
  const getLevelConfig = (level) => {
    switch (level) {
      case 'Advanced':
        return {
          tier: 3,
          label: 'Advanced',
          badgeClass: 'bg-burnt/20 text-burnt border-burnt/40',
          barActive1: 'bg-gradient-to-r from-burnt-600 to-burnt',
          barActive2: 'bg-gradient-to-r from-burnt to-amber-500',
          barActive3: 'bg-gradient-to-r from-amber-500 to-amber-300 shadow-sm shadow-burnt/30',
        };
      case 'Intermediate':
        return {
          tier: 2,
          label: 'Intermediate',
          badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
          barActive1: 'bg-gradient-to-r from-burnt-600 to-burnt',
          barActive2: 'bg-gradient-to-r from-burnt to-amber-500',
          barActive3: 'bg-chocolate-800/40',
        };
      case 'Beginner':
      default:
        return {
          tier: 1,
          label: 'Beginner',
          badgeClass: 'bg-chocolate-800/80 text-cream/70 border-cream/10',
          barActive1: 'bg-gradient-to-r from-chocolate-500 to-burnt-600',
          barActive2: 'bg-chocolate-800/40',
          barActive3: 'bg-chocolate-800/40',
        };
    }
  };

  return (
    <section 
      id="skills" 
      className="relative py-20 sm:py-24 px-4 sm:px-6 lg:px-8 bg-chocolate-950 text-cream overflow-hidden"
    >
      {/* Background ambient glow */}
      <div className="absolute top-1/4 left-1/4 -translate-y-1/2 w-96 h-96 bg-burnt/10 rounded-full blur-[140px] pointer-events-none -z-10" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-chocolate-600/15 rounded-full blur-[140px] pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
          <motion.div 
            className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-chocolate-800/80 border border-burnt/40 text-cream text-xs sm:text-sm font-mono tracking-wider uppercase mb-4 shadow-sm"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <Cpu className="w-3.5 h-3.5 text-burnt" />
            <span>{contentText('skillsEyebrow', 'Technical Capabilities')}</span>
          </motion.div>

          <motion.h2 
            className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1, duration: 0.5 }}
          >
            {contentText('skillsHeading', <>Skills & <span className="text-burnt">Tech Stack</span></>)}
          </motion.h2>

          <motion.p 
            className="text-base sm:text-lg text-cream/70 font-light"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2, duration: 0.5 }}
          >
            {contentText('skillsDescription', 'A comprehensive overview of programming languages, frameworks, cloud tooling, and computer science foundations across 9 technical domains.')}
          </motion.p>
        </div>

        {/* Proficiency Tier Legend */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.25, duration: 0.5 }}
          className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs font-mono text-cream/70 mb-12 sm:mb-14 p-3.5 bg-chocolate-900/70 rounded-2xl border border-cream/10 max-w-2xl mx-auto shadow-md"
        >
          <span className="text-cream/50 uppercase tracking-wider text-[11px] font-semibold">Knowledge Tiers:</span>
          
          <div className="flex items-center gap-2">
            <div className="flex gap-0.5 w-7 h-1.5 rounded-full bg-chocolate-950 p-0.5 border border-cream/5">
              <div className="h-full flex-1 rounded-full bg-burnt-600" />
              <div className="h-full flex-1 rounded-full bg-chocolate-800/40" />
              <div className="h-full flex-1 rounded-full bg-chocolate-800/40" />
            </div>
            <span className="text-cream/80">Beginner</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex gap-0.5 w-7 h-1.5 rounded-full bg-chocolate-950 p-0.5 border border-cream/5">
              <div className="h-full flex-1 rounded-full bg-burnt-600" />
              <div className="h-full flex-1 rounded-full bg-amber-500" />
              <div className="h-full flex-1 rounded-full bg-chocolate-800/40" />
            </div>
            <span className="text-cream/80">Intermediate</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex gap-0.5 w-7 h-1.5 rounded-full bg-chocolate-950 p-0.5 border border-cream/5">
              <div className="h-full flex-1 rounded-full bg-burnt-600" />
              <div className="h-full flex-1 rounded-full bg-amber-500" />
              <div className="h-full flex-1 rounded-full bg-amber-300" />
            </div>
            <span className="text-cream/80">Advanced</span>
          </div>
        </motion.div>

        {/* 9 Skill Category Cards in 3-Column Responsive Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {skillsData.map((category, catIndex) => (
            <motion.div
              key={category.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: catIndex * 0.05, duration: 0.4 }}
              className="p-6 sm:p-7 rounded-3xl bg-chocolate-900/70 border border-cream/10 hover:border-burnt/50 transition-all duration-300 flex flex-col justify-between shadow-xl hover:shadow-2xl hover:shadow-burnt/10 hover:-translate-y-1 group"
            >
              <div>
                {/* Card Header */}
                <div className="flex items-center justify-between mb-6 pb-4 border-b border-cream/10">
                  <div className="flex items-center space-x-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-burnt/15 border border-burnt/30 flex items-center justify-center group-hover:scale-105 group-hover:bg-burnt/25 transition-all shadow-sm">
                      {getCategoryIcon(category.icon)}
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-cream group-hover:text-burnt-300 transition-colors">
                        {category.title}
                      </h3>
                      <p className="text-[11px] font-mono text-cream/50 mt-0.5">
                        {category.subtitle}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Skills List with Knowledge Bars */}
                <div className="space-y-4">
                  {(category.skills || []).map((skill, sIndex) => {
                    const config = getLevelConfig(skill.level);

                    return (
                      <div key={sIndex} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="text-cream/90 font-medium">
                            {skill.name}
                          </span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-md font-semibold border ${config.badgeClass}`}>
                            {config.label}
                          </span>
                        </div>

                        {/* 3-Segment Visual Knowledge Bar */}
                        <div className="w-full h-2 rounded-full bg-chocolate-950/80 p-0.5 flex gap-1 border border-cream/5">
                          <motion.div 
                            className={`h-full flex-1 rounded-full origin-left ${config.barActive1}`}
                            initial={{ scaleX: 0 }}
                            whileInView={{ scaleX: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.4, delay: sIndex * 0.04 }}
                          />
                          <motion.div 
                            className={`h-full flex-1 rounded-full origin-left ${config.barActive2}`}
                            initial={{ scaleX: 0 }}
                            whileInView={{ scaleX: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.4, delay: sIndex * 0.04 + 0.1 }}
                          />
                          <motion.div 
                            className={`h-full flex-1 rounded-full origin-left ${config.barActive3}`}
                            initial={{ scaleX: 0 }}
                            whileInView={{ scaleX: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.4, delay: sIndex * 0.04 + 0.2 }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Card Footer Summary */}
              <div className="mt-6 pt-4 border-t border-cream/10 text-[11px] font-mono text-cream/40 flex items-center justify-between">
                <span>{(category.skills || []).length} Competencies</span>
                <span className="text-burnt/80 font-medium">Verified Stack</span>
              </div>
            </motion.div>
          ))}
          {isPreview && skillsData.length === 0 && <p className="py-8 text-sm text-cream/50">No skill categories in this draft.</p>}
        </div>

      </div>
    </section>
  );
};

export default Skills;
