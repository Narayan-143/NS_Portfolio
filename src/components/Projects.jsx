import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ExternalLink, 
  Github, 
  Layers, 
  Sparkles, 
  FolderGit2, 
  CheckCircle,
  Eye,
  X,
  Smartphone,
  ArrowRight,
  ShoppingBag,
  Bot,
  Briefcase
} from 'lucide-react';
import { usePortfolioData } from '../data/PortfolioDataContext';

const projectThumbnails = {
  'mini-crm-ai': '/projects/crm.png',
  'mykit-food-commerce': '/projects/mykit.png',
  'agrisphere-smart-agri': '/projects/agrisphere.png',
};

export const Projects = () => {
  const { projectsData, isPreview, isPublishedContent, contentText } = usePortfolioData();
  const [selectedProject, setSelectedProject] = useState(null);

  // Helper to get thumbnail image (bundled asset or public path fallback)
  const getProjectThumbnail = (project) => {
    if (!project) return null;
    return (project.image || (!isPreview && !isPublishedContent ? projectThumbnails[project.id] : null)) || null;
  };

  // Helper to get visual icon per project
  const getProjectIcon = (id) => {
    switch (id) {
      case 'mini-crm-ai':
        return <Bot className="w-7 h-7" />;
      case 'mykit-food-commerce':
        return <ShoppingBag className="w-7 h-7" />;
      case 'agrisphere-smart-agri':
        return <Sparkles className="w-7 h-7" />;
      case 'e-attendance-system':
        return <Smartphone className="w-7 h-7" />;
      case 'erp-system-enterprise':
        return <Briefcase className="w-7 h-7" />;
      default:
        return <Layers className="w-7 h-7" />;
    }
  };

  return (
    <section 
      id="projects" 
      className="relative pb-20 sm:pb-28 pt-10 sm:pt-24 -mt-12 px-4 sm:px-6 lg:px-8 bg-chocolate-900 bg-grid-pattern overflow-hidden text-cream"
    >
      {/* Background ambient lighting */}
      <div className="absolute top-1/3 right-10 w-96 h-96 bg-burnt/10 rounded-full blur-[130px] pointer-events-none -z-10" />
      <div className="absolute bottom-20 left-10 w-80 h-80 bg-chocolate-600/15 rounded-full blur-[100px] pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-14">
          <motion.div 
            className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-chocolate-800/80 border border-burnt/40 text-cream text-xs sm:text-sm font-mono tracking-wider uppercase mb-4 shadow-sm"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <FolderGit2 className="w-3.5 h-3.5 text-burnt" />
            <span>{contentText('projectsEyebrow', 'Featured Works & Systems')}</span>
          </motion.div>

          <motion.h2 
            className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1, duration: 0.5 }}
          >
            {contentText('projectsHeading', <>Crafted with <span className="text-burnt">Code & Purpose</span></>)}
          </motion.h2>

          <motion.p 
            className="text-base sm:text-lg text-cream/70 font-light"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2, duration: 0.5 }}
          >
            {contentText('projectsDescription', 'Production web applications, AI-assisted platforms, and end-to-end enterprise systems built with modern architecture.')}
          </motion.p>
        </div>

        {/* Projects Grid: 3-column responsive layout on large screens */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {projectsData.map((project, index) => {
            const thumbUrl = getProjectThumbnail(project);

            return (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.08, duration: 0.4 }}
                className="group rounded-3xl bg-chocolate-800/60 border border-cream/10 hover:border-burnt/50 transition-all duration-300 flex flex-col justify-between overflow-hidden shadow-xl hover:shadow-2xl hover:shadow-burnt/10 hover:-translate-y-1.5"
              >
                {/* Project Header Mockup / Thumbnail Image */}
                <div className="relative aspect-[16/10] bg-gradient-to-br from-chocolate-700 via-chocolate-800 to-chocolate-950 p-5 sm:p-6 flex flex-col justify-between border-b border-cream/10 overflow-hidden">
                  
                  {thumbUrl ? (
                    <>
                      {/* Custom Thumbnail Image */}
                      <img
                        src={thumbUrl}
                        alt={project.title}
                        className="absolute inset-0 w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                      {/* Gradient overlay for contrast and legibility */}
                      <div className="absolute inset-0 bg-gradient-to-t from-chocolate-950/70 via-chocolate-950/20 to-chocolate-950/40 pointer-events-none" />
                    </>
                  ) : (
                    <>
                      {/* Subtle code pattern overlay for fallback */}
                      <div className="absolute inset-0 bg-grid-pattern opacity-30 pointer-events-none" />

                      {/* Stylized Project Center Graphic for projects without thumbnails */}
                      <div className="relative z-10 my-auto text-center px-4">
                        <div className="inline-flex p-3 rounded-2xl bg-burnt/15 border border-burnt/30 text-burnt mb-2 group-hover:scale-110 group-hover:bg-burnt/25 transition-all">
                          {getProjectIcon(project.id)}
                        </div>
                        <h4 className="text-base font-bold text-cream group-hover:text-burnt transition-colors line-clamp-1">
                          {(project.title || 'Project').split('–')[0].trim()}
                        </h4>
                        <p className="text-[11px] font-mono text-cream/50 mt-0.5">
                          {project.subtitle ? "Internship Enterprise Build" : "Institutional Architecture"}
                        </p>
                      </div>
                    </>
                  )}

                  

                  {/* Quick Action Overlay on Hover */}
                  <div className="absolute inset-0 bg-chocolate-950/85 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center space-x-3 z-20">
                    <button
                      onClick={() => setSelectedProject(project)}
                      className="p-3 rounded-xl bg-burnt text-cream hover:bg-burnt-600 transition-colors shadow-lg flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                      title="View Details"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Details</span>
                    </button>

                    {project.githubUrl && (
                      <a
                        href={project.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 rounded-xl bg-chocolate-800 text-cream hover:bg-chocolate-700 transition-colors border border-cream/20 shadow-lg cursor-pointer"
                        title="Source Code"
                        aria-label="GitHub Repository"
                      >
                        <Github className="w-4 h-4" />
                      </a>
                    )}

                    {project.liveUrl && (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 rounded-xl bg-chocolate-800 text-cream hover:bg-chocolate-700 transition-colors border border-cream/20 shadow-lg cursor-pointer"
                        title="Live Demo"
                        aria-label="Live Demo Link"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-cream mb-2 group-hover:text-burnt-300 transition-colors line-clamp-2">
                      {project.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-cream/70 leading-relaxed mb-4 line-clamp-3">
                      {project.description}
                    </p>
                  </div>

                  <div>
                    {/* Tech Badges */}
                    <div className="flex flex-wrap items-center gap-1.5 mb-5">
                      {(project.cardTechPills || []).map((tech, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 text-[11px] font-mono rounded-lg bg-chocolate-700/60 text-cream/90 border border-cream/10"
                        >
                          {tech}
                        </span>
                      ))}
                      {project.cardTechRemaining && (
                        <span className="px-2 py-1 text-[11px] font-mono rounded-lg bg-burnt/15 text-burnt border border-burnt/30 font-semibold">
                          {project.cardTechRemaining}
                        </span>
                      )}
                    </div>

                    {/* Bottom Links */}
                    <div className="pt-4 border-t border-cream/10 flex items-center justify-between">
                      <button
                        onClick={() => setSelectedProject(project)}
                        className="text-xs font-semibold text-burnt hover:text-burnt-300 transition-colors flex items-center space-x-1.5 group/btn cursor-pointer"
                      >
                        <span>Architecture & Features</span>
                        <ArrowRight className="w-3.5 h-3.5 transform group-hover/btn:translate-x-1 transition-transform" />
                      </button>

                      <div className="flex items-center space-x-2">
                        {project.githubUrl && (
                          <a
                            href={project.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg text-cream/60 hover:text-cream hover:bg-chocolate-700/50 transition-colors"
                            aria-label="GitHub Repository"
                            title="GitHub Repository"
                          >
                            <Github className="w-4 h-4" />
                          </a>
                        )}
                        {project.liveUrl && (
                          <a
                            href={project.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg text-cream/60 hover:text-cream hover:bg-chocolate-700/50 transition-colors"
                            aria-label="Live Project Link"
                            title="Live Project Link"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                        {!project.githubUrl && !project.liveUrl && (
                          <span className="text-[11px] font-mono text-cream/50 bg-chocolate-700/40 px-2.5 py-1 rounded-md border border-cream/5">
                            {project.id === 'erp-system-enterprise' ? 'Internship System' : 'Institutional System'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
          {isPreview && projectsData.length === 0 && <p className="py-8 text-sm text-cream/50">No projects in this draft.</p>}
        </div>

      </div>

      {/* Project Detail Modal */}
      <AnimatePresence>
        {selectedProject && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedProject(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-chocolate-900 border border-burnt/40 rounded-3xl p-6 sm:p-8 shadow-2xl z-10 max-h-[90vh] overflow-y-auto text-cream custom-scrollbar"
            >
              <button
                onClick={() => setSelectedProject(null)}
                className="absolute top-5 right-5 p-2 rounded-xl bg-chocolate-800 text-cream/70 hover:text-cream hover:bg-chocolate-700 transition-colors cursor-pointer z-20"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Modal Visual Thumbnail Preview if available */}
              {getProjectThumbnail(selectedProject) && (
                <div className="relative w-full aspect-[16/8] sm:aspect-[21/9] rounded-2xl overflow-hidden mb-5 border border-cream/10 shadow-lg bg-chocolate-950">
                  <img
                    src={getProjectThumbnail(selectedProject)}
                    alt={selectedProject.title}
                    className="w-full h-full object-cover object-top"
                    onError={(e) => {
                      e.currentTarget.parentElement.style.display = 'none';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-chocolate-900/90 via-transparent to-transparent pointer-events-none" />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="inline-block px-3.5 py-1 rounded-full bg-burnt/20 text-burnt text-xs font-mono font-semibold border border-burnt/40">
                  {selectedProject.badge}
                </span>
                {selectedProject.subtitle && (
                  <span className="inline-block px-3 py-1 rounded-full bg-chocolate-800/90 text-cream/70 text-xs font-mono border border-cream/10">
                    {selectedProject.subtitle}
                  </span>
                )}
              </div>

              <h3 className="text-2xl sm:text-3xl font-extrabold text-cream mt-2 mb-3">
                {selectedProject.title}
              </h3>

              <div className="p-4 rounded-2xl bg-chocolate-800/60 border border-cream/10 mb-6">
                <p className="text-xs sm:text-sm text-cream/80 leading-relaxed">
                  {selectedProject.modalOverview || selectedProject.description}
                </p>
              </div>

              {/* Key Features */}
              <div className="mb-6">
                <h4 className="text-xs sm:text-sm font-bold uppercase tracking-wider font-mono text-burnt mb-3 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-burnt" />
                  <span>Key Architectural Features</span>
                </h4>
                <ul className="space-y-2.5">
                  {(selectedProject.features || []).map((feat, i) => (
                    <li key={i} className="flex items-start space-x-2.5 text-xs sm:text-sm text-cream/80">
                      <span className="w-1.5 h-1.5 rounded-full bg-burnt mt-2 flex-shrink-0" />
                      <span className="leading-relaxed">{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Technologies */}
              <div className="mb-8">
                <h4 className="text-xs sm:text-sm font-bold uppercase tracking-wider font-mono text-cream/60 mb-3">
                  Technologies Utilized
                </h4>
                <div className="flex flex-wrap gap-2">
                  {(selectedProject.technologies || []).map((tech, i) => (
                    <span
                      key={i}
                      className="px-3 py-1 text-xs font-mono rounded-lg bg-chocolate-800 text-burnt border border-burnt/30"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              {/* CTAs */}
              <div className="flex flex-wrap items-center gap-4 pt-5 border-t border-cream/10">
                {selectedProject.liveUrl && (
                  <a
                    href={selectedProject.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-burnt hover:bg-burnt-600 text-cream font-semibold text-sm transition-colors shadow-md"
                  >
                    <span>Launch Live Project</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}

                {selectedProject.githubUrl && (
                  <a
                    href={selectedProject.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-chocolate-800 hover:bg-chocolate-700 text-cream font-semibold text-sm border border-cream/20 transition-colors"
                  >
                    <Github className="w-4 h-4" />
                    <span>View Repository</span>
                  </a>
                )}

                {!selectedProject.liveUrl && !selectedProject.githubUrl && (
                  <div className="flex items-center gap-2 text-xs font-mono text-cream/70 bg-chocolate-800/80 px-4 py-2.5 rounded-xl border border-cream/10">
                    {selectedProject.id === 'erp-system-enterprise' ? (
                      <>
                        <Briefcase className="w-4 h-4 text-burnt" />
                        <span>Enterprise Internship Application (Proprietary / Internal)</span>
                      </>
                    ) : (
                      <>
                        <Smartphone className="w-4 h-4 text-burnt" />
                        <span>Academic / Institutional Android System (Internal Release)</span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default Projects;
