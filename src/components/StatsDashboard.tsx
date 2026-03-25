import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../store';

function AnimatedNumber({ value }: { value: number }) {
  return (
    <motion.span
      key={value}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      {value.toLocaleString()}
    </motion.span>
  );
}

function MiniDonut({ segments }: { segments: { color: string; pct: number; label: string }[] }) {
  const r = 28;
  const cx = 36;
  const cy = 36;
  const strokeW = 10;
  const circumference = 2 * Math.PI * r;
  let offset = 0;

  return (
    <svg width={72} height={72} className="flex-shrink-0">
      {/* Track */}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(212,160,23,0.06)" strokeWidth={strokeW} />
      {segments.map((seg, i) => {
        const dash = (seg.pct / 100) * circumference;
        const gap = circumference - dash;
        const el = (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke={seg.color}
            strokeWidth={strokeW}
            strokeDasharray={`${dash} ${gap}`}
            strokeDashoffset={circumference * 0.25 - offset * circumference}
            strokeLinecap="round"
            style={{ transition: 'stroke-dasharray 0.6s ease' }}
          />
        );
        offset += seg.pct / 100;
        return el;
      })}
      {/* Center dot */}
      <circle cx={cx} cy={cy} r={4} fill="rgba(212,160,23,0.3)" />
    </svg>
  );
}

