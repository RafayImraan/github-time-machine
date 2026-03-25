import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../store';

export default function CommitSearch() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const store = useStore();

  useEffect(() => {
    if (isOpen) setTimeout(() => inputRef.current?.focus(), 100);
  }, [isOpen]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setIsOpen(p => !p); }
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const results = query.trim()
    ? (store.repoData?.commits || [])
        .map((c, i) => ({ ...c, index: i }))
        .filter(c =>
          c.message.toLowerCase().includes(query.toLowerCase()) ||
          c.author.toLowerCase().includes(query.toLowerCase()) ||
          c.files.some(f => f.filename.toLowerCase().includes(query.toLowerCase()))
        )
        .slice(0, 18)
    : [];

  return (
    <>
      {/* Search trigger */}
      <motion.button
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.7, ease: [0.22, 1, 0.36, 1] }}
        onClick={() => setIsOpen(true)}
        className="absolute top-[68px] md:top-[72px] left-3 md:left-4 z-20 flex items-center gap-2 px-3 py-2 rounded-xl transition-all group"
        style={{
          background: 'rgba(12,12,22,0.9)',
          border: '1px solid rgba(212,160,23,0.1)',
          boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
        }}
        onMouseEnter={e => {
          (e.currentTarget as HTMLElement).style.borderColor = 'rgba(212,160,23,0.28)';
        }}
        onMouseLeave={e => {
          (e.currentTarget as HTMLElement).style.borderColor = 'rgba(212,160,23,0.1)';
        }}
      >
        <svg
          width="13" height="13" viewBox="0 0 24 24" fill="none"
          stroke="#6b7190" strokeWidth="2"
          className="group-hover:stroke-gold-400 transition-colors"
          style={{ transition: 'stroke 0.2s' }}
        >
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <span
          className="text-[11px] uppercase tracking-wider hidden sm:inline"
          style={{ color: '#6b7190' }}
        >
          Search
        </span>
        <kbd
          className="hidden md:inline text-[10px] rounded px-1.5 py-0.5 font-mono"
          style={{
            background: 'rgba(212,160,23,0.06)',
            border: '1px solid rgba(212,160,23,0.14)',
            color: '#484d66',
          }}
        >
          ⌘K
        </kbd>
      </motion.button>

      {/* Modal */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50"
              style={{ background: 'rgba(3,3,8,0.75)', backdropFilter: 'blur(8px)' }}
              onClick={() => setIsOpen(false)}
            />

            {/* Panel */}
            <motion.div
              initial={{ opacity: 0, y: -16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="fixed top-[10%] left-1/2 -translate-x-1/2 z-50 w-full max-w-xl px-4"
            >
              <div
                className="rounded-2xl overflow-hidden"
                style={{
                  background: 'linear-gradient(135deg, rgba(14,14,24,0.99), rgba(8,8,18,1))',
                  border: '1px solid rgba(212,160,23,0.2)',
                  boxShadow: '0 32px 80px rgba(0,0,0,0.85), 0 0 60px rgba(212,160,23,0.05)',
                }}
              >
                {/* Gold top accent */}
                <div
                  className="h-px"
                  style={{ background: 'linear-gradient(to right, transparent, rgba(212,160,23,0.6), transparent)' }}
                />

                {/* Input row */}
                <div
                  className="flex items-center gap-3 px-4 py-3.5"
                  style={{ borderBottom: '1px solid rgba(212,160,23,0.08)' }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#d4a017" strokeWidth="2">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                  <input
                    ref={inputRef}
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder='Search commits, files, authors…'
                    className="flex-1 bg-transparent text-platinum-100 text-sm outline-none placeholder:text-platinum-600"
                    style={{ fontFamily: 'inherit', letterSpacing: '-0.01em' }}
                  />
                  <button
                    onClick={() => setIsOpen(false)}
                    className="text-[11px] rounded px-2 py-1 font-mono transition-colors"
                    style={{
                      background: 'rgba(212,160,23,0.06)',
                      border: '1px solid rgba(212,160,23,0.14)',
                      color: '#484d66',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#6b7190'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#484d66'; }}
                  >
                    ESC
                  </button>
                </div>

                {/* Results */}
                <div className="max-h-[52vh] overflow-y-auto">
                  {results.length === 0 && !query.trim() && (
                    <div className="px-5 py-10 text-center">
                      <div
                        className="text-2xl mb-3"
                        style={{ color: 'rgba(212,160,23,0.4)' }}
                      >
                        ◈
                      </div>
                      <p className="text-platinum-500 text-sm mb-1.5">
                        Search commit messages, file names & authors
                      </p>
                      <p className="text-platinum-700 text-xs">
                        Try: &ldquo;initial commit&rdquo; · &ldquo;refactor&rdquo; · &ldquo;package.json&rdquo;
                      </p>
                    </div>
                  )}

                  {results.length === 0 && query.trim() && (
                    <div className="px-5 py-10 text-center">
                      <p className="text-platinum-600 text-sm">
                        No results for &ldquo;{query}&rdquo;
                      </p>
                    </div>
                  )}

                  {results.map((result, i) => (
                    <button
                      key={result.sha + result.index}
                      onClick={() => {
                        store.setPlaying(false);
                        store.setCurrentCommitIndex(result.index);
                        setIsOpen(false);
                        setQuery('');
                      }}
                      className="w-full text-left px-4 py-3 transition-all group"
                      style={{
                        borderBottom: i < results.length - 1 ? '1px solid rgba(212,160,23,0.05)' : 'none',
                      }}
                      onMouseEnter={e => {
                        (e.currentTarget as HTMLElement).style.background = 'rgba(212,160,23,0.05)';
                      }}
                      onMouseLeave={e => {
                        (e.currentTarget as HTMLElement).style.background = 'transparent';
                      }}
                    >
                      <div className="flex items-start gap-3">
                        <img
                          src={result.avatar}
                          alt={result.author}
                          className="w-7 h-7 rounded-full flex-shrink-0 mt-0.5"
                          style={{ border: '1px solid rgba(212,160,23,0.15)' }}
                          onError={e => {
                            (e.target as HTMLImageElement).src =
                              `https://ui-avatars.com/api/?name=${result.author}&background=1a1a28&color=d4a017&size=28`;
                          }}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-platinum-200 text-sm truncate group-hover:text-platinum-100 transition-colors">
                            {result.message.split('\n')[0]}
                          </p>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className="text-platinum-500 text-xs">{result.author}</span>
                            <span className="text-platinum-700 text-xs">·</span>
                            <span className="text-platinum-600 text-xs">
                              {new Date(result.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                            </span>
                            {result.files.length > 0 && (
                              <>
                                <span className="text-platinum-700 text-xs">·</span>
                                <span className="text-emerald-500 text-xs">
                                  {result.files.length} file{result.files.length !== 1 ? 's' : ''}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                        <span
                          className="text-[11px] flex-shrink-0 font-mono mt-0.5"
                          style={{ color: 'rgba(212,160,23,0.3)' }}
                        >
                          #{result.index + 1}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Footer */}
                {results.length > 0 && (
                  <div
                    className="px-4 py-2.5 text-center text-[11px]"
                    style={{
                      borderTop: '1px solid rgba(212,160,23,0.07)',
                      color: '#484d66',
                    }}
                  >
                    {results.length} result{results.length !== 1 ? 's' : ''} · Click to jump to that commit
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
