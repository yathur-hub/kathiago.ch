import React, { useState } from 'react';
import { Check, type LucideIcon } from 'lucide-react';

export interface CurriculumTopic {
  title: string;
  subtitle: string;
  meta?: string;
  icon: LucideIcon;
  description: string;
  bullets: string[];
}

interface CurriculumTabsProps {
  topics: CurriculumTopic[];
  footnote: string;
}

export default function CurriculumTabs({ topics, footnote }: CurriculumTabsProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = topics[activeIndex];
  const ActiveIcon = active.icon;

  return (
    <div className="bg-white border border-slate-200/70 rounded-3xl p-4 sm:p-6 lg:p-8 shadow-lg">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <div className="lg:col-span-5 space-y-2.5">
          {topics.map((topic, idx) => {
            const isActive = activeIndex === idx;
            const Icon = topic.icon;
            return (
              <button
                key={topic.title}
                type="button"
                aria-pressed={isActive}
                aria-controls="curriculum-detail"
                onClick={() => setActiveIndex(idx)}
                className={`w-full text-left p-3.5 sm:p-4 rounded-2xl border transition-colors duration-200 flex items-center gap-3.5 sm:gap-4 cursor-pointer ${
                  isActive
                    ? 'bg-navy border-navy text-white'
                    : 'bg-surface hover:bg-slate-100 border-slate-200/70 text-navy'
                }`}
              >
                <span
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isActive ? 'bg-white/10 text-white' : 'bg-primary/10 text-primary-dark'
                  }`}
                >
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-snug" lang="de">{topic.title}</span>
                  <span className={`block text-sm leading-snug mt-0.5 ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                    {topic.subtitle}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div
          id="curriculum-detail"
          aria-live="polite"
          className="lg:col-span-7 bg-surface border border-slate-200/70 rounded-2xl p-5 sm:p-8"
        >
          <div className="flex items-center gap-3 mb-4">
            <span className="hidden sm:flex w-11 h-11 rounded-xl bg-primary/10 text-primary-dark items-center justify-center shrink-0">
              <ActiveIcon size={22} aria-hidden="true" />
            </span>
            <h3 className="heading-card text-navy min-w-0">{active.title}</h3>
          </div>

          <p className="text-slate-600 leading-relaxed mb-6">{active.description}</p>

          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
            {active.bullets.map((bullet) => (
              <li key={bullet} className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
                <Check size={16} strokeWidth={3} className="text-primary shrink-0 mt-1" aria-hidden="true" />
                <span className="min-w-0">{bullet}</span>
              </li>
            ))}
          </ul>

          <p className="mt-6 pt-5 border-t border-slate-200/70 text-sm text-slate-500">
            {active.meta ? `Umfang: ${active.meta}. ` : ''}
            {footnote}
          </p>
        </div>
      </div>
    </div>
  );
}