export default function StatsDashboard() {
  const store = useStore();
  const { repoData, fileTree, contributors, currentCommitIndex } = store;
  const [isOpen, setIsOpen] = useState(false);

  const stats = useMemo(() => {
    if (!repoData) return null;

    // Language distribution from files
    const extCount = new Map<string, number>();
    fileTree.forEach((node) => {
      const ext = node.extension || 'other';
      extCount.set(ext, (extCount.get(ext) || 0) + 1);
    });

    const langColors: Record<string, string> = {
      ts: '#3178c6', tsx: '#3178c6', js: '#f7df1e', jsx: '#61dafb',
      css: '#a855f7', scss: '#cc6699', html: '#e34f26',
      py: '#3776ab', go: '#00add8', rs: '#dea584', md: '#10b981',
      json: '#94a3b8', sh: '#89e051', yml: '#cb171e', yaml: '#cb171e',
    };

    const sorted = Array.from(extCount.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const totalFiles = Array.from(extCount.values()).reduce((a, b) => a + b, 0);

    const langSegments = sorted.map(([ext, count]) => ({
      color: langColors[ext] || '#6366f1',
      pct: Math.round((count / Math.max(totalFiles, 1)) * 100),
      label: `.${ext}`,
      count,
    }));

    // Commit velocity (commits per day over last 10 commits)
    const commits = repoData.commits;
    const currentCommits = commits.slice(0, currentCommitIndex + 1);
    const totalAdditions = currentCommits.reduce(
      (s, c) => s + c.files.reduce((fs, f) => fs + f.additions, 0), 0
    );
    const totalDeletions = currentCommits.reduce(
      (s, c) => s + c.files.reduce((fs, f) => fs + f.deletions, 0), 0
    );

    // Top contributor
    const topContrib = Array.from(contributors.values()).sort((a, b) => b.commits - a.commits)[0];

    // Date range
    const firstDate = commits[0]?.date ? new Date(commits[0].date) : null;
    const currentDate = commits[currentCommitIndex]?.date ? new Date(commits[currentCommitIndex].date) : null;
    const daysSince = firstDate && currentDate
      ? Math.round((currentDate.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24))
      : 0;

    return {
      langSegments,
      totalAdditions,
      totalDeletions,
      topContrib,
      daysSince,
      filesCount: fileTree.size,
      contribCount: contributors.size,
      commitCount: currentCommitIndex + 1,
    };
  }, [repoData, fileTree, contributors, currentCommitIndex]);

  if (!repoData || !stats) return null;

  return (
    <div className="absolute left-3 md:left-4 bottom-28 md:bottom-32 z-20 pointer-events-auto hidden lg:block">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="mb-2 rounded-xl overflow-hidden"
            style={{
              width: 280,
              background: 'linear-gradient(160deg, rgba(14,14,24,0.98), rgba(8,8,16,0.99))',
              border: '1px solid rgba(212,160,23,0.14)',
              boxShadow: '0 24px 60px rgba(0,0,0,0.7), 0 0 40px rgba(212,160,23,0.05)',
            }}
          >
            {/* Gold top accent */}
            <div className="h-px w-full" style={{ background: 'linear-gradient(to right, transparent, rgba(212,160,23,0.5), transparent)' }} />

            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(212,160,23,0.07)' }}>
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: '#d4a017' }}>
                ◈ Repository Analytics
              </span>
              <span className="text-platinum-600 text-[10px] font-mono">{stats.daysSince}d elapsed</span>
            </div>

            <div className="p-4 space-y-4">
              {/* Key metrics grid */}
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Lines Added', value: stats.totalAdditions, color: '#34d399' },
                  { label: 'Lines Removed', value: stats.totalDeletions, color: '#f87171' },
                  { label: 'Active Files', value: stats.filesCount, color: '#f9d98a' },
                  { label: 'Contributors', value: stats.contribCount, color: '#c084fc' },
                ].map(m => (
                  <div
                    key={m.label}
                    className="rounded-lg px-3 py-2"
                    style={{ background: 'rgba(212,160,23,0.04)', border: '1px solid rgba(212,160,23,0.08)' }}
                  >
                    <div className="font-semibold text-sm tabular-nums" style={{ color: m.color }}>
                      <AnimatedNumber value={m.value} />
                    </div>
                    <div className="text-platinum-600 text-[10px] mt-0.5">{m.label}</div>
                  </div>
                ))}
              </div>

              {/* Language distribution */}
              {stats.langSegments.length > 0 && (
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-platinum-600 mb-2">
                    File Types
                  </div>
                  <div className="flex items-center gap-3">
                    <MiniDonut segments={stats.langSegments} />
                    <div className="flex-1 space-y-1.5">
                      {stats.langSegments.slice(0, 4).map((seg) => (
                        <div key={seg.label} className="flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: seg.color }} />
                          <span className="font-mono text-[10px] text-platinum-400 flex-1">{seg.label}</span>
                          <div className="flex items-center gap-1">
                            <div
                              className="h-1 rounded-full"
                              style={{
                                width: Math.max(seg.pct, 4),
                                background: seg.color,
                                opacity: 0.6,
                              }}
                            />
                            <span className="text-platinum-600 text-[10px] w-7 text-right tabular-nums">{seg.pct}%</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Top contributor */}
              {stats.topContrib && (
                <div
                  className="flex items-center gap-3 rounded-lg px-3 py-2"
                  style={{ background: 'rgba(212,160,23,0.04)', border: '1px solid rgba(212,160,23,0.08)' }}
                >
                  <img
                    src={stats.topContrib.avatar}
                    alt={stats.topContrib.name}
                    className="w-8 h-8 rounded-full flex-shrink-0"
                    style={{ border: '1.5px solid rgba(212,160,23,0.25)' }}
                    onError={e => {
                      (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${stats.topContrib!.name}&background=1a1a28&color=d4a017&size=32`;
                    }}
                  />
                  <div className="min-w-0">
                    <div className="text-platinum-200 text-xs font-semibold truncate">{stats.topContrib.name}</div>
                    <div className="text-[10px]" style={{ color: '#d4a017' }}>
                      {stats.topContrib.commits} commits · Top contributor
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold"
                      style={{ background: 'rgba(212,160,23,0.2)', color: '#f9d98a' }}
                    >
                      #1
                    </div>
                  </div>
                </div>
              )}

              {/* Net delta */}
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                  {(() => {
                    const total = stats.totalAdditions + stats.totalDeletions;
                    const addPct = total > 0 ? (stats.totalAdditions / total) * 100 : 50;
                    return (
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${addPct}%`,
                          background: 'linear-gradient(to right, #34d399, #10b981)',
                        }}
                      />
                    );
                  })()}
                </div>
                <span className="text-[10px] text-platinum-600">
                  Net: <span style={{ color: stats.totalAdditions >= stats.totalDeletions ? '#34d399' : '#f87171' }}>
                    {stats.totalAdditions >= stats.totalDeletions ? '+' : '-'}
                    {Math.abs(stats.totalAdditions - stats.totalDeletions).toLocaleString()}
                  </span>
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toggle button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl transition-all"
        style={{
          background: isOpen
            ? 'linear-gradient(135deg, rgba(212,160,23,0.15), rgba(212,160,23,0.08))'
            : 'linear-gradient(135deg, rgba(14,14,24,0.95), rgba(8,8,16,0.97))',
          border: `1px solid ${isOpen ? 'rgba(212,160,23,0.35)' : 'rgba(212,160,23,0.12)'}`,
          boxShadow: isOpen ? '0 0 24px rgba(212,160,23,0.1)' : '0 8px 22px rgba(0,0,0,0.42)',
        }}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={isOpen ? '#f9d98a' : '#6b7190'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
        </svg>
        <span
          className="text-xs font-semibold uppercase tracking-[0.16em]"
          style={{ color: isOpen ? '#f9d98a' : '#6b7190' }}
        >
          Analytics
        </span>
        <svg
          width="10" height="10" viewBox="0 0 24 24" fill="none"
          stroke={isOpen ? '#f9d98a' : '#6b7190'} strokeWidth="2"
          style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}
        >
          <polyline points="18 15 12 9 6 15" />
        </svg>
      </button>
    </div>
  );
}
