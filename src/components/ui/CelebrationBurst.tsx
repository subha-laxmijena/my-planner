import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Sparkles, X } from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';

const PETALS = [
  { x: -120, y: -90, r: -30, color: '#EA4DAB' },
  { x: -70, y: -130, r: 45, color: '#F28CCB' },
  { x: -15, y: -145, r: -15, color: '#D52B88' },
  { x: 45, y: -135, r: 60, color: '#C8A4D9' },
  { x: 110, y: -95, r: -45, color: '#EA4DAB' },
  { x: -95, y: -40, r: 25, color: '#FCE3F1' },
  { x: 85, y: -50, r: -20, color: '#F28CCB' },
  { x: 10, y: -100, r: 15, color: '#A51D65' },
];

export const CelebrationBurst: React.FC = () => {
  const { celebration, dismissCelebration } = usePlanner();

  return (
    <AnimatePresence>
      {celebration && (
        <div
          className="fixed bottom-6 right-6 z-50 pointer-events-none flex flex-col items-end"
          role="status"
          aria-live="polite"
        >
          <div className="relative">
            {PETALS.map((p, idx) => (
              <motion.span
                key={`${celebration.id}-${idx}`}
                initial={{ opacity: 1, x: 0, y: 0, scale: 0.4, rotate: 0 }}
                animate={{ opacity: 0, x: p.x, y: p.y, scale: 1.1, rotate: p.r }}
                transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
                className="absolute left-1/2 top-1/2 w-2.5 h-2.5 rounded-full pointer-events-none"
                style={{ backgroundColor: p.color }}
              />
            ))}
            <motion.div
              key={celebration.id}
              initial={{ opacity: 0, y: 18, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl text-white shadow-xl max-w-sm"
              style={{
                background: 'linear-gradient(135deg, #4B1038 0%, #A51D65 65%, #D52B88 100%)',
              }}
            >
              <Sparkles className="w-4 h-4 text-[#FCE3F1] shrink-0" />
              <p className="text-sm font-medium leading-snug">{celebration.message}</p>
              <button
                type="button"
                onClick={dismissCelebration}
                aria-label="Dismiss celebration notification"
                className="p-1 rounded-lg hover:bg-white/15 transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};
