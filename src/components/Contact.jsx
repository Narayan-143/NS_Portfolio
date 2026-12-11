
import React, { useState } from 'react';
import emailjs from '@emailjs/browser';
import { motion } from 'framer-motion';
import {
  Mail,
  Phone,
  MapPin,
  Send,
  CheckCircle2,
  Github,
  Linkedin,
  Code2,
  MessageSquare,
  AlertCircle
} from 'lucide-react';
import { usePortfolioData } from '../data/PortfolioDataContext';

export const Contact = () => {
  const { personalInfo, contact, isPreview, contentText } = usePortfolioData();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });

  const [formStatus, setFormStatus] = useState('idle');
  const [feedbackMessage, setFeedbackMessage] = useState('');

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formStatus === 'submitting') return;

    // Validate all fields
    if (
      !formData.name.trim() ||
      !formData.email.trim() ||
      !formData.subject.trim() ||
      !formData.message.trim()
    ) {
      setFormStatus('error');
      setFeedbackMessage('Please fill in all required fields.');
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(formData.email.trim())) {
      setFormStatus('error');
      setFeedbackMessage('Please enter a valid email address.');
      return;
    }

    setFormStatus('submitting');
    setFeedbackMessage('');

    try {
      const templateParams = {
        user_name: formData.name.trim(),
        user_email: formData.email.trim(),
        subject: formData.subject.trim(),
        message: formData.message.trim()
      };

      await emailjs.send(
        import.meta.env.VITE_EMAILJS_SERVICE_ID,
        import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
        templateParams,
        {
          publicKey: import.meta.env.VITE_EMAILJS_PUBLIC_KEY
        }
      );

      setFormStatus('success');
      setFeedbackMessage(
        `Thank you, ${formData.name.trim()}! Your message has been sent successfully. I will get back to you shortly.`
      );

      // Clear form only after successful email delivery
      setFormData({
        name: '',
        email: '',
        subject: '',
        message: ''
      });

      // Clear success message after 6 seconds
      setTimeout(() => {
        setFormStatus('idle');
        setFeedbackMessage('');
      }, 6000);

    } catch (error) {
      console.error('EmailJS Error:', error);

      setFormStatus('error');
      setFeedbackMessage(
        'Unable to send your message right now. Please try again later.'
      );

    }
  };

  return (
    <section
      id="contact"
      className="relative py-20 sm:py-24 -mt-12 px-4 sm:px-6 lg:px-8 bg-chocolate-900 bg-grid-pattern text-cream overflow-hidden"
    >
      {/* Background glow atmosphere */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-burnt/10 rounded-full blur-[160px] pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto">

        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <motion.div
            className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-chocolate-800/80 border border-burnt/40 text-cream text-xs sm:text-sm font-mono tracking-wider uppercase mb-4"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <MessageSquare className="w-3.5 h-3.5 text-burnt" />
            <span>Get in Touch</span>
          </motion.div>

          <motion.h2
            className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1, duration: 0.5 }}
          >
            {contentText('contactHeading', <>Let’s Build Something <span className="text-burnt">Remarkable</span></>)}
          </motion.h2>

          <motion.p
            className="text-base sm:text-lg text-cream/70 font-light"
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2, duration: 0.5 }}
          >
            {contentText('contactDescription', 'Have a project in mind, looking for a full-stack engineer, or simply want to connect? My inbox is always open.')}
          </motion.p>
        </div>

        {/* Two-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">

          {/* LEFT: Contact Information */}
          <motion.div
            className="lg:col-span-5 space-y-6"
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <div className="p-8 rounded-3xl bg-chocolate-800/60 border border-cream/10 shadow-xl backdrop-blur-sm space-y-6">

              <h3 className="text-xl sm:text-2xl font-bold text-cream">
                Contact Information
              </h3>

              <p className="text-sm text-cream/70 leading-relaxed">
                Feel free to reach out directly through any of these communication channels or the form.
              </p>

              {/* Contact Details */}
              <div className="space-y-4">

                {/* Email */}
                <a
                  href={`mailto:${personalInfo.email}`}
                  className="flex items-center space-x-4 p-3.5 rounded-2xl bg-chocolate-900/60 border border-cream/5 hover:border-burnt/40 transition-all duration-200 group"
                >
                  <div className="w-11 h-11 rounded-xl bg-burnt/15 border border-burnt/30 flex items-center justify-center text-burnt group-hover:scale-105 transition-transform flex-shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-mono text-cream/50 uppercase block">Email Address</span>
                    <span className="text-sm font-semibold text-cream group-hover:text-burnt-300 transition-colors">
                      {personalInfo.email}
                    </span>
                  </div>
                </a>

                {/* Phone */}
                <a
                  href={`tel:${(personalInfo.phone || '').replace(/\s+/g, '')}`}
                  className="flex items-center space-x-4 p-3.5 rounded-2xl bg-chocolate-900/60 border border-cream/5 hover:border-burnt/40 transition-all duration-200 group"
                >
                  <div className="w-11 h-11 rounded-xl bg-burnt/15 border border-burnt/30 flex items-center justify-center text-burnt group-hover:scale-105 transition-transform flex-shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-mono text-cream/50 uppercase block">Phone / WhatsApp</span>
                    <span className="text-sm font-semibold text-cream group-hover:text-burnt-300 transition-colors">
                      {personalInfo.phone}
                    </span>
                  </div>
                </a>

                {/* Location */}
                <div className="flex items-center space-x-4 p-3.5 rounded-2xl bg-chocolate-900/60 border border-cream/5">
                  <div className="w-11 h-11 rounded-xl bg-burnt/15 border border-burnt/30 flex items-center justify-center text-burnt flex-shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-mono text-cream/50 uppercase block">Location</span>
                    <span className="text-sm font-semibold text-cream">
                      {personalInfo.location}
                    </span>
                  </div>
                </div>

              </div>

              {/* Social Channels */}
              <div className="pt-4 border-t border-cream/10">
                <span className="text-xs font-mono uppercase tracking-wider text-cream/60 block mb-3">
                  Connect on Developer Networks
                </span>

                <div className="flex flex-wrap gap-2.5">
                  <a
                    href={personalInfo.socialLinks.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-chocolate-900/80 hover:bg-burnt text-cream/80 hover:text-cream text-xs font-mono border border-cream/10 transition-colors"
                  >
                    <Github className="w-4 h-4" />
                    <span>GitHub</span>
                  </a>

                  <a
                    href={personalInfo.socialLinks.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-chocolate-900/80 hover:bg-burnt text-cream/80 hover:text-cream text-xs font-mono border border-cream/10 transition-colors"
                  >
                    <Linkedin className="w-4 h-4" />
                    <span>LinkedIn</span>
                  </a>

                  <a
                    href={personalInfo.socialLinks.leetcode}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-chocolate-900/80 hover:bg-burnt text-cream/80 hover:text-cream text-xs font-mono border border-cream/10 transition-colors"
                  >
                    <Code2 className="w-4 h-4" />
                    <span>LeetCode</span>
                  </a>
                </div>
              </div>

            </div>
          </motion.div>

          {/* RIGHT: Contact Form */}
          <motion.div
            className="lg:col-span-7"
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <div className="p-6 sm:p-10 rounded-3xl bg-chocolate-800/60 border border-cream/10 shadow-2xl backdrop-blur-sm">

              <h3 className="text-xl sm:text-2xl font-bold text-cream mb-2">
                Send a Direct Message
              </h3>

              <p className="text-sm text-cream/70 mb-4">
                Drop your project requirements, job offer, or message below.
              </p>

              {/* Feedback Alert */}
              {feedbackMessage && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`p-4 rounded-2xl mb-6 flex items-start space-x-3 text-sm font-medium ${
                    formStatus === 'success'
                      ? 'bg-emerald-950/80 border border-emerald-500/50 text-emerald-300'
                      : 'bg-rose-950/80 border border-rose-500/50 text-rose-300'
                  }`}
                >
                  {formStatus === 'success' ? (
                    <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  )}
                  <span>{feedbackMessage}</span>
                </div>
              )}

              {isPreview ? <div className="rounded-2xl border border-amber-300/20 bg-amber-200/5 p-5 text-sm leading-relaxed text-cream/70">{contact.previewMessage || 'The contact form is disabled in preview mode. No message will be sent.'}</div> : <form onSubmit={handleSubmit} className="space-y-5">

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

                  {/* Name */}
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-cream/70 mb-2">
                      Your Full Name <span className="text-burnt">*</span>
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="e.g. Narayan Sahu"
                      maxLength={100}
                      autoComplete="name"
                      required
                      className="w-full px-4 py-3 rounded-xl bg-chocolate-900/90 border border-cream/15 text-cream placeholder-cream/30 focus:border-burnt focus:outline-none transition-colors text-sm"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-cream/70 mb-2">
                      Email Address <span className="text-burnt">*</span>
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="e.g. xyz@company.com"
                      maxLength={254}
                      autoComplete="email"
                      required
                      className="w-full px-4 py-3 rounded-xl bg-chocolate-900/90 border border-cream/15 text-cream placeholder-cream/30 focus:border-burnt focus:outline-none transition-colors text-sm"
                    />
                  </div>

                </div>

                {/* Subject */}
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-cream/70 mb-2">
                    Subject / Project Nature <span className="text-burnt">*</span>
                  </label>
                  <input
                    type="text"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    placeholder="e.g. Full-Stack Web Development Project / Job Inquiry"
                    maxLength={150}
                    required
                    className="w-full px-4 py-3 rounded-xl bg-chocolate-900/90 border border-cream/15 text-cream placeholder-cream/30 focus:border-burnt focus:outline-none transition-colors text-sm"
                  />
                </div>

                {/* Message */}
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-cream/70 mb-2">
                    Message Details <span className="text-burnt">*</span>
                  </label>
                  <textarea
                    name="message"
                    rows="5"
                    value={formData.message}
                    onChange={handleChange}
                    placeholder="Tell me about your project, timeline, scope, or questions..."
                    maxLength={5000}
                    required
                    className="w-full px-4 py-3 rounded-xl bg-chocolate-900/90 border border-cream/15 text-cream placeholder-cream/30 focus:border-burnt focus:outline-none transition-colors text-sm resize-none"
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={formStatus === 'submitting'}
                  className="w-full sm:w-auto inline-flex items-center justify-center space-x-2.5 px-8 py-3.5 rounded-xl bg-burnt hover:bg-burnt-600 disabled:opacity-50 disabled:cursor-not-allowed text-cream font-semibold text-sm sm:text-base shadow-lg shadow-burnt/25 hover:shadow-burnt/40 transition-all duration-300 active:scale-95 cursor-pointer"
                >
                  {formStatus === 'submitting' ? (
                    <>
                      <div className="w-4 h-4 border-2 border-cream border-t-transparent rounded-full animate-spin" />
                      <span>Sending Message...</span>
                    </>
                  ) : (
                    <>
                      <span>Send Message</span>
                      <Send className="w-4 h-4" />
                    </>
                  )}
                </button>

              </form>}
            </div>
          </motion.div>

        </div>
      </div>
    </section>
  );
};

export default Contact;
