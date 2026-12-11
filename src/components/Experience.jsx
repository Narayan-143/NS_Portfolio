import React from 'react';
import { motion } from 'framer-motion';
import { 
  Briefcase, 
  Calendar, 
  MapPin, 
  CheckCircle2
} from 'lucide-react';
import { usePortfolioData } from '../data/PortfolioDataContext';

export const Experience = () => {
  const { experienceData, isPreview, contentText } = usePortfolioData();
  return (
    <section 
      id="experience" 
      className="relative pt-20 sm:pt-24 pb-10 sm:pb-12 px-4 sm:px-6 lg:px-8 bg-chocolate-900 bg-grid-pattern text-cream overflow-hidden"
    >
      {/* Background glow */}
      <div className="absolute top-1/4 right-5 w-72 h-72 bg-burnt/10 rounded-full blur-[120px] pointer-events-none -z-10" />
      <div className="absolute bottom-1/4 left-5 w-72 h-72 bg-chocolate-600/10 rounded-full blur-[120px] pointer-events-none -z-10" />

      <div className="max-w-5xl mx-auto">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <motion.div 
            className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-chocolate-800/80 border border-burnt/40 text-cream text-xs sm:text-sm font-mono tracking-wider uppercase mb-4 shadow-sm"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <Briefcase className="w-3.5 h-3.5 text-burnt" />
            <span>Career Milestones</span>
          </motion.div>

          <motion.h2 
            className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1, duration: 0.5 }}
          >
            {contentText('experienceHeading', <>Work <span className="text-burnt">Experience</span></>)}
          </motion.h2>

          <motion.p 
            className="text-base sm:text-lg text-cream/70 font-light"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2, duration: 0.5 }}
          >
            {contentText('experienceDescription', 'Hands-on software development internships, full-stack enterprise builds, and production-level feature delivery.')}
          </motion.p>
        </div>

        {/* Timeline Container */}
        <div className="relative border-l-2 border-burnt/40 ml-4 sm:ml-8 pl-6 sm:pl-10 space-y-12">
          
          {experienceData.map((exp, idx) => (
            <motion.div 
              key={exp.id}
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.15, duration: 0.6 }}
              className="relative group"
            >
              {/* Timeline Bullet Node */}
              <div className="absolute -left-[31px] sm:-left-[47px] top-1.5 w-6 h-6 rounded-full bg-chocolate-900 border-2 border-burnt flex items-center justify-center shadow-lg group-hover:scale-125 transition-transform duration-300">
                <span className={`w-2 h-2 rounded-full ${exp.isCurrent ? 'bg-emerald-400 animate-pulse' : 'bg-burnt'}`} />
              </div>

              {/* Card Container */}
              <div className="p-6 sm:p-8 rounded-3xl bg-chocolate-800/60 border border-cream/10 hover:border-burnt/50 transition-all duration-300 shadow-xl backdrop-blur-sm">
                
                {/* Role Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div>
                    <h3 className="text-xl sm:text-2xl font-bold text-cream group-hover:text-burnt-300 transition-colors">
                      {exp.role}
                    </h3>
                    <h4 className="text-base font-semibold text-burnt mt-0.5">
                      {exp.company}
                    </h4>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {exp.isCurrent && (
                      <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-xs font-mono font-semibold border border-emerald-500/30 flex items-center gap-1.5 shadow-sm">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Current Role
                      </span>
                    )}

                    <span className="px-3 py-1 rounded-full bg-chocolate-700/80 text-cream/90 text-xs font-mono border border-cream/10 flex items-center gap-1.5">
                      <Calendar className="w-3 h-3 text-burnt" />
                      {exp.period}
                    </span>

                    <span className="px-2.5 py-1 rounded-full bg-burnt/15 text-burnt text-xs font-mono font-semibold border border-burnt/30">
                      {exp.type}
                    </span>
                  </div>
                </div>

                {/* Location */}
                <div className="flex items-center space-x-1.5 text-xs font-mono text-cream/60 mb-4">
                  <MapPin className="w-3.5 h-3.5 text-burnt" />
                  <span>{exp.location}</span>
                </div>

                {/* Summary Description */}
                <p className="text-sm sm:text-base text-cream/80 leading-relaxed mb-6">
                  {exp.description}
                </p>

                {/* Key Achievements Bullet Points */}
                <div className="space-y-2.5 mb-6">
                  <span className="text-xs font-mono uppercase tracking-wider text-burnt font-semibold block mb-2">
                    {exp.focusHeader || "Key Contributions & Responsibilities:"}
                  </span>
                  {(exp.achievements || []).map((ach, i) => (
                    <div key={i} className="flex items-start space-x-2.5 text-xs sm:text-sm text-cream/80">
                      <CheckCircle2 className="w-4 h-4 text-burnt mt-0.5 flex-shrink-0" />
                      <span className="leading-relaxed">{ach}</span>
                    </div>
                  ))}
                </div>

                {/* Tech Badges */}
                <div className="pt-4 border-t border-cream/10 flex flex-wrap gap-2">
                  {(exp.technologies || []).map((tech, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 text-xs font-mono rounded-lg bg-chocolate-700/50 text-cream/90 border border-cream/10"
                    >
                      {tech}
                    </span>
                  ))}
                </div>

              </div>
            </motion.div>
          ))}
          {isPreview && experienceData.length === 0 && <p className="py-8 text-sm text-cream/50">No experience records in this draft.</p>}

        </div>

      </div>
    </section>
  );
};

export default Experience;
