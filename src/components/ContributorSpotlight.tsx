import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../store';

export default function ContributorSpotlight() {
  const store = useStore();
  const [spotlightAuthor, setSpotlightAuthor] = useState<string | null>(null);

  const authorCommitFiles = useMemo(() => {
    if (!store.repoData || !spotlightAuthor) return new Set<string>();
    const files = new Set<string>();
    const commits = store.repoData.commits.slice(0, store.currentCommitIndex + 1);
    for (const commit of commits) {
      if (commit.author === spotlightAuthor) {
        for (const file of commit.files) {
          if (file.status !== 'removed') files.add(file.filename);
        }
      }
    }
    return files;
  }, [store.repoData, spotlightAuthor, store.currentCommitIndex]);

  const authorStats = useMemo(() => {
    if (!store.repoData || !spotlightAuthor) return null;
    const commits = store.repoData.commits
      .slice(0, store.currentCommitIndex + 1)
      .filter((commit) => commit.author === spotlightAuthor);

    const additions = commits.reduce((sum, commit) => sum + commit.files.reduce((fileSum, file) => fileSum + file.additions, 0), 0);
    const deletions = commits.reduce((sum, commit) => sum + commit.files.reduce((fileSum, file) => fileSum + file.deletions, 0), 0);
    const filesChanged = new Set(commits.flatMap((commit) => commit.files.map((file) => file.filename))).size;

    return { commits: commits.length, additions, deletions, filesChanged };
  }, [store.repoData, spotlightAuthor, store.currentCommitIndex]);

  const topContributors = Array.from(store.contributors.values())
    .sort((a, b) => b.commits - a.commits)
    .slice(0, 6);

  if (topContributors.length === 0) return null;

  const handleSpotlight = (name: string) => {
    if (spotlightAuthor === name) {
      setSpotlightAuthor(null);
      store.setSpotlightAuthor(null);
      return;
    }
    setSpotlightAuthor(name);
    store.setSpotlightAuthor(name);
  };

  return (
    <>
      <div className="absolute left-1/2 top-18 z-20 -translate-x-1/2 pointer-events-auto md:top-20">
        <div
          className="flex items-center gap-2 rounded-2xl px-3 py-2"
          style={{
            background: 'linear-gradient(135deg, rgba(11,12,24,0.86), rgba(8,9,18,0.94))',
            border: '1px solid rgba(212,160,23,0.12)',
            boxShadow: '0 18px 42px rgba(0,0,0,0.42), 0 1px 0 rgba(212,160,23,0.06) inset',
            backdropFilter: 'blur(14px)',
          }}
        >
          <div className="hidden md:block pr-1">
            <div className="text-[9px] uppercase tracking-[0.22em]" style={{ color: 'rgba(249,217,138,0.78)' }}>
              Contributors
            </div>
            <div className="text-[10px]" style={{ color: 'rgba(156,167,194,0.7)' }}>
              Spotlight a contributor
            </div>
          </div>

          {topContributors.map((contributor, index) => (
            <button
              key={contributor.name}
              onClick={() => handleSpotlight(contributor.name)}
              className="relative transition-all"
              style={{
                transform: spotlightAuthor === contributor.name ? 'scale(1.08) translateY(-1px)' : 'scale(1)',
              }}
              title={`${contributor.name} - ${contributor.commits} commits`}
            >
              <img
                src={contributor.avatar}
                alt={contributor.name}
                className="block h-8 w-8 rounded-full"
                style={{
                  border: `2px solid ${spotlightAuthor === contributor.name
                    ? '#d4a017'
                    : spotlightAuthor && spotlightAuthor !== contributor.name
                      ? 'rgba(212,160,23,0.1)'
                      : 'rgba(212,160,23,0.2)'}`,
                  opacity: spotlightAuthor && spotlightAuthor !== contributor.name ? 0.4 : 1,
                  transition: 'all 0.2s',
                  boxShadow: spotlightAuthor === contributor.name ? '0 0 18px rgba(212,160,23,0.45)' : '0 0 0 1px rgba(255,255,255,0.04) inset',
                }}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${contributor.name}&background=1a1a28&color=d4a017&size=32`;
                }}
              />
              {index === 0 && (
                <div
                  className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full text-[7px] font-bold"
                  style={{ background: '#d4a017', color: '#030308' }}
                >
                  1
                </div>
              )}
            </button>
          ))}

          <div
            className="ml-1 rounded-full px-2.5 py-1 text-[9px] uppercase tracking-[0.2em]"
            style={{
              color: 'rgba(212,160,23,0.56)',
              background: 'rgba(212,160,23,0.06)',
              border: '1px solid rgba(212,160,23,0.1)',
            }}
          >
            Focus
          </div>
        </div>
      </div>

      <AnimatePresence>
        {spotlightAuthor && authorStats && (
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 8 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="absolute left-1/2 top-32 z-20 -translate-x-1/2 pointer-events-none md:top-36"
          >
            <div
              className="flex items-center gap-4 rounded-xl px-4 py-3"
              style={{
                background: 'linear-gradient(135deg, rgba(14,14,24,0.98), rgba(8,8,16,0.99))',
                border: '1px solid rgba(212,160,23,0.2)',
                boxShadow: '0 12px 40px rgba(0,0,0,0.7), 0 0 30px rgba(212,160,23,0.06)',
              }}
            >
              {(() => {
                const contributor = store.contributors.get(spotlightAuthor);
                return contributor ? (
                  <img
                    src={contributor.avatar}
                    alt={contributor.name}
                    className="h-10 w-10 flex-shrink-0 rounded-full"
                    style={{ border: '2px solid rgba(212,160,23,0.4)', boxShadow: '0 0 16px rgba(212,160,23,0.25)' }}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${contributor.name}&background=1a1a28&color=d4a017&size=40`;
                    }}
                  />
                ) : null;
              })()}

              <div>
                <div className="text-sm font-semibold text-platinum-100">{spotlightAuthor}</div>
                <div className="mt-1 flex items-center gap-3">
                  <span className="text-[11px]" style={{ color: '#f9d98a' }}>
                    {authorStats.commits} commits
                  </span>
                  <span className="text-[11px]" style={{ color: '#34d399' }}>
                    +{authorStats.additions.toLocaleString()}
                  </span>
                  <span className="text-[11px]" style={{ color: '#f87171' }}>
                    -{authorStats.deletions.toLocaleString()}
                  </span>
                  <span className="text-[11px] text-platinum-600">
                    {authorStats.filesChanged} files
                  </span>
                </div>
                <div className="mt-0.5 text-[10px] text-platinum-600">
                  Highlighting {authorCommitFiles.size} files touched by this contributor
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
