import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Menu, X } from 'lucide-react';
import { usePortfolioData } from '../data/PortfolioDataContext';

export const Navbar = () => {
  const { personalInfo, navLinks, isPreview } = usePortfolioData();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 30) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }

      // Track active section only on home page
      if (location.pathname === '/') {
        const sections = navLinks.map(link => link.href.replace('#', ''));
        const scrollPosition = window.scrollY + 200;

        for (let i = sections.length - 1; i >= 0; i--) {
          const sectionEl = document.getElementById(sections[i]);
          if (sectionEl) {
            const top = sectionEl.offsetTop;
            if (scrollPosition >= top) {
              setActiveSection(sections[i]);
              break;
            }
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [location.pathname]);

  const scrollToSection = (e, href) => {
    if (location.pathname !== '/') {
      return;
    }

    if (href.startsWith('#')) {
      e.preventDefault();
      const targetId = href.replace('#', '');
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        setActiveSection(targetId);
        setMobileMenuOpen(false);
      }
    }
  };

  return (
    <header
      className={`fixed ${isPreview ? 'top-12' : 'top-0'} left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'py-3 bg-chocolate-900/90 backdrop-blur-md shadow-lg shadow-black/30 border-b border-cream/10'
          : 'py-5 bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          
          {/* Left Side: Stylish NS Monogram Logo + Narayan Sahu Branding */}
          <Link
            to="/"
            onClick={(e) => scrollToSection(e, '#home')}
            className="group flex items-center space-x-3.5 focus:outline-none"
            aria-label="Narayan Sahu Portfolio Home"
          >
            {/* Monogram Badge */}
            <div className="relative w-11 h-11 rounded-xl bg-gradient-to-br from-chocolate-700 to-chocolate-950 p-[1.5px] shadow-md group-hover:scale-105 transition-transform duration-300">
              <div className="w-full h-full rounded-[10px] bg-chocolate-900 flex items-center justify-center border border-burnt/40 group-hover:border-burnt transition-colors">
                <span className="font-extrabold text-lg tracking-tight text-cream">
                  N<span className="text-burnt">S</span>
                </span>
              </div>
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-burnt rounded-full animate-ping opacity-75" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-burnt rounded-full" />
            </div>

            {/* Name & Title Branding */}
            <div className="flex flex-col lg:block sm:hidden block">
              <span className="text-lg font-bold tracking-tight text-cream group-hover:text-burnt-300 transition-colors">
                {personalInfo.name}
              </span>
              <span className="text-[11px] font-mono tracking-wider text-cream/60 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
                {personalInfo.role}
              </span>
            </div>
          </Link>

          {/* Center Navigation Links - Desktop */}
          <nav className="hidden md:flex items-center space-x-1 lg:space-x-2 bg-chocolate-800/60 p-1.5 rounded-full border border-cream/10 backdrop-blur-sm shadow-inner">
            {navLinks.map((link) => {
              const sectionId = link.href.replace('#', '');
              const isActive = activeSection === sectionId && location.pathname === '/';
              return (
                <a
                  key={link.name}
                  href={link.href}
                  onClick={(e) => scrollToSection(e, link.href)}
                  className={`relative px-4 py-1.5 text-sm font-medium rounded-full transition-all duration-200 ${
                    isActive
                      ? 'text-cream font-semibold'
                      : 'text-cream/70 hover:text-cream hover:bg-chocolate-700/50'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="navPill"
                      className="absolute inset-0 bg-burnt rounded-full shadow-sm -z-10"
                      transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                    />
                  )}
                  {link.name}
                </a>
              );
            })}
          </nav>

          {/* Right Side: Admin Panel Button at extreme right */}
          <div className="hidden md:flex items-center">
            <Link
              to="/admin"
              className="inline-flex items-center space-x-2 px-4 py-2 text-sm font-semibold text-burnt border-2 border-burnt rounded-xl hover:bg-burnt hover:text-cream transition-all duration-300 shadow-sm hover:shadow-burnt/20 hover:scale-[1.02] active:scale-95"
            >
              <Shield className="w-4 h-4 text-burnt group-hover:text-cream transition-colors" />
              <span>Admin Panel</span>
            </Link>
          </div>

          {/* Mobile Hamburger Button */}
          <div className="flex md:hidden items-center space-x-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-cream/80 hover:text-cream hover:bg-chocolate-800 border border-cream/10 transition-colors focus:outline-none"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="md:hidden bg-chocolate-900/95 backdrop-blur-xl border-b border-cream/15 px-4 pt-3 pb-6 mt-3 shadow-2xl"
          >
            <div className="flex flex-col space-y-2">
              {navLinks.map((link) => {
                const sectionId = link.href.replace('#', '');
                const isActive = activeSection === sectionId && location.pathname === '/';
                return (
                  <a
                    key={link.name}
                    href={link.href}
                    onClick={(e) => scrollToSection(e, link.href)}
                    className={`px-4 py-2.5 rounded-xl text-base font-medium transition-colors ${
                      isActive
                        ? 'bg-burnt text-cream font-semibold'
                        : 'text-cream/80 hover:bg-chocolate-800 hover:text-cream'
                    }`}
                  >
                    {link.name}
                  </a>
                );
              })}

              {/* Mobile Admin Button */}
              <div className="pt-3 border-t border-cream/10 mt-2">
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full flex items-center justify-center space-x-2 px-4 py-3 text-sm font-semibold text-burnt border-2 border-burnt rounded-xl hover:bg-burnt hover:text-cream transition-all"
                >
                  <Shield className="w-4 h-4" />
                  <span>Admin Panel</span>
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
