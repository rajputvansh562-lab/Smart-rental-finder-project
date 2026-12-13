import { createFileRoute } from '@tanstack/react-router';
import React, { useState } from 'react';
import { Mail, MapPin, Phone, Send } from 'lucide-react';
import { useApp } from '@/context/AppContext';

function ContactSupportPage() {
  const { showToast, user } = useApp();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [topic, setTopic] = useState('Property Verification');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      name.trim().length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      message.trim().length < 10
    ) {
      showToast('Please enter your name, valid email, and message (min 10 chars).', 'error');
      return;
    }
    setSubmitted(true);
    showToast('Support ticket submitted! Our team will respond shortly.', 'success');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 space-y-5">
          <h1 className="text-3xl font-bold text-[#0F1E36] tracking-tight">
            Contact & Support
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Have a question about a listing, owner onboarding, or distance calculation? Reach out
            to our support desk.
          </p>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-sky-700 shrink-0 mt-1" />
              <div>
                <p className="font-semibold text-[#0F1E36]">Headquarters</p>
                <p className="text-slate-600">Zone II, MP Nagar, Bhopal, MP 462011</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-sky-700 shrink-0 mt-1" />
              <div>
                <p className="font-semibold text-[#0F1E36]">Support Email</p>
                <p className="text-slate-600">support@smartrentalfinder.in</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-sky-700 shrink-0 mt-1" />
              <div>
                <p className="font-semibold text-[#0F1E36]">Helpline (Sample)</p>
                <p className="text-slate-600 tabular-nums">+91 755 000 4100 (Mon–Sat, 9 AM–7 PM)</p>
              </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          {submitted ? (
            <div className="py-10 text-center space-y-3">
              <h2 className="text-xl font-bold text-[#0F1E36]">Message Received</h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Thank you, {name}. We’ve logged your inquiry regarding <strong>{topic}</strong>{' '}
                and will reply to {email}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setMessage('');
                }}
                className="px-4 py-2 text-xs font-semibold bg-[#0F1E36] text-white rounded-lg cursor-pointer"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-lg font-bold text-[#0F1E36]">Send a Support Message</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-field-1" className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input id="contact-field-1"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="contact-field-2" className="block text-xs font-semibold text-slate-700 mb-1">
                    Email *
                  </label>
                  <input id="contact-field-2"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="contact-field-3" className="block text-xs font-semibold text-slate-700 mb-1">Topic</label>
                <select id="contact-field-3"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Property Verification">Property Verification</option>
                  <option value="Owner Listing Support">Owner Listing Support</option>
                  <option value="AI Recommendation Feedback">AI Recommendation Feedback</option>
                  <option value="General Inquiry">General Inquiry</option>
                </select>
              </div>
              <div>
                <label htmlFor="contact-field-4" className="block text-xs font-semibold text-slate-700 mb-1">
                  Message *
                </label>
                <textarea id="contact-field-4"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we help you?"
                  className="w-full p-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#0F1E36] hover:bg-[#162b4d] text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Submit Message</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export const Route = createFileRoute('/contact')({
  head: () => ({
    meta: [
      { title: 'Contact & Support — Smart Rental Finder' },
      { name: 'description', content: 'Get help with listings, visits, verification or your account.' },
      { property: 'og:title', content: 'Contact & Support — Smart Rental Finder' },
      { property: 'og:description', content: 'Get help with listings, visits, verification or your account.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: ContactSupportPage,
});
