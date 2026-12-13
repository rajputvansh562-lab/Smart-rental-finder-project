import { createFileRoute } from '@tanstack/react-router';
import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useApp } from '@/context/AppContext';

const FAQS = [
  {
    q: 'How does Smart Rental Finder calculate the AI Match percentage?',
    a: 'Every match percentage is computed directly from your monthly budget, distance from your selected college or workplace, required facilities (like Wi-Fi, food, AC, and security), room sharing preference, and availability. We never inflate scores for listings that fail your key criteria.',
  },
  {
    q: 'Are the owner contact numbers and distances real?',
    a: 'This prototype includes curated sample properties across Bhopal, Indore, Pune, Bengaluru, and Delhi. Owner phone numbers are clearly labeled as sample data, and distances use Google Maps or coordinate-based Haversine estimates.',
  },
  {
    q: 'Can property owners list new PGs or rooms?',
    a: 'Yes. Open List Property from the top bar, sign in with the 1-click Demo Owner account (or register), and publish a property. It immediately appears in Explore Properties and AI Recommendations.',
  },
  {
    q: 'How many properties can I compare side by side?',
    a: 'You can compare up to 3 rental properties simultaneously. Our comparison table automatically highlights both the cheapest monthly rent and the stay closest to your destination.',
  },
];

function AboutFaqPage() {
  const { navigate } = useApp();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <section className="bg-white border border-slate-200 rounded-2xl p-8">
        <p className="text-xs font-semibold text-sky-700">About Smart Rental Finder</p>
        <h1 className="mt-2 text-3xl font-bold text-[#0F1E36] tracking-tight">
          Built to Take the Stress Out of Student & Professional Relocation
        </h1>
        <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
          Moving to a new city for university or your first tech role shouldn’t mean weeks of
          unverified broker calls and hidden costs. Smart Rental Finder combines distance-first
          discovery, transparent side-by-side comparisons, and Gemini-powered preference matching
          so you can evaluate PGs, hostels, and rental rooms in minutes.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate('explore')}
            className="px-5 py-2.5 bg-[#0F1E36] text-white text-xs font-semibold rounded-xl cursor-pointer"
          >
            Explore Stays
          </button>
          <button
            type="button"
            onClick={() => navigate('recommendations')}
            className="px-5 py-2.5 bg-sky-50 text-[#0F1E36] border border-sky-200 text-xs font-semibold rounded-xl cursor-pointer"
          >
            Try AI Match
          </button>
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold text-[#0F1E36] mb-5">Frequently Asked Questions</h2>
        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.q}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-sm text-[#0F1E36] cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export const Route = createFileRoute('/about')({
  head: () => ({
    meta: [
      { title: 'About & FAQ — Smart Rental Finder' },
      { name: 'description', content: 'How Smart Rental Finder verifies listings, ranks stays and keeps students and owners safe.' },
      { property: 'og:title', content: 'About & FAQ — Smart Rental Finder' },
      { property: 'og:description', content: 'How Smart Rental Finder verifies listings, ranks stays and keeps students and owners safe.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: AboutFaqPage,
});
