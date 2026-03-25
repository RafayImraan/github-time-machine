import { useEffect, useRef, useCallback, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../store';

function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatDateShort(dateStr: string): string {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });
}

function ConfettiCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width = window.innerWidth;
    const h = canvas.height = window.innerHeight;
    const colors = ['#d4a017', '#f9d98a', '#f0c050', '#b8860b', '#fff8e7', '#c084fc', '#4f8ef7'];
    const particles = Array.from({ length: 100 }, () => ({
      x: w / 2 + (Math.random() - 0.5) * 200,
      y: h / 2 - 80,
      vx: (Math.random() - 0.5) * 10,
      vy: Math.random() * -8 - 2,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: Math.random() * 7 + 2,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.25,
      life: 1,
    }));

    let frame = 0;
    const animate = () => {
      ctx.clearRect(0, 0, w, h);
      let alive = false;
      for (const particle of particles) {
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.vy += 0.14;
        particle.rot += particle.rotSpeed;
        particle.life -= 0.007;
        if (particle.life <= 0) continue;
        alive = true;
        ctx.save();
        ctx.translate(particle.x, particle.y);
        ctx.rotate(particle.rot);
        ctx.globalAlpha = Math.min(1, particle.life * 2);
        ctx.fillStyle = particle.color;
        ctx.fillRect(-particle.size / 2, -particle.size / 4, particle.size, particle.size / 2);
        ctx.restore();
      }
      if (alive) frame = requestAnimationFrame(animate);
    };

    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 z-50 pointer-events-none" />;
}

