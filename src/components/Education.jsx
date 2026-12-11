import React from 'react';
import { motion } from 'framer-motion';
import { 
  GraduationCap, 
  Award, 
  Calendar, 
  ExternalLink,
  BookOpen,
  ShieldCheck,
  Sparkles,
  Building2,
  CheckCircle2
} from 'lucide-react';
import { usePortfolioData } from '../data/PortfolioDataContext';

export const Education = () => {
  const { educationData, certificationsData, isPreview, isPublishedContent, contentText } = usePortfolioData();
  // Helper to distinguish issuer badge styling
  const getIssuerBadge = (issuer) => {
    if ((issuer || '').includes('IBM')) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-chocolate/10 border border-chocolate/20 text-chocolate-900 text-[11px] font-mono font-semibold shadow-sm">
          <Sparkles className="w-3 h-3 text-burnt-600" />
          <span>IBM SkillsBuild</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 text-[11px] font-mono border border-emerald-400 font-semibold shadow-sm">
        <ShieldCheck className="w-3 h-3 text-emerald-400" />
        <span>Cisco Networking Academy</span>
      </span>
    );
  };

  return (
    <section 
      id="education" 
      className="relative pb-10 sm:pb-12 pt-20 sm:pt-24 -mt-16 px-4 sm:px-6 lg:px-8 bg-cream text-chocolate-900 bg-grid-pattern-cream overflow-hidden"
    >
      {/* Background radial ambient glow */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-burnt/10 rounded-full blur-[140px] pointer-events-none -z-10" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-chocolate-600/15 rounded-full blur-[140px] pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto space-y-16 sm:space-y-20">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto">
          <motion.div 
            className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-chocolate-800/80 border border-burnt/40 text-cream text-xs sm:text-sm font-mono tracking-wider uppercase mb-4 shadow-sm"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <GraduationCap className="w-3.5 h-3.5 text-burnt" />
            <span>Academic & Professional Credentials</span>
          </motion.div>

          <motion.h2 
            className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1, duration: 0.5 }}
          >
            {contentText('educationHeading', <>Education & <span className="text-burnt">Certifications</span></>)}
          </motion.h2>

          <motion.p 
            className="text-base sm:text-lg text-chocolate-900 font-light"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2, duration: 0.5 }}
          >
            {contentText('educationDescription', 'Engineering foundations in Computer Science & IT, reinforced by verified industry credentials in AI prompt engineering, full-stack systems, and Cisco enterprise networking.')}
          </motion.p>
        </div>

        {/* ======================================================== */}
        {/* BLOCK 1: FORMAL EDUCATION (2 Academic Degree Cards)     */}
        {/* ======================================================== */}
        <div>
          <div className="flex items-center justify-between pb-4 mb-8 border-b border-cream/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-burnt/15 border border-burnt/30 flex items-center justify-center text-burnt shadow-sm">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl sm:text-2xl font-bold text-chocolate-900 ">
                  Formal Education
                </h3>
                <p className="text-xs font-mono text-chocolate-900/50 mt-0.5">
                  Academic Degrees & Technical Institutions
                </p>
              </div>
            </div>

            <span className="hidden sm:inline-block px-3 py-1 rounded-full bg-chocolate/10 border border-chocolate/20 text-chocolate-900 text-xs sm:text-sm font-mono">
              {isPreview || isPublishedContent ? `${educationData.length} Education Records` : '2 Degrees Completed & Pursuing'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            {educationData.map((edu, idx) => (
              <motion.div
                key={edu.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1, duration: 0.5 }}
                className="p-6 sm:p-8 rounded-3xl bg-white/75 border border-chocolate/10 hover:border-burnt/40 shadow-sm backdrop-blur-sm transition-all duration-300 shadow-xl hover:shadow-2xl hover:shadow-burnt/10 hover:-translate-y-1.5 flex flex-col justify-between group"
              >
                <div>
                  {/* Top Bar: Icon + Date + Status */}
                  <div className="flex items-center justify-between gap-2 mb-5">
                    <div className="flex items-center gap-2">
                      <span className="p-2 rounded-xl bg-chocolate/10 border border-chocolate/20 text-burnt">
                        <Building2 className="w-4 h-4" />
                      </span>
                      <span className="px-3 py-1 rounded-full bg-chocolate/10 border border-chocolate/20 text-chocolate-900 text-xs sm:text-sm font-mono flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-burnt" />
                        {edu.period}
                      </span>
                    </div>

                    {edu.isCurrent ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-xs font-mono font-semibold border border-emerald-500/30 shadow-sm">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        {edu.grade}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-burnt/15 text-burnt text-xs font-mono font-semibold border border-burnt/30 shadow-sm">
                        <CheckCircle2 className="w-3 h-3 text-burnt" />
                        {edu.grade}
                      </span>
                    )}
                  </div>

                  {/* Degree Title */}
                  <h4 className="text-xl sm:text-2xl font-bold text-black/70 hover:text-black group-hover:chocolate/100 transition-colors leading-snug mb-2">
                    {edu.degree} in {edu.field}
                  </h4>

                  {/* Institution */}
                  <p className="text-sm sm:text-base text-chocolate/80 font-medium mb-1">
                    {edu.institution}
                  </p>

                  {/* University / Board Affiliation */}
                  <p className="text-xs text-chocolate/80 font-mono">
                    {edu.affiliation}
                  </p>
                </div>

                {/* Subtle card bottom accent */}
                <div className="mt-6 pt-4 border-t border-cream/10 flex items-center justify-between text-xs font-mono text-burnt">
                  <span>{edu.location}</span>
                  <span className="text-burnt/80">Verified Academic Record</span>
                </div>
              </motion.div>
            ))}
            {isPreview && educationData.length === 0 && <p className="py-5 text-sm text-chocolate-700/60">No education records in this draft.</p>}
          </div>
        </div>

        {/* ======================================================== */}
        {/* BLOCK 2: VERIFIED CERTIFICATIONS (3-Column Grid)        */}
        {/* ======================================================== */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-8 border-b border-cream/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-burnt/15 border border-burnt/30 flex items-center justify-center text-burnt shadow-sm">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl sm:text-2xl font-bold text-chocolate-900">
                  Verified Certifications
                </h3>
                <p className="text-xs font-mono text-chocolate-900/50 mt-0.5">
                  Industry Credentials with Digital Credly Verification
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-chocolate/10 border border-chocolate/20 text-chocolate-900 text-xs font-mono">
                {isPreview || isPublishedContent ? `IBM SkillsBuild (${certificationsData.filter((cert) => /IBM/i.test(cert.issuer || '')).length})` : 'IBM SkillsBuild (2)'}
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-mono border border-emerald-400">
                {isPreview || isPublishedContent ? `Cisco Academy (${certificationsData.filter((cert) => /Cisco/i.test(cert.issuer || '')).length})` : 'Cisco Academy (4)'}
              </span>
            </div>
          </div>

          {/* 3-Column Uniform Height Grid (3x2 layout on desktop) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {certificationsData.map((cert, idx) => (
              <motion.div
                key={cert.id}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.07, duration: 0.4 }}
                className="p-6 rounded-3xl bg-white/90 border border-cream/10 hover:border-burnt/50 transition-all duration-300 shadow-xl hover:shadow-2xl hover:shadow-burnt/10 hover:-translate-y-1.5 flex flex-col justify-between group h-full"
              >
                <div>
                  {/* Issuer Badge & Issue Date Header */}
                  <div className="flex items-center justify-between gap-2 mb-4">
                    {getIssuerBadge(cert.issuer)}

                    <span className="text-[11px] font-mono text-burnt flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-burnt" />
                      {cert.date}
                    </span>
                  </div>

                  {/* Title */}
                  <h4 className="text-base sm:text-lg font-bold text-chocolate-900 group-hover:text-burnt-500 transition-colors leading-snug mb-3">
                    {cert.title}
                  </h4>

                  {/* Description with clean clamping */}
                  <p className="text-xs sm:text-sm text-chocolate-700 leading-relaxed line-clamp-3 mb-6">
                    {cert.description}
                  </p>
                </div>

                {/* Interactive Credly Verification Footer */}
                <div className="pt-4 border-t border-cream/10">
                  <a
                    href={cert.credentialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 rounded-xl bg-chocolate-800/80 hover:bg-burnt text-cream/90 hover:text-cream text-xs font-mono font-semibold border border-cream/10 hover:border-burnt transition-all duration-200 flex items-center justify-between shadow-sm group/btn cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Award className="w-3.5 h-3.5 text-burnt group-hover/btn:text-cream transition-colors" />
                      <span>Verify on Credly</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-[11px] text-cream/60 group-hover/btn:text-cream transition-colors">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      <ExternalLink className="w-3.5 h-3.5 transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform" />
                    </span>
                  </a>
                </div>
              </motion.div>
            ))}
            {isPreview && certificationsData.length === 0 && <p className="py-5 text-sm text-chocolate-700/60">No certifications in this draft.</p>}
          </div>
        </div>

      </div>
    </section>
  );
};

export default Education;
