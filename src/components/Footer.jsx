import React from 'react';
import { ArrowUp, Github, Linkedin, Twitter, Code2 } from 'lucide-react';
import { usePortfolioData } from '../data/PortfolioDataContext';

export const Footer = () => {
  const { personalInfo, navLinks, footer, isPreview, isPublishedContent } = usePortfolioData();
  const socialLinks = footer.socialLinks || personalInfo.socialLinks || {};
  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  const scrollTo = (href) => {
    const id = href.replace('#', '');
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <footer className="relative bg-chocolate-950 text-cream border-t border-cream/10 pt-16 pb-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <div className="max-w-7xl mx-auto">
        
        {/* Top Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-cream/10 items-start">
          
          {/* Brand & Monogram column */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center space-x-3">
              {/* Monogram Badge */}
              <div className="w-10 h-10 rounded-xl bg-chocolate-900 border border-burnt/50 flex items-center justify-center font-extrabold text-cream text-lg shadow-md">
                N<span className="text-burnt">S</span>
              </div>
              <span className="text-xl font-bold tracking-tight text-cream">
                {personalInfo.name}
              </span>
            </div>

            <p className="text-sm text-cream/70 max-w-sm leading-relaxed">
              {isPublishedContent ? (footer.summary ?? '') : isPreview ? (footer.summary || '') : (footer.summary || 'Passionate MERN Stack Developer building scalable applications, creating intuitive user experiences, and turning ideas into practical digital solutions.')}
            </p>

            <div className="flex items-center space-x-2 text-xs font-mono text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{isPublishedContent ? (footer.availability ?? '') : isPreview ? (footer.availability || '') : (footer.availability || 'Available for New Roles & Select Projects')}</span>
            </div>
          </div>

          {/* Quick Navigation Links */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="text-xs font-mono uppercase tracking-wider text-burnt font-semibold">
              Navigation
            </h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {navLinks.map((link) => (
                <a
                  key={link.name}
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollTo(link.href);
                  }}
                  className="text-cream/70 hover:text-burnt transition-colors"
                >
                  {link.name}
                </a>
              ))}
            </div>
          </div>

          {/* Socials & Connect */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-mono uppercase tracking-wider text-burnt font-semibold">
              Connect
            </h4>
            <div className="flex space-x-3">
              <a
                href={socialLinks.github || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-xl bg-chocolate-900 border border-cream/10 hover:border-burnt hover:bg-burnt flex items-center justify-center text-cream/80 hover:text-cream transition-all duration-200"
                aria-label="GitHub"
              >
                <Github className="w-4 h-4" />
              </a>
              <a
                href={socialLinks.linkedin || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-xl bg-chocolate-900 border border-cream/10 hover:border-burnt hover:bg-burnt flex items-center justify-center text-cream/80 hover:text-cream transition-all duration-200"
                aria-label="LinkedIn"
              >
                <Linkedin className="w-4 h-4" />
              </a>
              <a
                href={socialLinks.twitter || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-xl bg-chocolate-900 border border-cream/10 hover:border-burnt hover:bg-burnt flex items-center justify-center text-cream/80 hover:text-cream transition-all duration-200"
                aria-label="Twitter"
              >
                <Twitter className="w-4 h-4" />
              </a>
              <a
                href={socialLinks.leetcode || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-xl bg-chocolate-900 border border-cream/10 hover:border-burnt hover:bg-burnt flex items-center justify-center text-cream/80 hover:text-cream transition-all duration-200"
                aria-label="LeetCode"
              >
                <Code2 className="w-4 h-4" />
              </a>
            </div>

            <p className="text-xs text-cream/50 pt-2 font-mono">
              Location: {personalInfo.location || ''}
            </p>
          </div>

        </div>

        {/* Bottom Bar: Copyright & Back to Top */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-cream/60">
          <p>
            {isPublishedContent ? (footer.copyrightText ?? '') : (footer.copyrightText || `© ${new Date().getFullYear()} ${personalInfo.name || ''}. All rights reserved.`)}
          </p>
 
          <button
            onClick={scrollToTop}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-chocolate-900 border border-cream/10 hover:border-burnt text-cream/80 hover:text-cream hover:bg-chocolate-800 transition-colors"
          >
            <span>Back to top</span>
            <ArrowUp className="w-3.5 h-3.5 text-burnt" />
          </button>
        </div>

      </div>
    </footer>
  );
};

export default Footer;
