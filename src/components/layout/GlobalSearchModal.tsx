import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { usePlanner } from '../../context/PlannerContext';
import type { NavPageId } from '../../types/planner';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
}

interface SearchHit {
  id: string;
  title: string;
  section: string;
  page: NavPageId;
  meta?: string;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ open, onClose }) => {
  const { data, setActivePage } = usePlanner();
  const [query, setQuery] = useState('');

  const results = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const hits: SearchHit[] = [];

    for (const g of data.goals) {
      if (g.title.toLowerCase().includes(q) || g.category.toLowerCase().includes(q)) {
        hits.push({
          id: `g-${g.id}`,
          title: g.title,
          section: 'My Goals',
          page: 'goals',
          meta: `${g.category} · ${g.progress}%`,
        });
      }
    }

    for (const ev of data.calendarEvents) {
      if (ev.title.toLowerCase().includes(q) || ev.description.toLowerCase().includes(q)) {
        hits.push({
          id: `e-${ev.id}`,
          title: ev.title,
          section: 'Calendar',
          page: 'calendar',
          meta: `${ev.category} · ${ev.date}`,
        });
      }
    }

    for (const h of data.habits) {
      if (h.name.toLowerCase().includes(q) || h.category.toLowerCase().includes(q)) {
        hits.push({
          id: `h-${h.id}`,
          title: h.name,
          section: 'Habit Tracker',
          page: 'habits',
          meta: `${h.category} · ${h.frequency}`,
        });
      }
    }

    for (const b of data.books) {
      if (b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)) {
        hits.push({
          id: `b-${b.id}`,
          title: b.title,
          section: 'Reading List',
          page: 'reading',
          meta: `${b.author} · ${b.status}`,
        });
      }
    }

    for (const item of data.bucketList) {
      if (item.title.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)) {
        hits.push({
          id: `bk-${item.id}`,
          title: item.title,
          section: 'Bucket List',
          page: 'bucket-list',
          meta: item.category,
        });
      }
    }

    for (const j of data.journalEntries) {
      if (j.title.toLowerCase().includes(q) || j.content.toLowerCase().includes(q)) {
        hits.push({
          id: `j-${j.id}`,
          title: j.title,
          section: 'Journal',
          page: 'journal',
          meta: `${j.section} · ${j.date}`,
        });
      }
    }

    for (const s of data.studyCareer.skills) {
      if (s.name.toLowerCase().includes(q)) {
        hits.push({
          id: `sk-${s.id}`,
          title: s.name,
          section: 'Study & Career',
          page: 'study-career',
          meta: `${s.category} · ${s.progress}%`,
        });
      }
    }

    for (const [monthKey, mPlan] of Object.entries(data.monthlyPlans ?? {})) {
      if (
        mPlan.theme.toLowerCase().includes(q) ||
        mPlan.mantra.toLowerCase().includes(q)
      ) {
        hits.push({
          id: `mp-theme-${monthKey}`,
          title: mPlan.theme || mPlan.mantra,
          section: 'Monthly Planner',
          page: 'monthly-planner',
          meta: monthKey,
        });
      }
      for (const p of mPlan.topPriorities) {
        if (p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)) {
          hits.push({
            id: `mp-prio-${p.id}`,
            title: p.title,
            section: 'Monthly Planner',
            page: 'monthly-planner',
            meta: `${monthKey} · ${p.category}`,
          });
        }
      }
      for (const k of mPlan.keyDates) {
        if (k.title.toLowerCase().includes(q)) {
          hits.push({
            id: `mp-key-${k.id}`,
            title: k.title,
            section: 'Monthly Planner',
            page: 'monthly-planner',
            meta: `${k.tag} · ${k.date}`,
          });
        }
      }
    }

    return hits.slice(0, 15);
  }, [data, query]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Search Your Planner"
      subtitle="Find goals, events, habits, books, bucket list items, skills, and journal entries."
    >
      <div className="relative">
        <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type a keyword..."
          autoFocus
          aria-label="Search planner items"
          className="planner-input w-full pl-10 pr-4 py-2.5 rounded-xl text-sm"
        />
      </div>

      <div className="mt-4">
        {!query.trim() ? (
          <p className="text-xs text-[var(--text-muted)] py-6 text-center">
            Start typing to search across your entire 2027 Dream Planner.
          </p>
        ) : results.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)] py-6 text-center">
            No matching items found for &ldquo;{query}&rdquo;.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border-subtle)] max-h-72 overflow-y-auto">
            {results.map((hit) => (
              <li key={hit.id}>
                <button
                  type="button"
                  onClick={() => {
                    setActivePage(hit.page);
                    onClose();
                    setQuery('');
                  }}
                  className="w-full py-3 px-2 flex items-center justify-between gap-3 text-left rounded-xl hover:bg-[var(--bg-muted)] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {hit.title}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      {hit.section}
                      {hit.meta ? ` · ${hit.meta}` : ''}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
};
