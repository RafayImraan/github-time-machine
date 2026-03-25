import { useMemo, useRef, useEffect } from 'react';
import { useStore } from '../store';

export default function ActivityChart() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { repoData, currentCommitIndex } = useStore();

  const buckets = useMemo(() => {
    if (!repoData) return [];
    const total = repoData.commits.length;
    const numBuckets = Math.min(total, 80);
    const bucketSize = total / numBuckets;
    const result: { count: number; additions: number; deletions: number }[] = [];

    for (let b = 0; b < numBuckets; b++) {
      const start = Math.floor(b * bucketSize);
      const end = Math.floor((b + 1) * bucketSize);
      const slice = repoData.commits.slice(start, end);
      result.push({
        count: slice.length,
        additions: slice.reduce((s, c) => s + c.files.reduce((fs, f) => fs + f.additions, 0), 0),
        deletions: slice.reduce((s, c) => s + c.files.reduce((fs, f) => fs + f.deletions, 0), 0),
      });
    }
    return result;
  }, [repoData]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || buckets.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.offsetWidth;
    const h = canvas.offsetHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const maxCount = Math.max(...buckets.map(b => b.count), 1);
    const barW = w / buckets.length;
    const progress = currentCommitIndex / Math.max((repoData?.commits.length || 1) - 1, 1);
    const currentBucket = Math.floor(progress * (buckets.length - 1));

    // Draw bars
    for (let i = 0; i < buckets.length; i++) {
      const b = buckets[i];
      const barH = (b.count / maxCount) * (h - 4);
      const x = i * barW;
      const y = h - barH;

      const isPast = i <= currentBucket;
      const isCurrent = i === currentBucket;

      if (isCurrent) {
        ctx.fillStyle = '#f9d98a';
        ctx.shadowColor = '#d4a017';
        ctx.shadowBlur = 8;
      } else if (isPast) {
        ctx.fillStyle = 'rgba(212,160,23,0.5)';
        ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = 'rgba(212,160,23,0.12)';
        ctx.shadowBlur = 0;
      }

      ctx.fillRect(x + 0.5, y, Math.max(barW - 1, 0.5), barH);
    }
    ctx.shadowBlur = 0;

    // Current position line
    const lineX = progress * w;
    const grad = ctx.createLinearGradient(lineX, 0, lineX, h);
    grad.addColorStop(0, 'rgba(212,160,23,0.9)');
    grad.addColorStop(1, 'rgba(212,160,23,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(lineX - 1, 0, 2, h);
  }, [buckets, currentCommitIndex, repoData]);

  if (!repoData || buckets.length === 0) return null;

  return (
    <div className="relative w-full" style={{ height: 36 }}>
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        style={{ display: 'block' }}
      />
    </div>
  );
}
