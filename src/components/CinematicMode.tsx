import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../store';

const CINEMATIC_CAPTIONS = [
  "Every great project starts with a single file...",
  "Watch the architecture emerge...",
  "Contributors join, each adding their chapter...",
  "The codebase grows, evolves, breathes...",
  "Every commit is a decision. Every file, a choice.",
  "This is software archaeology in motion.",
  "History, rendered in light.",
];

export default function CinematicMode() {
  const store = useStore();
  const [isCinematic, setIsCinematic] = useState(false);
  const [caption, setCaption] = useState('');
  const [showCaption, setShowCaption] = useState(false);
  const captionTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const captionIdxRef = useRef(0);

  useEffect(() => {
    if (!isCinematic) {
      if (captionTimerRef.current) clearInterval(captionTimerRef.current);
      setShowCaption(false);
      return;
    }

    // Start playing if not already
    if (!store.isPlaying) store.setPlaying(true);

    // Show captions every 8 seconds
    const showNextCaption = () => {
      const idx = captionIdxRef.current % CINEMATIC_CAPTIONS.length;
      setCaption(CINEMATIC_CAPTIONS[idx]);
      setShowCaption(true);
      captionIdxRef.current++;
      setTimeout(() => setShowCaption(false), 4000);
    };

    showNextCaption();
    captionTimerRef.current = setInterval(showNextCaption, 8000);

    return () => {
      if (captionTimerRef.current) clearInterval(captionTimerRef.current);
    };
  }, [isCinematic, store]);

  // Exit cinematic mode on any key press
  useEffect(() => {
    if (!isCinematic) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCinematic(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isCinematic]);

  if (!store.repoData) return null;

  return (
    <>
      {/* Cinematic Overlay */}
      <AnimatePresence>
        {isCinematic && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 pointer-events-none"
          >
            {/* Letterbox bars */}
            <motion.div
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              exit={{ scaleY: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="absolute top-0 left-0 right-0 origin-top"
              style={{ height: 80, background: '#030308' }}
            />
            <motion.div
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              exit={{ scaleY: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="absolute bottom-0 left-0 right-0 origin-bottom"
              style={{ height: 80, background: '#030308' }}
            />

            {/* Repo name top */}
            <div
              className="absolute top-0 left-0 right-0 flex items-center justify-center"
              style={{ height: 80 }}
            >
              <span
                className="text-[11px] font-semibold uppercase tracking-[0.25em]"
                style={{ color: 'rgba(212,160,23,0.6)' }}
              >
                {store.repoData?.fullName}
              </span>
            </div>

            {/* Caption bottom */}
            <div
              className="absolute bottom-0 left-0 right-0 flex items-center justify-center px-8"
              style={{ height: 80 }}
            >
              <AnimatePresence mode="wait">
                {showCaption && (
                  <motion.p
                    key={caption}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.7 }}
                    className="text-center text-sm"
                    style={{
                      color: 'rgba(244,245,248,0.7)',
                      fontFamily: 'Georgia, "Playfair Display", serif',
                      fontStyle: 'italic',
                      letterSpacing: '0.02em',
                    }}
                  >
                    {caption}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* Escape hint */}
            <div className="absolute top-1/2 right-6 -translate-y-1/2 pointer-events-auto">
              <button
                onClick={() => setIsCinematic(false)}
                className="flex items-center gap-2 text-[10px] uppercase tracking-widest transition-all"
                style={{ color: 'rgba(212,160,23,0.35)' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(212,160,23,0.7)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(212,160,23,0.35)'; }}
              >
                <kbd
                  className="px-1.5 py-0.5 rounded text-[9px]"
                  style={{ background: 'rgba(212,160,23,0.08)', border: '1px solid rgba(212,160,23,0.15)' }}
                >
                  ESC
                </kbd>
                Exit
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toggle button — shown in viz mode */}
      <div className="absolute top-3 md:top-4 right-3 md:right-4 z-20" style={{ marginTop: isCinematic ? 80 : 0 }}>
        <AnimatePresence>
          {!isCinematic && (
            <motion.button
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              onClick={() => setIsCinematic(true)}
              className="flex items-center gap-2 px-3 py-2 rounded-xl transition-all"
              style={{
                background: 'linear-gradient(135deg, rgba(14,14,24,0.95), rgba(8,8,16,0.97))',
                border: '1px solid rgba(212,160,23,0.12)',
                boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.borderColor = 'rgba(212,160,23,0.3)';
                (e.currentTarget as HTMLElement).style.boxShadow = '0 0 20px rgba(212,160,23,0.08)';
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.borderColor = 'rgba(212,160,23,0.12)';
                (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 16px rgba(0,0,0,0.4)';
              }}
              title="Cinematic Mode"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#6b7190" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="7" width="20" height="15" rx="2" ry="2"/>
                <polyline points="17 2 12 7 7 2"/>
              </svg>
              <span className="text-[11px] font-semibold text-platinum-600 hidden sm:block">
                Cinema
              </span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