export default function TimelineControls() {
  const store = useStore();
  const { repoData, isPlaying, currentCommitIndex, playbackSpeed } = store;
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [showMilestone, setShowMilestone] = useState<string | null>(null);

  const commit = repoData?.commits[currentCommitIndex];
  const totalCommits = repoData?.commits.length || 1;
  const progress = currentCommitIndex / Math.max(totalCommits - 1, 1);

  const handlePlayPause = useCallback(() => {
    store.setPlaying(!isPlaying);
  }, [isPlaying, store]);

  useEffect(() => {
    if (isPlaying) {
      const delay = Math.max(50, 800 / playbackSpeed);
      intervalRef.current = setInterval(() => store.stepForward(), delay);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPlaying, playbackSpeed, store]);

  useEffect(() => {
    if (currentCommitIndex === 0 && repoData) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3200);
    }
  }, [currentCommitIndex, repoData]);

  useEffect(() => {
    if (!repoData) return;
    const pct = currentCommitIndex / Math.max(totalCommits - 1, 1);
    const milestones = [
      { at: 0.25, msg: '25% of the journey' },
      { at: 0.5, msg: 'Halfway through history' },
      { at: 0.75, msg: 'The final stretch' },
      { at: 1, msg: 'Present day reached' },
    ];
    for (const milestone of milestones) {
      if (Math.abs(pct - milestone.at) < 0.01) {
        setShowMilestone(milestone.msg);
        setTimeout(() => setShowMilestone(null), 2200);
        break;
      }
    }
  }, [currentCommitIndex, repoData, totalCommits]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        handlePlayPause();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        store.setCurrentCommitIndex(currentCommitIndex + 1);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        store.setCurrentCommitIndex(currentCommitIndex - 1);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [currentCommitIndex, handlePlayPause, store]);

  if (!repoData || !commit) return null;

  const stats = [
    { label: 'Commits', value: `${currentCommitIndex + 1}`, sub: `of ${totalCommits}`, color: '#f9d98a' },
    { label: 'Files', value: `${store.fileTree.size}`, sub: 'active', color: '#34d399' },
    { label: 'Contrib', value: `${store.contributors.size}`, sub: 'authors', color: '#c084fc' },
    { label: 'Stars', value: `${repoData.stars >= 1000 ? (repoData.stars / 1000).toFixed(1) + 'k' : repoData.stars}`, sub: 'github', color: '#f9d98a', hidden: true },
  ];

  const topContributors = Array.from(store.contributors.values())
    .sort((a, b) => b.commits - a.commits)
    .slice(0, 5);

  return (
    <>
      {showConfetti && <ConfettiCanvas />}

      <AnimatePresence>
        {showMilestone && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.92 }}
            className="fixed left-1/2 top-24 z-50 -translate-x-1/2 pointer-events-none"
          >
            <div
              className="flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em]"
              style={{
                background: 'linear-gradient(135deg, rgba(18,18,30,0.97), rgba(12,12,24,0.99))',
                border: '1px solid rgba(212,160,23,0.35)',
                color: '#f9d98a',
                boxShadow: '0 8px 32px rgba(0,0,0,0.6), 0 0 24px rgba(212,160,23,0.12)',
              }}
            >
              <span style={{ color: '#d4a017' }}>◆</span>
              {showMilestone}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="absolute left-0 right-0 top-0 z-20 pointer-events-none"
      >
        <div className="flex items-start justify-between gap-3 p-3 md:p-4">
          <div className="glass flex min-w-0 items-center gap-3 rounded-xl px-3 py-2.5 pointer-events-auto md:px-4 md:py-3">
            <button
              onClick={() => store.reset()}
              className="flex-shrink-0 text-platinum-500 transition-colors hover:text-gold-400"
              title="Back to home"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
            </button>

            <div className="h-4 w-px flex-shrink-0 bg-gold-700/30" />

            <div className="min-w-0">
              <div className="truncate text-sm font-semibold leading-tight text-platinum-100 md:text-base">
                {repoData.fullName}
              </div>
              <div className="mt-0.5 hidden truncate text-[11px] text-platinum-500 sm:block">
                {repoData.description?.slice(0, 55) || repoData.language}
              </div>
            </div>
          </div>

          <div className="glass pointer-events-auto overflow-hidden rounded-xl">
            <div className="flex items-stretch divide-x divide-gold-700/20">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className={`min-w-[76px] px-3 py-2 text-center md:min-w-[92px] md:px-4 md:py-3 ${stat.hidden ? 'hidden lg:block' : ''}`}
                >
                  <div className="mb-1 text-[9px] uppercase tracking-[0.18em] text-platinum-600 md:text-[10px]">
                    {stat.label}
                  </div>
                  <div className="font-semibold text-sm leading-none tabular-nums md:text-lg" style={{ color: stat.color }}>
                    {stat.value}
                  </div>
                  <div className="mt-1 text-[9px] text-platinum-600 md:text-[10px]">
                    {stat.sub}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      <motion.div
        key={commit.sha}
        initial={{ opacity: 0, x: -12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3 }}
        className="absolute left-3 top-1/2 z-20 hidden -translate-y-1/2 pointer-events-none md:left-4 md:block"
        style={{ width: 240 }}
      >
        <div
          className="relative overflow-hidden rounded-xl p-4"
          style={{
            background: 'linear-gradient(135deg, rgba(15,15,26,0.96), rgba(8,8,18,0.98))',
            border: '1px solid rgba(212,160,23,0.12)',
            boxShadow: '0 8px 40px rgba(0,0,0,0.6), 0 1px 0 rgba(212,160,23,0.08) inset',
          }}
        >
          <div
            className="absolute left-0 right-0 top-0 h-px"
            style={{ background: 'linear-gradient(to right, transparent, rgba(212,160,23,0.4), transparent)' }}
          />

          <div className="mb-3 flex items-center gap-3">
            <div className="relative flex-shrink-0">
              <img
                src={commit.avatar}
                alt={commit.author}
                className="h-9 w-9 rounded-full"
                style={{ border: '1.5px solid rgba(212,160,23,0.25)' }}
                onError={e => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${commit.author}&background=1a1a28&color=d4a017&size=36`; }}
              />
              <div className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border border-bg-secondary" style={{ background: '#34d399' }} />
            </div>

            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-platinum-200">{commit.author}</div>
              <div className="text-[11px] text-platinum-500">{formatDate(commit.date)}</div>
            </div>
          </div>

          <div className="mb-2 font-mono text-[11px] text-platinum-600">{commit.sha.slice(0, 8)}</div>
          <div className="text-sm leading-relaxed text-platinum-200">{commit.message.split('\n')[0].slice(0, 110)}</div>

          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="text-platinum-600">{commit.files.length} file{commit.files.length > 1 ? 's' : ''}</span>
            <div className="flex items-center gap-2">
              <span style={{ color: '#34d399' }}>+{commit.files.reduce((s, f) => s + f.additions, 0)}</span>
              <span style={{ color: '#f87171' }}>-{commit.files.reduce((s, f) => s + f.deletions, 0)}</span>
            </div>
          </div>
        </div>
      </motion.div>

      {topContributors.length > 0 && (
        <motion.div
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.25, duration: 0.3 }}
          className="absolute right-3 top-18 z-20 hidden pointer-events-auto md:right-4 md:top-20 xl:block"
          style={{ width: 264 }}
        >
          <div
            className="overflow-hidden rounded-xl"
            style={{
              background: 'linear-gradient(135deg, rgba(14,14,24,0.96), rgba(8,8,16,0.98))',
              border: '1px solid rgba(212,160,23,0.12)',
              boxShadow: '0 10px 36px rgba(0,0,0,0.52)',
            }}
          >
            <div className="flex items-center justify-between border-b border-[rgba(212,160,23,0.08)] px-4 py-3">
              <div className="text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: '#d4a017' }}>
                Contributors
              </div>
              <div className="flex items-center gap-2 text-platinum-500">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
                </svg>
                <span className="text-sm text-platinum-300">Explorer</span>
              </div>
            </div>
            <div className="space-y-1 px-3 py-2.5">
              {topContributors.map((contributor, index) => (
                <div key={contributor.name} className="flex items-center gap-3 rounded-lg px-2 py-1.5">
                  <span className="w-4 text-right font-mono text-sm" style={{ color: '#d4a017' }}>{index + 1}</span>
                  <img
                    src={contributor.avatar}
                    alt={contributor.name}
                    className="h-9 w-9 rounded-full"
                    style={{ border: '1.5px solid rgba(212,160,23,0.2)' }}
                    onError={e => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${contributor.name}&background=1a1a28&color=d4a017&size=36`; }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm text-platinum-300">{contributor.name}</div>
                  </div>
                  <div className="text-sm font-mono text-platinum-500">{contributor.commits}</div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
        className="absolute bottom-0 left-0 right-0 z-20 pointer-events-none"
      >
        <div className="p-3 md:p-4">
          <div
            className="relative mx-auto max-w-[60rem] overflow-hidden rounded-xl px-3 py-3 pointer-events-auto md:rounded-2xl md:px-5 md:py-4"
            style={{
              background: 'linear-gradient(135deg, rgba(10,10,20,0.93), rgba(7,8,16,0.97))',
              border: '1px solid rgba(212,160,23,0.12)',
              boxShadow: '0 -4px 32px rgba(0,0,0,0.42), 0 1px 0 rgba(212,160,23,0.06) inset',
            }}
          >
            <div className="absolute left-0 right-0 top-0 h-px" style={{ background: 'linear-gradient(to right, transparent, rgba(212,160,23,0.35), transparent)' }} />

            <div className="mb-2.5 flex items-center gap-3">
              <span className="w-14 flex-shrink-0 text-right font-mono text-[11px] text-platinum-600">
                {formatDateShort(repoData.commits[0]?.date || '')}
              </span>
              <div className="relative flex-1">
                <input
                  type="range"
                  min={0}
                  max={totalCommits - 1}
                  value={currentCommitIndex}
                  onChange={e => store.setCurrentCommitIndex(parseInt(e.target.value))}
                  className="w-full"
                  style={{
                    background: `linear-gradient(to right, #d4a017 0%, #d4a017 ${progress * 100}%, rgba(22,22,40,0.9) ${progress * 100}%, rgba(22,22,40,0.9) 100%)`,
                  }}
                />
              </div>
              <span className="w-14 flex-shrink-0 font-mono text-[11px] text-gold-300">
                {formatDateShort(commit.date || '')}
              </span>
            </div>

            <div className="relative min-h-[42px]">
              <div className="flex items-center justify-center gap-2 md:gap-2.5">
                <button onClick={() => store.setCurrentCommitIndex(0)} className="p-1.5 text-platinum-600 transition-colors hover:text-gold-400" title="First commit">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="19 20 9 12 19 4 19 20" /><line x1="5" y1="19" x2="5" y2="5" />
                  </svg>
                </button>
                <button onClick={() => store.setCurrentCommitIndex(currentCommitIndex - 1)} className="p-1.5 text-platinum-500 transition-colors hover:text-platinum-200">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="19 20 9 12 19 4 19 20" />
                  </svg>
                </button>
                <button
                  onClick={handlePlayPause}
                  className="relative flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full transition-all hover:scale-105 active:scale-95 md:h-10 md:w-10"
                  style={{
                    background: 'linear-gradient(135deg, #d4a017 0%, #b8860b 50%, #d4a017 100%)',
                    boxShadow: '0 0 0 1px rgba(255,255,255,0.08) inset, 0 4px 14px rgba(212,160,23,0.28), 0 1px 4px rgba(0,0,0,0.6)',
                  }}
                >
                  {isPlaying ? (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="#05050d">
                      <rect x="6" y="4" width="4" height="16" rx="1" />
                      <rect x="14" y="4" width="4" height="16" rx="1" />
                    </svg>
                  ) : (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="#05050d" style={{ marginLeft: 2 }}>
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                  )}
                </button>
                <button onClick={() => store.setCurrentCommitIndex(currentCommitIndex + 1)} className="p-1.5 text-platinum-500 transition-colors hover:text-platinum-200">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="5 4 15 12 5 20 5 4" />
                  </svg>
                </button>
                <button onClick={() => store.setCurrentCommitIndex(totalCommits - 1)} className="p-1.5 text-platinum-600 transition-colors hover:text-gold-400" title="Latest commit">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="5 4 15 12 5 20 5 4" /><line x1="19" y1="5" x2="19" y2="19" />
                  </svg>
                </button>
              </div>

              <div className="mt-2 flex items-center justify-center gap-2 md:absolute md:right-0 md:top-1/2 md:mt-0 md:-translate-y-1/2">
                <div className="hidden h-4 w-px flex-shrink-0 md:block" style={{ background: 'rgba(212,160,23,0.12)' }} />
                {[1, 2, 5, 10].map((speed) => (
                  <button
                    key={speed}
                    onClick={() => store.setPlaybackSpeed(speed)}
                    className="rounded-md px-2 py-1 font-mono text-[10px] transition-all md:text-xs"
                    style={
                      playbackSpeed === speed
                        ? {
                            background: 'rgba(212,160,23,0.12)',
                            border: '1px solid rgba(212,160,23,0.24)',
                            color: '#f9d98a',
                          }
                        : {
                            background: 'transparent',
                            border: '1px solid transparent',
                            color: '#6b7190',
                          }
                    }
                    onMouseEnter={e => {
                      if (playbackSpeed !== speed) (e.target as HTMLElement).style.color = '#c8ccd8';
                    }}
                    onMouseLeave={e => {
                      if (playbackSpeed !== speed) (e.target as HTMLElement).style.color = '#6b7190';
                    }}
                  >
                    {speed}x
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {store.selectedFile && (
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 8 }}
            className="absolute bottom-28 left-1/2 z-30 -translate-x-1/2 md:bottom-32"
          >
            <div
              className="flex items-center gap-4 rounded-xl px-4 py-3"
              style={{
                background: 'linear-gradient(135deg, rgba(15,15,26,0.98), rgba(8,8,18,0.99))',
                border: '1px solid rgba(212,160,23,0.2)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.7), 0 0 24px rgba(212,160,23,0.08)',
              }}
            >
              <div>
                <div className="font-mono text-xs text-gold-300 md:text-sm">{store.selectedFile}</div>
                {(() => {
                  const file = store.fileTree.get(store.selectedFile);
                  if (!file) return null;
                  return (
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-platinum-500">
                      <span>Modified {file.modCount}x</span>
                      <span className="text-platinum-700">·</span>
                      <span>Last: {formatDate(file.lastModified)}</span>
                      <span className="text-platinum-700">·</span>
                      <span>~{Math.max(file.size, 0)} lines</span>
                    </div>
                  );
                })()}
              </div>
              <button onClick={() => store.setSelectedFile(null)} className="flex-shrink-0 text-platinum-600 transition-colors hover:text-platinum-300">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {currentCommitIndex === 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ type: 'spring', stiffness: 180, damping: 14 }}
            className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 pointer-events-none text-center"
          >
            <div
              className="rounded-2xl px-8 py-6"
              style={{
                background: 'linear-gradient(135deg, rgba(15,15,26,0.97), rgba(8,8,18,0.99))',
                border: '1px solid rgba(212,160,23,0.25)',
                boxShadow: '0 24px 80px rgba(0,0,0,0.8), 0 0 60px rgba(212,160,23,0.07)',
              }}
            >
              <div className="mb-2 text-2xl font-bold text-gold-gradient text-glow-gold md:text-3xl">Where it all began</div>
              <div className="mb-1 text-sm text-platinum-500">{formatDate(commit.date || '')}</div>
              <div className="max-w-xs text-xs italic text-platinum-400" style={{ fontFamily: 'Georgia, serif' }}>
                “{commit.message.split('\n')[0].slice(0, 72)}”
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 4 }}
        className="absolute bottom-1.5 right-4 z-10 hidden items-center gap-4 pointer-events-none md:flex"
      >
        {['Space: Play', '←→: Step', 'Drag: Orbit', 'Scroll: Zoom'].map((hint) => (
          <span key={hint} className="text-[10px] tracking-wider text-platinum-700">{hint}</span>
        ))}
      </motion.div>
    </>
  );
}
