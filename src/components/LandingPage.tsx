import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../store';
import { fetchRepoData, setGitHubToken } from '../github';
import { generateMockRepoData } from '../mockdata';

const FAMOUS_REPOS = [
  { name: 'React',     url: 'facebook/react',          icon: '⚛',  color: '#61dafb' },
  { name: 'Vue',       url: 'vuejs/core',               icon: '◆',  color: '#42b883' },
  { name: 'Next.js',   url: 'vercel/next.js',           icon: '▲',  color: '#ffffff' },
  { name: 'Svelte',    url: 'sveltejs/svelte',          icon: '◈',  color: '#ff3e00' },
  { name: 'Deno',      url: 'denoland/deno',            icon: '◉',  color: '#70ffaf' },
  { name: 'Bun',       url: 'oven-sh/bun',              icon: '◎',  color: '#fbf0df' },
  { name: 'Vite',      url: 'vitejs/vite',              icon: '⚡',  color: '#646cff' },
  { name: 'Tailwind',  url: 'tailwindlabs/tailwindcss', icon: '◈',  color: '#38bdf8' },
];

const CODE_SNIPPETS = [
  'git commit -m "feat: initial commit"',
  'const history = await fetchCommits(repo)',
  'render3D(fileTree, timeline)',
  'ctx.drawImage(nebula, 0, 0)',
  'function timeTravel(commitSha) {',
  '  return rewindTo(sha)',
  'import { Scene3D } from "./viz"',
  'stars.forEach(s => twinkle(s))',
  'const [playing, setPlaying] = useState(false)',
  'git log --oneline --graph',
  'aurora.draw(ctx, time)',
  'particle.glow = highlight ? 2.0 : 0',
  'export type CommitFile = {',
  '  filename: string',
  '  status: "added" | "modified"',
  'hexagon(ctx, x, y, size)',
  'useEffect(() => { animate() }, [])',
  'const fov = 420 * zoom',
  'nebula.opacity = 0.032',
  'lensFlare.life -= dt * 1.8',
];

// Matrix-style code rain canvas
function CodeRainCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const cols = Math.floor(window.innerWidth / 22);
    const drops: number[] = Array(cols).fill(0).map(() => Math.random() * -50);
    const speeds: number[] = Array(cols).fill(0).map(() => 0.3 + Math.random() * 0.4);
    const chars = '01アイウエオカキクケコサシスセソタチツテト∑∆∫∂∇◈⬡⬢✦★⚡◉◎▲◆';

    let frame: number;
    let t = 0;
    const draw = () => {
      t += 0.016;
      ctx.fillStyle = 'rgba(2,2,8,0.06)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < cols; i++) {
        // Gold primary drops, blue secondaries
        const isGold = i % 5 === 0;
        const isFaded = drops[i] < 2;
        const alpha = isFaded ? 0.03 : (isGold ? 0.12 : 0.055);
        ctx.fillStyle = isGold
          ? `rgba(212,160,23,${alpha})`
          : `rgba(100,108,255,${alpha * 0.7})`;
        ctx.font = `${isGold ? 11 : 10}px "JetBrains Mono", monospace`;
        const char = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillText(char, i * 22, drops[i] * 22);

        drops[i] += speeds[i];
        if (drops[i] * 22 > canvas.height && Math.random() > 0.975) drops[i] = 0;
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', resize); };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full opacity-100"
      style={{ mixBlendMode: 'screen' }}
    />
  );
}

// Typewriter hook
function useTypewriter(words: string[], speed = 55, pause = 2000) {
  const [displayed, setDisplayed] = useState('');
  const [wordIdx, setWordIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const word = words[wordIdx % words.length];
    let timeout: ReturnType<typeof setTimeout>;

    if (!deleting && charIdx < word.length) {
      timeout = setTimeout(() => setCharIdx(c => c + 1), speed);
    } else if (!deleting && charIdx === word.length) {
      timeout = setTimeout(() => setDeleting(true), pause);
    } else if (deleting && charIdx > 0) {
      timeout = setTimeout(() => setCharIdx(c => c - 1), speed / 2.2);
    } else if (deleting && charIdx === 0) {
      setDeleting(false);
      setWordIdx(w => w + 1);
    }

    setDisplayed(word.slice(0, charIdx));
    return () => clearTimeout(timeout);
  }, [charIdx, deleting, wordIdx, words, speed, pause]);

  return displayed;
}

