import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../store';
import { getFileColor } from '../github';

export default function FileLegend() {
  const [isOpen, setIsOpen] = useState(false);
  const fileTree = useStore(s => s.fileTree);

  const extCounts = new Map<string, number>();
  fileTree.forEach(node => {
    const ext = node.extension || 'other';
    extCounts.set(ext, (extCounts.get(ext) || 0) + 1);
  });

  const sorted = Array.from(extCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 14);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 1.2 }}
      className="absolute right-4 bottom-28 z-20"
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl transition-all ml-auto"
        style={{
          background: 'rgba(12,12,22,0.9)',
          border: `1px solid ${isOpen ? 'rgba(212,160,23,0.3)' : 'rgba(212,160,23,0.1)'}`,
          boxShadow: '0 8px 22px rgba(0,0,0,0.45)',
        }}
      >
        <div className="flex gap-1">
          {sorted.slice(0, 5).map(([ext]) => (
            <div
              key={ext}
              className="w-2.5 h-2.5 rounded-sm"
              style={{ backgroundColor: getFileColor(ext), opacity: 0.85 }}
            />
          ))}
        </div>
        <span
          className="text-xs font-semibold uppercase tracking-[0.18em]"
          style={{ color: '#6b7190' }}
        >
          Types
        </span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 8 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-full right-0 mb-2 min-w-[172px]"
          >
            <div
              className="rounded-xl overflow-hidden"
              style={{
                background: 'linear-gradient(135deg, rgba(15,15,26,0.98), rgba(8,8,18,0.99))',
                border: '1px solid rgba(212,160,23,0.15)',
                boxShadow: '0 16px 48px rgba(0,0,0,0.7)',
              }}
            >
              {/* Header */}
              <div
                className="px-4 py-2.5"
                style={{
                  borderBottom: '1px solid rgba(212,160,23,0.08)',
                  background: 'rgba(212,160,23,0.03)',
                }}
              >
                <h4
                  className="text-[10px] font-semibold uppercase tracking-[0.15em]"
                  style={{ color: '#d4a017' }}
                >
                  File Types
                </h4>
              </div>

              <div className="p-3 space-y-1.5">
                {sorted.map(([ext, count]) => (
                  <div key={ext} className="flex items-center gap-2.5">
                    <div
                      className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                      style={{ backgroundColor: getFileColor(ext), opacity: 0.85 }}
                    />
                    <span className="text-platinum-400 text-xs flex-1 font-mono">.{ext}</span>
                    <span
                      className="text-[11px] font-mono tabular-nums"
                      style={{ color: '#6b7190' }}
                    >
                      {count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
