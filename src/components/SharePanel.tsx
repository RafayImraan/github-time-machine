import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../store';

export default function SharePanel() {
  const store = useStore();
  const [copied, setCopied] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [screenshotMsg, setScreenshotMsg] = useState('');

  if (!store.repoData) return null;

  const commit = store.repoData.commits[store.currentCommitIndex];
  const commitDate = commit?.date ? new Date(commit.date).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  }) : '';

  const shareText = `🕰️ Exploring ${store.repoData.fullName} at commit ${store.currentCommitIndex + 1}/${store.repoData.commits.length} — ${commitDate}\n\nVisualized with GitHub Time Machine`;

  const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`;

  const handleCopyLink = async () => {
    const link = `${window.location.origin}?repo=${encodeURIComponent(store.repoData!.fullName)}&commit=${store.currentCommitIndex}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      const ta = document.createElement('textarea');
      ta.value = link;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleScreenshot = async () => {
    setScreenshotMsg('Capturing...');
    const canvas = document.querySelector('canvas') as HTMLCanvasElement | null;
    if (!canvas) { setScreenshotMsg('No canvas found'); return; }

    try {
      // Create a composite canvas with overlay text
      const composite = document.createElement('canvas');
      composite.width = canvas.width;
      composite.height = canvas.height;
      const ctx = composite.getContext('2d')!;

      // Draw scene
      ctx.drawImage(canvas, 0, 0);

      // Watermark overlay
      const dpr = window.devicePixelRatio || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;

      // Bottom strip
      const grad = ctx.createLinearGradient(0, h - 60, 0, h);
      grad.addColorStop(0, 'rgba(5,5,13,0)');
      grad.addColorStop(1, 'rgba(5,5,13,0.85)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, h - 60, w, 60);

      // Repo name
      ctx.font = '600 14px Inter, sans-serif';
      ctx.fillStyle = '#f9d98a';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(store.repoData!.fullName, 20, h - 10);

      // Stats
      ctx.font = '400 11px Inter, sans-serif';
      ctx.fillStyle = 'rgba(200,204,216,0.7)';
      ctx.fillText(`Commit ${store.currentCommitIndex + 1} · ${commitDate} · GitHub Time Machine`, 20, h - 28);

      // Gold line
      ctx.fillStyle = 'rgba(212,160,23,0.4)';
      ctx.fillRect(0, h - 62, w, 1);

      const blob = await new Promise<Blob | null>(res => composite.toBlob(res, 'image/png'));
      if (!blob) throw new Error('Failed');

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${store.repoData!.name}-commit-${store.currentCommitIndex + 1}.png`;
      a.click();
      URL.revokeObjectURL(url);
      setScreenshotMsg('Saved!');
      setTimeout(() => setScreenshotMsg(''), 2000);
    } catch {
      setScreenshotMsg('Try right-click → Save image');
      setTimeout(() => setScreenshotMsg(''), 3000);
    }
  };

  return (
    <div className="absolute top-14 right-3 z-20 pointer-events-auto md:top-16 md:right-4">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="absolute top-full mt-2 right-0 rounded-xl overflow-hidden"
            style={{
              width: 240,
              background: 'linear-gradient(160deg, rgba(14,14,24,0.99), rgba(8,8,16,0.99))',
              border: '1px solid rgba(212,160,23,0.18)',
              boxShadow: '0 20px 60px rgba(0,0,0,0.7), 0 0 30px rgba(212,160,23,0.05)',
            }}
          >
            {/* Gold top line */}
            <div className="h-px" style={{ background: 'linear-gradient(to right, transparent, rgba(212,160,23,0.5), transparent)' }} />

            <div className="p-3">
              <div className="text-[10px] font-semibold uppercase tracking-[0.16em] mb-3" style={{ color: '#d4a017' }}>
                Share This Moment
              </div>

              {/* Commit snapshot */}
              <div
                className="rounded-lg p-3 mb-3"
                style={{ background: 'rgba(212,160,23,0.05)', border: '1px solid rgba(212,160,23,0.1)' }}
              >
                <div className="text-platinum-200 text-xs font-semibold truncate">{store.repoData.fullName}</div>
                <div className="text-platinum-600 text-[10px] mt-0.5">
                  Commit {store.currentCommitIndex + 1} · {commitDate}
                </div>
                {commit && (
                  <div className="text-platinum-500 text-[10px] mt-1 line-clamp-2 italic">
                    "{commit.message.split('\n')[0].slice(0, 60)}"
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="space-y-1.5">
                <button
                  onClick={handleCopyLink}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition-all"
                  style={{
                    background: copied ? 'rgba(52,211,153,0.1)' : 'rgba(212,160,23,0.06)',
                    border: `1px solid ${copied ? 'rgba(52,211,153,0.3)' : 'rgba(212,160,23,0.12)'}`,
                  }}
                  onMouseEnter={e => {
                    if (!copied) (e.currentTarget as HTMLElement).style.background = 'rgba(212,160,23,0.1)';
                  }}
                  onMouseLeave={e => {
                    if (!copied) (e.currentTarget as HTMLElement).style.background = 'rgba(212,160,23,0.06)';
                  }}
                >
                  {copied ? (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  ) : (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#d4a017" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                  )}
                  <span className="text-xs" style={{ color: copied ? '#34d399' : '#c8ccd8' }}>
                    {copied ? 'Copied!' : 'Copy shareable link'}
                  </span>
                </button>

                <a
                  href={tweetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-all"
                  style={{
                    background: 'rgba(29,155,240,0.06)',
                    border: '1px solid rgba(29,155,240,0.15)',
                    textDecoration: 'none',
                    display: 'flex',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(29,155,240,0.1)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(29,155,240,0.06)'; }}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#1d9bf0" strokeWidth="2">
                    <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"/>
                  </svg>
                  <span className="text-xs" style={{ color: '#c8ccd8' }}>Share on X / Twitter</span>
                </a>

                <button
                  onClick={handleScreenshot}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-all"
                  style={{
                    background: 'rgba(192,132,252,0.06)',
                    border: '1px solid rgba(192,132,252,0.15)',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(192,132,252,0.1)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(192,132,252,0.06)'; }}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#c084fc" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                    <circle cx="12" cy="13" r="4"/>
                  </svg>
                  <span className="text-xs" style={{ color: '#c8ccd8' }}>
                    {screenshotMsg || 'Download screenshot'}
                  </span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-xl transition-all"
        style={{
          background: isOpen
            ? 'linear-gradient(135deg, rgba(212,160,23,0.15), rgba(212,160,23,0.08))'
            : 'linear-gradient(135deg, rgba(14,14,24,0.95), rgba(8,8,16,0.97))',
          border: `1px solid ${isOpen ? 'rgba(212,160,23,0.35)' : 'rgba(212,160,23,0.12)'}`,
          boxShadow: isOpen ? '0 0 24px rgba(212,160,23,0.1)' : '0 4px 16px rgba(0,0,0,0.4)',
        }}
        title="Share"
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={isOpen ? '#f9d98a' : '#6b7190'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
          <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
        </svg>
        <span className="text-[11px] font-semibold hidden sm:block" style={{ color: isOpen ? '#f9d98a' : '#6b7190' }}>
          Share
        </span>
      </button>
    </div>
  );
}