const TYPEWRITER_WORDS = [
  'facebook/react',
  'vercel/next.js',
  'your-org/your-repo',
  'sveltejs/svelte',
  'denoland/deno',
];

export default function LandingPage() {
  const [url, setUrl] = useState('');
  const [progress, setProgress] = useState(0);
  const [progressMsg, setProgressMsg] = useState('');
  const [showTokenInput, setShowTokenInput] = useState(false);
  const [token, setToken] = useState(() => localStorage.getItem('gh_token') || '');
  const [snippetIdx, setSnippetIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const store = useStore();
  const typewriterPlaceholder = useTypewriter(TYPEWRITER_WORDS, 60, 1800);

  // Rotate code snippets
  useEffect(() => {
    const id = setInterval(() => setSnippetIdx(i => (i + 1) % CODE_SNIPPETS.length), 2800);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 900);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (token) setGitHubToken(token);
  }, [token]);

  const handleSaveToken = (newToken: string) => {
    setToken(newToken);
    if (newToken.trim()) {
      localStorage.setItem('gh_token', newToken.trim());
      setGitHubToken(newToken.trim());
    } else {
      localStorage.removeItem('gh_token');
      setGitHubToken(null);
    }
  };

  const handleSubmit = useCallback(async (repoUrl: string) => {
    if (!repoUrl.trim()) return;
    store.setPhase('loading');
    store.setError(null);
    setProgress(0);
    setProgressMsg('Connecting to GitHub...');
    try {
      const data = await fetchRepoData(repoUrl, (msg, pct) => {
        setProgressMsg(msg);
        setProgress(pct);
      });
      store.setRepoData(data);
      store.setCurrentCommitIndex(0);
      setProgress(100);
      setProgressMsg('Rendering universe...');
      await new Promise(r => setTimeout(r, 500));
      store.setPhase('visualizing');
    } catch (err) {
      store.setError(err instanceof Error ? err.message : 'Something went wrong');
      store.setPhase('landing');
    }
  }, [store]);

  const handleDemo = useCallback(async () => {
    store.setPhase('loading');
    store.setError(null);
    const steps = [
      { msg: 'Generating repository manifest...', pct: 18 },
      { msg: 'Building commit timeline...', pct: 40 },
      { msg: 'Assembling 3D file graph...', pct: 65 },
      { msg: 'Calibrating nebula renderer...', pct: 82 },
      { msg: 'Initializing time stream...', pct: 95 },
      { msg: 'Ready.', pct: 100 },
    ];
    for (const step of steps) {
      setProgressMsg(step.msg);
      setProgress(step.pct);
      await new Promise(r => setTimeout(r, 340));
    }
    const data = generateMockRepoData();
    store.setRepoData(data);
    store.setCurrentCommitIndex(0);
    await new Promise(r => setTimeout(r, 280));
    store.setPhase('visualizing');
  }, [store]);

  const isLoading = store.phase === 'loading';
  const isRateLimitError = store.error?.includes('rate limit');

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden"
      style={{ background: '#020208' }}>

      {/* ── CODE RAIN LAYER ── */}
      <div className="absolute inset-0 z-0">
        <CodeRainCanvas />
      </div>

      {/* ── LAYERED GLOW ORBS ── */}
      <div className="absolute inset-0 z-[1] pointer-events-none">
        {/* Center gold orb */}
        <div className="absolute rounded-full" style={{
          top: '38%', left: '50%', transform: 'translate(-50%,-50%)',
          width: 800, height: 800,
          background: 'radial-gradient(circle, rgba(212,160,23,0.06) 0%, transparent 65%)',
          filter: 'blur(50px)', animation: 'pulse-glow 4s ease-in-out infinite',
        }} />
        {/* Top-left indigo */}
        <div className="absolute rounded-full" style={{
          top: '-5%', left: '-5%', width: 500, height: 500,
          background: 'radial-gradient(circle, rgba(100,108,255,0.07) 0%, transparent 70%)',
          filter: 'blur(70px)',
        }} />
        {/* Bottom-right emerald */}
        <div className="absolute rounded-full" style={{
          bottom: '-10%', right: '-5%', width: 480, height: 480,
          background: 'radial-gradient(circle, rgba(52,211,153,0.05) 0%, transparent 70%)',
          filter: 'blur(60px)',
        }} />
        {/* Top-right purple */}
        <div className="absolute rounded-full" style={{
          top: '5%', right: '5%', width: 360, height: 360,
          background: 'radial-gradient(circle, rgba(192,132,252,0.06) 0%, transparent 70%)',
          filter: 'blur(55px)',
        }} />
      </div>

      {/* ── NOISE TEXTURE ── */}
      <div className="absolute inset-0 z-[1] pointer-events-none opacity-[0.025]"
        style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.85\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E")', backgroundSize: '180px' }}
      />

      {/* ── SCANLINE ── */}
      <div className="scan-line z-[2]" />

      {/* ── HORIZONTAL GOLD LINES ── */}
      <div className="absolute left-0 right-0 z-[2] pointer-events-none" style={{ top: '26%', height: 1, background: 'linear-gradient(to right, transparent, rgba(212,160,23,0.08), transparent)' }} />
      <div className="absolute left-0 right-0 z-[2] pointer-events-none" style={{ bottom: '26%', height: 1, background: 'linear-gradient(to right, transparent, rgba(212,160,23,0.05), transparent)' }} />

      {/* ── FLOATING CODE SNIPPET ── */}
      <div className="absolute z-[2] pointer-events-none" style={{ top: 32, right: 32 }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={snippetIdx}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.5 }}
            className="text-right"
          >
            <code className="text-[10px] font-mono" style={{ color: 'rgba(212,160,23,0.22)' }}>
              {CODE_SNIPPETS[snippetIdx]}
            </code>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ── CORNER DECORATIONS ── */}
      <div className="absolute top-0 left-0 z-[2] pointer-events-none" style={{ width: 120, height: 120 }}>
        <div style={{ position: 'absolute', top: 16, left: 16, width: 40, height: 40,
          borderTop: '1px solid rgba(212,160,23,0.2)', borderLeft: '1px solid rgba(212,160,23,0.2)' }} />
      </div>
      <div className="absolute bottom-0 right-0 z-[2] pointer-events-none" style={{ width: 120, height: 120 }}>
        <div style={{ position: 'absolute', bottom: 16, right: 16, width: 40, height: 40,
          borderBottom: '1px solid rgba(212,160,23,0.2)', borderRight: '1px solid rgba(212,160,23,0.2)' }} />
      </div>

      {/* ── MAIN CONTENT ── */}
      <div className="relative z-10 w-full max-w-2xl mx-auto px-5 md:px-8">
        <AnimatePresence mode="wait">
          {!isLoading ? (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20, scale: 0.97 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* ── HEADER ── */}
              <div className="text-center mb-10">
                {/* Eyebrow badge */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.08, duration: 0.5 }}
                  className="inline-flex items-center gap-3 mb-7"
                >
                  <div style={{ height: 1, width: 48, background: 'linear-gradient(to left, rgba(212,160,23,0.5), transparent)' }} />
                  <div
                    className="flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-[0.2em]"
                    style={{ background: 'rgba(212,160,23,0.07)', border: '1px solid rgba(212,160,23,0.18)', color: '#d4a017' }}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse inline-block" />
                    Live · Git History Visualization
                  </div>
                  <div style={{ height: 1, width: 48, background: 'linear-gradient(to right, rgba(212,160,23,0.5), transparent)' }} />
                </motion.div>

                {/* ── HERO TITLE ── */}
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15, duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                >
                  {/* Clock icon above */}
                  <div className="flex justify-center mb-5">
                    <motion.div
                      animate={{ rotate: [0, 5, -5, 0] }}
                      transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                      className="text-5xl select-none"
                      style={{ filter: 'drop-shadow(0 0 20px rgba(212,160,23,0.5))' }}
                    >
                      🕰️
                    </motion.div>
                  </div>

                  <h1 style={{ fontFamily: '"Playfair Display", Georgia, serif', fontWeight: 700, lineHeight: 0.9, marginBottom: '0.4em' }}>
                    <span
                      className="block text-5xl sm:text-6xl md:text-7xl"
                      style={{
                        background: 'linear-gradient(135deg, #b8860b 0%, #f9d98a 40%, #d4a017 65%, #fbbf24 100%)',
                        WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                        backgroundClip: 'text',
                        filter: 'drop-shadow(0 0 30px rgba(212,160,23,0.3))',
                      }}
                    >
                      GitHub
                    </span>
                    <span
                      className="block text-4xl sm:text-5xl md:text-6xl"
                      style={{
                        background: 'linear-gradient(135deg, #8892a4 0%, #f4f5f8 45%, #c8ccd8 100%)',
                        WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                        backgroundClip: 'text',
                        letterSpacing: '-0.02em',
                      }}
                    >
                      Time Machine
                    </span>
                  </h1>
                </motion.div>

                {/* Subtitle */}
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.28, duration: 0.6 }}
                  style={{ color: '#8892a4', fontSize: '1rem', lineHeight: 1.7, maxWidth: 420, margin: '12px auto 0', fontWeight: 300, letterSpacing: '0.01em' }}
                >
                  Watch any repository build itself from first commit —
                  {' '}<span style={{ color: '#c8ccd8', fontStyle: 'italic' }}>rendered live in 3D space.</span>
                </motion.p>
              </div>

              {/* ── INPUT ── */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.36, duration: 0.6 }}
                className="mb-3"
              >
                <div
                  className="relative flex items-center rounded-2xl overflow-hidden group animate-gold-pulse"
                  style={{
                    background: 'linear-gradient(135deg, rgba(14,14,26,0.98), rgba(8,8,18,0.99))',
                    border: '1px solid rgba(212,160,23,0.2)',
                    boxShadow: '0 12px 50px rgba(0,0,0,0.7), 0 0 0 1px rgba(212,160,23,0.03) inset',
                    transition: 'border-color 0.3s',
                  }}
                  onFocus={() => {}}
                >
                  {/* GitHub octicon */}
                  <div className="pl-4 pr-3 flex-shrink-0" style={{ color: '#6b7190' }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                      <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
                    </svg>
                  </div>

                  <input
                    ref={inputRef}
                    type="text"
                    value={url}
                    onChange={e => setUrl(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSubmit(url)}
                    placeholder={typewriterPlaceholder || 'owner/repo or paste GitHub URL...'}
                    className="flex-1 bg-transparent py-4 pr-2 outline-none min-w-0"
                    style={{
                      color: '#f4f5f8', fontSize: '0.9rem',
                      fontFamily: '"Inter", sans-serif', letterSpacing: '-0.01em',
                    }}
                  />

                  {/* Cursor blink on placeholder */}
                  {!url && (
                    <div
                      className="flex-shrink-0 w-0.5 h-4 mr-1"
                      style={{
                        background: '#d4a017',
                        animation: 'blink 1.1s step-end infinite',
                      }}
                    />
                  )}

                  <button
                    onClick={() => handleSubmit(url)}
                    disabled={!url.trim()}
                    className="btn-primary m-1.5 px-5 py-3 rounded-xl text-xs font-semibold flex-shrink-0 flex items-center gap-2 disabled:opacity-25 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none transition-all uppercase tracking-widest"
                  >
                    <span className="hidden sm:inline">Visualize</span>
                    <span className="sm:hidden">Go</span>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3" /></svg>
                  </button>
                </div>
              </motion.div>

              {/* ── DEMO BUTTON ── */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.46 }}
                className="text-center mb-2"
              >
                <button
                  onClick={handleDemo}
                  className="inline-flex items-center gap-2.5 transition-all duration-300 group"
                  style={{ color: '#6b7190' }}
                  onMouseEnter={e => (e.currentTarget.style.color = '#d4a017')}
                  onMouseLeave={e => (e.currentTarget.style.color = '#6b7190')}
                >
                  <div style={{ width: 20, height: 1, background: 'rgba(212,160,23,0.35)', transition: 'width 0.3s' }} className="group-hover:!w-8" />
                  <span className="text-[11px] font-semibold uppercase tracking-[0.15em]">⚡ Launch Instant Demo</span>
                  <span className="text-[10px] normal-case tracking-normal" style={{ color: '#404460' }}>— no API required</span>
                  <div style={{ width: 20, height: 1, background: 'rgba(212,160,23,0.35)', transition: 'width 0.3s' }} className="group-hover:!w-8" />
                </button>
              </motion.div>

              {/* ── ERROR ── */}
              <AnimatePresence>
                {store.error && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="mb-4"
                  >
                    <div className="rounded-xl px-4 py-3 text-sm whitespace-pre-line text-left"
                      style={{ background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.18)', color: '#fca5a5' }}>
                      {store.error}
                    </div>
                    {isRateLimitError && (
                      <div className="mt-3 flex gap-2 justify-center flex-wrap">
                        <button onClick={handleDemo} className="btn-primary px-4 py-2 rounded-lg text-xs font-semibold">⚡ Try Demo Instead</button>
                        <button onClick={() => { setShowTokenInput(true); store.setError(null); }} className="btn-ghost px-4 py-2 rounded-lg text-xs">🔑 Add GitHub Token</button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* ── TOKEN PANEL ── */}
              <AnimatePresence>
                {showTokenInput && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mb-4 overflow-hidden"
                  >
                    <div className="rounded-xl p-4 text-left" style={{ background: 'rgba(10,10,22,0.97)', border: '1px solid rgba(212,160,23,0.14)' }}>
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wider flex items-center gap-2" style={{ color: '#d4a017' }}>
                          <span>◈</span> GitHub Personal Access Token
                        </h3>
                        <button onClick={() => setShowTokenInput(false)} className="text-xs transition-colors" style={{ color: '#6b7190' }}>✕</button>
                      </div>
                      <p className="text-xs mb-3 leading-relaxed" style={{ color: '#6b7190' }}>
                        Raises limit from 60 → 5,000 req/hr.{' '}
                        <a href="https://github.com/settings/tokens?type=beta" target="_blank" rel="noopener noreferrer"
                          style={{ color: '#d4a017' }} className="hover:underline">
                          Generate at GitHub → Settings → Tokens
                        </a>
                        {' '}(no scopes needed). Stored in your browser only.
                      </p>
                      <div className="flex gap-2">
                        <input type="password" value={token} onChange={e => setToken(e.target.value)}
                          placeholder="github_pat_..."
                          className="flex-1 rounded-lg px-3 py-2 text-xs outline-none font-mono min-w-0"
                          style={{ background: 'rgba(4,4,12,0.8)', border: '1px solid rgba(212,160,23,0.12)', color: '#f4f5f8' }} />
                        <button onClick={() => { handleSaveToken(token); setShowTokenInput(false); }}
                          className="btn-primary px-4 py-2 rounded-lg text-xs font-semibold flex-shrink-0">Save</button>
                      </div>
                      {token && <p className="text-xs mt-2 flex items-center gap-1.5" style={{ color: '#34d399' }}>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" /> Token active — 5,000 req/hr
                      </p>}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* ── TOKEN STATUS ── */}
              {!showTokenInput && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.54 }}
                  className="text-center mb-5">
                  <button onClick={() => setShowTokenInput(true)}
                    className="inline-flex items-center gap-1.5 text-[11px] tracking-wide transition-colors"
                    style={{ color: '#404460' }}
                    onMouseEnter={e => (e.currentTarget.style.color = '#8892a4')}
                    onMouseLeave={e => (e.currentTarget.style.color = '#404460')}
                  >
                    <span className="w-1 h-1 rounded-full inline-block" style={{ background: token ? '#34d399' : '#404460' }} />
                    {token ? 'Token active — 5,000 req/hr' : 'No token (60 req/hr) · click to add'}
                  </button>
                </motion.div>
              )}

              {/* ── FAMOUS REPOS ── */}
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.55 }}
                className="mb-9"
              >
                <p className="text-center text-[10px] uppercase tracking-[0.22em] mb-3" style={{ color: '#303048' }}>
                  — Quick Launch —
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {FAMOUS_REPOS.map((repo, i) => (
                    <motion.button
                      key={repo.url}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.6 + i * 0.04 }}
                      onClick={() => { setUrl(repo.url); handleSubmit(repo.url); }}
                      className="repo-chip flex items-center gap-2 px-3.5 py-2 text-xs"
                    >
                      <span className="text-sm" style={{ color: repo.color, filter: 'saturate(0.75)' }}>{repo.icon}</span>
                      <span className="font-medium" style={{ color: '#8892a4' }}>{repo.name}</span>
                    </motion.button>
                  ))}
                </div>
              </motion.div>

              {/* ── FEATURE PILLS ── */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.85 }}
                className="flex flex-wrap justify-center gap-2 mb-7"
              >
                {[
                  { icon: '🌌', text: '3D Nebula Visualization' },
                  { icon: '⏮', text: 'Timeline Playback' },
                  { icon: '✦', text: 'Aurora Effects' },
                  { icon: '📊', text: 'Live Analytics' },
                  { icon: '🔍', text: 'Commit Search' },
                  { icon: '👥', text: 'Contributor Lens' },
                ].map(f => (
                  <div key={f.text}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px]"
                    style={{
                      background: 'rgba(212,160,23,0.04)',
                      border: '1px solid rgba(212,160,23,0.1)',
                      color: '#6b7190',
                    }}>
                    <span>{f.icon}</span>
                    <span>{f.text}</span>
                  </div>
                ))}
              </motion.div>

              {/* ── FOOTER ── */}
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.05 }} className="text-center">
                <div className="gold-divider mb-3 opacity-30" />
                <p className="text-[10px] tracking-widest uppercase" style={{ color: '#303048' }}>
                  GitHub Public API · Client-side · Zero backend · No login required
                </p>
              </motion.div>
            </motion.div>

          ) : (
            /* ── LOADING SCREEN ── */
            <motion.div
              key="loading"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="text-center"
            >
              {/* Concentric spinning rings */}
              <div className="relative w-36 h-36 mx-auto mb-10">
                {/* Track ring */}
                <svg className="absolute inset-0 w-36 h-36" style={{ transform: 'rotate(-90deg)' }} viewBox="0 0 144 144">
                  <circle cx="72" cy="72" r="64" fill="none" stroke="rgba(30,30,50,1)" strokeWidth="1.5" />
                  <motion.circle
                    cx="72" cy="72" r="64"
                    fill="none"
                    stroke="url(#goldProgress)"
                    strokeWidth="1.5"
                    strokeDasharray={Math.PI * 128}
                    animate={{ strokeDashoffset: Math.PI * 128 * (1 - progress / 100) }}
                    transition={{ duration: 0.4 }}
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="goldProgress" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#b8860b" />
                      <stop offset="50%" stopColor="#f9d98a" />
                      <stop offset="100%" stopColor="#d4a017" />
                    </linearGradient>
                  </defs>
                </svg>

                {/* Inner rings */}
                {[20, 28, 36].map((inset, i) => (
                  <motion.div key={inset}
                    className="absolute rounded-full"
                    style={{
                      inset,
                      border: `1px solid transparent`,
                      borderTopColor: `rgba(212,160,23,${0.5 - i * 0.12})`,
                      borderRightColor: `rgba(212,160,23,${0.15 - i * 0.03})`,
                    }}
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1.6 + i * 0.6, repeat: Infinity, ease: 'linear' }}
                  />
                ))}

                {/* Center % */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-sm font-semibold" style={{ color: '#d4a017' }}>
                    {Math.round(progress)}%
                  </span>
                </div>
              </div>

              <h2 style={{ fontFamily: '"Playfair Display", serif', fontSize: '1.75rem', color: '#f4f5f8', marginBottom: 6 }}>
                Initializing
              </h2>
              <motion.p
                key={progressMsg}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-sm mb-8 font-mono tracking-wide"
                style={{ color: '#6b7190' }}
              >
                {progressMsg}
              </motion.p>

              {/* Linear progress bar */}
              <div className="max-w-xs mx-auto mb-8">
                <div className="h-px rounded-full overflow-hidden" style={{ background: 'rgba(20,20,36,1)' }}>
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: 'linear-gradient(to right, #b8860b, #f9d98a, #d4a017)' }}
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.4 }}
                  />
                </div>
              </div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 2.2 }}
                className="flex justify-center gap-4 text-[11px] uppercase tracking-wider"
                style={{ color: '#303048' }}
              >
                <span>Space to play</span>
                <span style={{ color: '#d4a01744' }}>·</span>
                <span>←→ to step</span>
                <span style={{ color: '#d4a01744' }}>·</span>
                <span>Drag to orbit</span>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── BLINK KEYFRAME ── */}
      <style>{`
        @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
        @keyframes pulse-glow { 0%, 100% { opacity: 1; } 50% { opacity: 0.6; } }
      `}</style>
    </div>
  );
}
