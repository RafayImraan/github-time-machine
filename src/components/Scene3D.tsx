import { useRef, useEffect, useCallback } from 'react';
import { useStore } from '../store';
import { getFileColor } from '../github';

interface Particle {
  x: number; y: number; z: number;
  targetX: number; targetY: number; targetZ: number;
  color: string; size: number;
  path: string; name: string; ext: string;
  glow: number; rotation: number; opacity: number;
  pulsePhase: number; folder: string;
  velX: number; velY: number; velZ: number;
  eventPulse: number;
}

interface Star {
  x: number; y: number;
  size: number; opacity: number;
  twinkleSpeed: number; twinkleOffset: number;
  gold: boolean;
}

interface Nebula {
  x: number; y: number;
  rx: number; ry: number;
  color: string; opacity: number; angle: number;
}

interface BurstParticle {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  life: number; maxLife: number; color: string; size: number;
  sparkle: number;
}

interface AuroraPoint { x: number; y: number; }

interface Shockwave {
  x: number; y: number; z: number;
  radius: number; life: number; maxLife: number;
  color: string; thickness: number;
}

interface CommitFlash {
  life: number;
  maxLife: number;
  intensity: number;
  author: string;
  message: string;
}

interface CenterCloud {
  x: number; y: number;
  vx: number; vy: number;
  life: number; maxLife: number;
  radius: number; color: string; alpha: number;
}

interface BurstNebula {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  rx: number; ry: number; growth: number;
  life: number; maxLife: number;
  color: string; opacity: number;
  angle: number; spin: number;
  pulse: number;
}

export default function Scene3D() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);
  const particlesRef = useRef<Map<string, Particle>>(new Map());
  const starsRef = useRef<Star[]>([]);
  const nebulaeRef = useRef<Nebula[]>([]);
  const cameraRef = useRef({ rotY: 0.4, rotX: 0.35, zoom: 1, autoRotate: true });
  const mouseRef = useRef({ x: 0, y: 0, down: false, lastX: 0, lastY: 0 });
  const burstsRef = useRef<BurstParticle[]>([]);
  const centerCloudsRef = useRef<CenterCloud[]>([]);
  const burstNebulaeRef = useRef<BurstNebula[]>([]);
  const shockwavesRef = useRef<Shockwave[]>([]);
  const lastCommitRef = useRef(-1);
  const hoveredRef = useRef<string | null>(null);
  const timeRef = useRef(0);
  const spotlightFilesRef = useRef<Set<string>>(new Set());
  const lastSpotlightRef = useRef<{ author: string | null; idx: number }>({ author: null, idx: -1 });
  const lensFlareRef = useRef<{ x: number; y: number; life: number; size: number } | null>(null);
  const commitFlashRef = useRef<CommitFlash | null>(null);
  const auroraRef = useRef<AuroraPoint[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioUnlockedRef = useRef(false);

  const store = useStore();

  // Spotlight cache
  useEffect(() => {
    const { spotlightAuthor, repoData, currentCommitIndex } = store;
    const last = lastSpotlightRef.current;
    if (last.author === spotlightAuthor && last.idx === currentCommitIndex) return;
    lastSpotlightRef.current = { author: spotlightAuthor, idx: currentCommitIndex };
    if (!spotlightAuthor || !repoData) { spotlightFilesRef.current = new Set(); return; }
    const files = new Set<string>();
    for (let ci = 0; ci <= currentCommitIndex; ci++) {
      const c = repoData.commits[ci];
      if (c.author === spotlightAuthor) for (const f of c.files) if (f.status !== 'removed') files.add(f.filename);
    }
    spotlightFilesRef.current = files;
  }, [store, store.spotlightAuthor, store.currentCommitIndex]);

  // Init stars + nebulae + aurora
  useEffect(() => {
    const stars: Star[] = [];
    for (let i = 0; i < 500; i++) {
      stars.push({
        x: Math.random(), y: Math.random(),
        size: Math.random() * 2.2 + 0.2,
        opacity: Math.random() * 0.7 + 0.1,
        twinkleSpeed: Math.random() * 3 + 0.5,
        twinkleOffset: Math.random() * Math.PI * 2,
        gold: Math.random() < 0.25,
      });
    }
    starsRef.current = stars;

    const nebulae: Nebula[] = [];
    const nebulaConfigs = [
      { x: 0.18, y: 0.22, rx: 220, ry: 120, color: '212,160,23', opacity: 0.032, angle: 0.4 },
      { x: 0.78, y: 0.15, rx: 180, ry: 100, color: '100,108,255', opacity: 0.025, angle: -0.3 },
      { x: 0.85, y: 0.75, rx: 200, ry: 110, color: '52,211,153', opacity: 0.022, angle: 0.7 },
      { x: 0.15, y: 0.8, rx: 160, ry: 90, color: '192,132,252', opacity: 0.028, angle: -0.5 },
      { x: 0.5, y: 0.5, rx: 280, ry: 160, color: '212,160,23', opacity: 0.015, angle: 0.2 },
    ];
    for (const cfg of nebulaConfigs) nebulae.push(cfg);
    nebulaeRef.current = nebulae;

    // Aurora wave points
    const aurora: AuroraPoint[] = [];
    for (let i = 0; i < 80; i++) aurora.push({ x: i / 79, y: 0 });
    auroraRef.current = aurora;
  }, []);

  const ensureAudioContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    const AudioCtor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioCtor();
    }
    return audioContextRef.current;
  }, []);

  const unlockAudio = useCallback(() => {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    audioUnlockedRef.current = true;
  }, [ensureAudioContext]);

  const playCommitSound = useCallback((intensity: number, additions: number, deletions: number) => {
    const ctx = ensureAudioContext();
    if (!ctx || !audioUnlockedRef.current || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(Math.min(0.18, 0.05 + intensity * 0.002), now + 0.01);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
    master.connect(ctx.destination);

    const body = ctx.createOscillator();
    body.type = 'triangle';
    const baseFreq = 120 + Math.min(220, intensity * 2.4);
    body.frequency.setValueAtTime(baseFreq, now);
    body.frequency.exponentialRampToValueAtTime(baseFreq * 0.58, now + 0.18);
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.001, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    body.connect(bodyGain);
    bodyGain.connect(master);
    body.start(now);
    body.stop(now + 0.32);

    const shimmer = ctx.createOscillator();
    shimmer.type = 'sine';
    const shimmerFreq = 520 + Math.min(900, additions * 1.7);
    shimmer.frequency.setValueAtTime(shimmerFreq, now + 0.02);
    shimmer.frequency.exponentialRampToValueAtTime(shimmerFreq * 1.18, now + 0.24);
    const shimmerGain = ctx.createGain();
    shimmerGain.gain.setValueAtTime(0.0001, now + 0.01);
    shimmerGain.gain.exponentialRampToValueAtTime(0.06, now + 0.05);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(master);
    shimmer.start(now + 0.015);
    shimmer.stop(now + 0.4);

    const noiseBuffer = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * 0.18)), ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(900 + deletions * 3.5, now);
    noiseFilter.Q.setValueAtTime(0.9, now);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.035, now + 0.008);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(master);
    noise.start(now);
    noise.stop(now + 0.18);
  }, [ensureAudioContext]);

  const project = useCallback((x: number, y: number, z: number, w: number, h: number) => {
    const cam = cameraRef.current;
    const cosY = Math.cos(cam.rotY); const sinY = Math.sin(cam.rotY);
    const rx = x * cosY - z * sinY;
    const rz1 = x * sinY + z * cosY;
    const cosX = Math.cos(cam.rotX); const sinX = Math.sin(cam.rotX);
    const ry = y * cosX - rz1 * sinX;
    const rz2 = y * sinX + rz1 * cosX;
    const fov = 420 * cam.zoom;
    const depth = rz2 + 24;
    const scale = fov / Math.max(depth, 0.1);
    return { screenX: w / 2 + rx * scale, screenY: h / 2 - ry * scale, scale: scale / fov, depth };
  }, []);

  // Update particles from fileTree
  useEffect(() => {
    const fileTree = store.fileTree;
    const highlighted = store.highlightedFiles;
    const existing = particlesRef.current;
    const newMap = new Map<string, Particle>();

    const folderGroups = new Map<string, string[]>();
    fileTree.forEach((_, path) => {
      const parts = path.split('/');
      const folder = parts.length > 1 ? parts[0] : '__root__';
      if (!folderGroups.has(folder)) folderGroups.set(folder, []);
      folderGroups.get(folder)!.push(path);
    });

    let folderIndex = 0;
    const totalFolders = folderGroups.size;

    folderGroups.forEach((files, folder) => {
      const folderAngle = (folderIndex / Math.max(totalFolders, 1)) * Math.PI * 2;
      const folderRadius = totalFolders > 1 ? 4.5 + totalFolders * 0.28 : 0;
      const folderCenterX = Math.cos(folderAngle) * folderRadius;
      const folderCenterZ = Math.sin(folderAngle) * folderRadius;

      files.forEach((path, fileIdx) => {
        const node = fileTree.get(path)!;
        const goldenAngle = Math.PI * (3 - Math.sqrt(5));
        const angle = fileIdx * goldenAngle;
        const radius = Math.sqrt(fileIdx + 1) * 0.65;
        const depth = node.path.split('/').length;
        const targetX = folderCenterX + Math.cos(angle) * radius;
        const targetZ = folderCenterZ + Math.sin(angle) * radius;
        const targetY = (depth - 1) * 0.65 - 2;

        const old = existing.get(path);
        newMap.set(path, {
          x: old?.x ?? folderCenterX + (Math.random() - 0.5) * 0.5,
          y: old?.y ?? -6 + Math.random(),
          z: old?.z ?? folderCenterZ + (Math.random() - 0.5) * 0.5,
          targetX, targetY, targetZ,
          color: getFileColor(node.extension),
          size: Math.max(3, Math.min(16, Math.sqrt(Math.max(node.size, 3)) * 1.6)),
          path, name: node.name, ext: node.extension,
          glow: highlighted.has(path) ? 2.0 : store.spotlightAuthor ? 0 : (old?.glow ?? 0),
          rotation: old?.rotation ?? Math.random() * Math.PI * 2,
          opacity: old ? old.opacity : 0,
          pulsePhase: old?.pulsePhase ?? Math.random() * Math.PI * 2,
          folder,
          velX: old?.velX ?? 0,
          velY: old?.velY ?? 0,
          velZ: old?.velZ ?? 0,
          eventPulse: Math.max(0, old?.eventPulse ?? 0),
        });
      });
      folderIndex++;
    });

    particlesRef.current = newMap;
  }, [store.fileTree, store.highlightedFiles]);

  // Commit burst + lens flare
  useEffect(() => {
    const idx = store.currentCommitIndex;
    if (idx !== lastCommitRef.current && idx > 0) {
      lastCommitRef.current = idx;
      const commit = store.repoData?.commits[idx];
      const commitFiles = commit?.files ?? [];
      const numFiles = commitFiles.length || 1;
      const additions = commitFiles.reduce((sum, file) => sum + file.additions, 0);
      const deletions = commitFiles.reduce((sum, file) => sum + file.deletions, 0);
      const intensity = Math.min(95, 14 + numFiles * 5 + Math.sqrt(additions + deletions));
      const colors = ['#d4a017', '#f9d98a', '#f0c050', '#fbbf24', '#c084fc', '#4f8ef7', '#34d399', '#fb923c'];

      const affectedParticles = commitFiles
        .map((file) => particlesRef.current.get(file.filename))
        .filter((particle): particle is Particle => Boolean(particle));

      let epicenter = { x: 0, y: 0, z: 0 };
      if (affectedParticles.length > 0) {
        epicenter = affectedParticles.reduce(
          (acc, particle) => ({
            x: acc.x + particle.x,
            y: acc.y + particle.y,
            z: acc.z + particle.z,
          }),
          { x: 0, y: 0, z: 0 }
        );
        epicenter.x /= affectedParticles.length;
        epicenter.y /= affectedParticles.length;
        epicenter.z /= affectedParticles.length;
      }

      for (const particle of affectedParticles) {
        particle.glow = Math.max(particle.glow, 2.8);
        particle.eventPulse = 1.35;
        particle.velX += (particle.x - epicenter.x) * 0.6 + (Math.random() - 0.5) * 2.4;
        particle.velY += (particle.y - epicenter.y) * 0.4 + Math.random() * 1.8;
        particle.velZ += (particle.z - epicenter.z) * 0.6 + (Math.random() - 0.5) * 2.4;
      }

      for (let i = 0; i < Math.round(intensity); i++) {
        const angleA = Math.random() * Math.PI * 2;
        const angleB = Math.acos(Math.random() * 2 - 1);
        const speed = 1.5 + Math.random() * (1.4 + intensity * 0.035);
        burstsRef.current.push({
          x: epicenter.x + (Math.random() - 0.5) * 0.25,
          y: epicenter.y + (Math.random() - 0.5) * 0.25,
          z: epicenter.z + (Math.random() - 0.5) * 0.25,
          vx: Math.cos(angleA) * Math.sin(angleB) * speed,
          vy: Math.cos(angleB) * speed + 0.4,
          vz: Math.sin(angleA) * Math.sin(angleB) * speed,
          life: 1, maxLife: 1,
          color: colors[Math.floor(Math.random() * colors.length)],
          size: 0.06 + Math.random() * 0.16,
          sparkle: Math.random(),
        });
      }

      const burstCenter = affectedParticles.length > 0 ? epicenter : { x: 0, y: -0.8, z: 0 };
      const nebulaCount = 8 + Math.round(intensity * 0.08);
      for (let i = 0; i < nebulaCount; i++) {
        const angle = (Math.PI * 2 * i) / nebulaCount + Math.random() * 0.45;
        const speed = 0.42 + Math.random() * (0.35 + intensity * 0.004);
        burstNebulaeRef.current.push({
          x: burstCenter.x + (Math.random() - 0.5) * 0.6,
          y: burstCenter.y + (Math.random() - 0.5) * 0.35,
          z: burstCenter.z + (Math.random() - 0.5) * 0.6,
          vx: Math.cos(angle) * speed,
          vy: (Math.random() - 0.35) * 0.32,
          vz: Math.sin(angle) * speed,
          rx: 0.7 + Math.random() * 1.05,
          ry: 0.28 + Math.random() * 0.65,
          growth: 1.5 + Math.random() * 1.8,
          life: 1.15,
          maxLife: 1.15,
          color: colors[Math.floor(Math.random() * colors.length)],
          opacity: 0.2 + Math.random() * 0.14,
          angle: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 1.2,
          pulse: Math.random() * Math.PI * 2,
        });
      }

      shockwavesRef.current.push({
        x: epicenter.x,
        y: epicenter.y,
        z: epicenter.z,
        radius: 0.6,
        life: 1,
        maxLife: 1,
        color: additions >= deletions ? '#f9d98a' : '#fb923c',
        thickness: 0.12 + Math.min(0.22, numFiles * 0.01),
      });

      commitFlashRef.current = null;
      centerCloudsRef.current = [];

      cameraRef.current.rotY += Math.min(0.09, intensity * 0.0008);
      cameraRef.current.rotX = Math.max(-1.2, Math.min(1.2, cameraRef.current.rotX - Math.min(0.05, intensity * 0.00045)));

      const projected = project(burstCenter.x, burstCenter.y, burstCenter.z, window.innerWidth, window.innerHeight);
      lensFlareRef.current = {
        x: projected.screenX,
        y: projected.screenY,
        life: 1,
        size: 120 + numFiles * 10 + Math.min(120, additions * 0.18),
      };
      playCommitSound(intensity, additions, deletions);
    }
  }, [playCommitSound, project, store.currentCommitIndex, store.repoData]);

  // Mouse interaction
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onDown = (cx: number, cy: number) => {
      mouseRef.current.down = true; mouseRef.current.lastX = cx; mouseRef.current.lastY = cy;
      cameraRef.current.autoRotate = false;
      unlockAudio();
    };
    const onUp = () => { mouseRef.current.down = false; };
    const onMove = (cx: number, cy: number) => {
      mouseRef.current.x = cx; mouseRef.current.y = cy;
      if (mouseRef.current.down) {
        const dx = cx - mouseRef.current.lastX; const dy = cy - mouseRef.current.lastY;
        cameraRef.current.rotY += dx * 0.005;
        cameraRef.current.rotX = Math.max(-1.2, Math.min(1.2, cameraRef.current.rotX + dy * 0.005));
        mouseRef.current.lastX = cx; mouseRef.current.lastY = cy;
      }
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cameraRef.current.zoom = Math.max(0.15, Math.min(5, cameraRef.current.zoom - e.deltaY * 0.001));
    };
    const onClick = () => { if (hoveredRef.current) store.setSelectedFile(hoveredRef.current); };
    const onDblClick = () => { cameraRef.current.autoRotate = true; };
    const onTouchStart = (e: TouchEvent) => { if (e.touches.length === 1) onDown(e.touches[0].clientX, e.touches[0].clientY); };
    const onTouchEnd = () => onUp();
    const onTouchMove = (e: TouchEvent) => { if (e.touches.length === 1) onMove(e.touches[0].clientX, e.touches[0].clientY); };

    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('click', onClick);
    canvas.addEventListener('dblclick', onDblClick);
    canvas.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd);
    window.addEventListener('touchmove', onTouchMove, { passive: true });

    function onMouseDown(e: MouseEvent) { onDown(e.clientX, e.clientY); }
    function onMouseUp() { onUp(); }
    function onMouseMove(e: MouseEvent) { onMove(e.clientX, e.clientY); }

    return () => {
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('click', onClick);
      canvas.removeEventListener('dblclick', onDblClick);
      canvas.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [store, unlockAudio]);

  // MAIN RENDER LOOP
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let lastTime = performance.now();

    const animate = (time: number) => {
      const dt = Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;
      timeRef.current = time * 0.001;
      const t = timeRef.current;

      const dpr = window.devicePixelRatio || 1;
      const w = window.innerWidth; const h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // ── DEEP SPACE BACKGROUND ──
      const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.4, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
      bgGrad.addColorStop(0, '#0d0d1f');
      bgGrad.addColorStop(0.4, '#070710');
      bgGrad.addColorStop(1, '#020208');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // ── NEBULAE ──
      for (const neb of nebulaeRef.current) {
        const pulse = 1 + Math.sin(t * 0.18 + neb.angle * 3) * 0.12;
        ctx.save();
        ctx.translate(neb.x * w, neb.y * h);
        ctx.rotate(neb.angle + t * 0.004);
        ctx.scale(pulse, pulse * 0.55);
        const ng = ctx.createRadialGradient(0, 0, 0, 0, 0, neb.rx);
        ng.addColorStop(0, `rgba(${neb.color},${neb.opacity})`);
        ng.addColorStop(0.45, `rgba(${neb.color},${neb.opacity * 0.4})`);
        ng.addColorStop(1, `rgba(${neb.color},0)`);
        ctx.fillStyle = ng;
        ctx.beginPath(); ctx.ellipse(0, 0, neb.rx, neb.ry, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // ── AURORA EFFECT (top 25% of screen) ──
      const auroraColors = [
        [52, 211, 153],   // emerald
        [100, 108, 255],  // indigo
        [212, 160, 23],   // gold
        [192, 132, 252],  // purple
      ];
      for (let ai = 0; ai < 3; ai++) {
        const col = auroraColors[ai];
        ctx.beginPath();
        ctx.moveTo(0, 0);
        const waveH = h * 0.22;
        for (let xi = 0; xi <= w; xi += 4) {
          const nx = xi / w;
          const ny = Math.sin(nx * 6 + t * 0.35 + ai * 1.8) * 0.35
            + Math.sin(nx * 11 + t * 0.22 + ai * 0.9) * 0.2
            + Math.sin(nx * 3.5 + t * 0.18 + ai * 2.3) * 0.45;
          const py = waveH * (0.3 + ny * 0.4) + ai * 18;
          if (xi === 0) ctx.moveTo(xi, py); else ctx.lineTo(xi, py);
        }
        ctx.lineTo(w, 0); ctx.closePath();
        const ag = ctx.createLinearGradient(0, 0, 0, waveH);
        ag.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},0)`);
        ag.addColorStop(0.5, `rgba(${col[0]},${col[1]},${col[2]},0.028)`);
        ag.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0.008)`);
        ctx.fillStyle = ag; ctx.fill();
      }

      // ── STARS ──
      for (const star of starsRef.current) {
        const twinkle = 0.35 + Math.sin(t * star.twinkleSpeed + star.twinkleOffset) * 0.65;
        ctx.globalAlpha = star.opacity * twinkle * 0.75;
        ctx.fillStyle = star.gold ? '#f9d98a' : (star.twinkleOffset % 1 > 0.6 ? '#c8ccd8' : '#ffffff');
        ctx.shadowColor = star.gold ? '#d4a017' : '#ffffff';
        ctx.shadowBlur = star.size > 1.5 ? 4 : 0;
        ctx.beginPath();
        ctx.arc(star.x * w, star.y * h, star.size * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;

      // ── CAMERA AUTO-ROTATE ──
      if (cameraRef.current.autoRotate) cameraRef.current.rotY += dt * 0.09;

      const projectedNebulae: Array<{ proj: ReturnType<typeof project>; nebula: BurstNebula }> = [];
      for (let i = burstNebulaeRef.current.length - 1; i >= 0; i--) {
        const nebula = burstNebulaeRef.current[i];
        nebula.life -= dt * 0.64;
        nebula.x += nebula.vx * dt;
        nebula.y += nebula.vy * dt;
        nebula.z += nebula.vz * dt;
        nebula.rx += dt * nebula.growth;
        nebula.ry += dt * nebula.growth * 0.55;
        nebula.angle += dt * nebula.spin;
        nebula.vx *= 0.986;
        nebula.vy *= 0.988;
        nebula.vz *= 0.986;
        if (nebula.life <= 0) {
          burstNebulaeRef.current.splice(i, 1);
          continue;
        }
        const proj = project(nebula.x, nebula.y, nebula.z, w, h);
        if (proj.depth > 0.35) projectedNebulae.push({ proj, nebula });
      }
      projectedNebulae.sort((a, b) => b.proj.depth - a.proj.depth);

      for (const { proj, nebula } of projectedNebulae) {
        const age = 1 - nebula.life / nebula.maxLife;
        const bloom = Math.sin(Math.min(1, age * 1.6) * Math.PI);
        const pulse = 1 + Math.sin(t * 3.2 + nebula.pulse) * 0.12;
        const alpha = Math.max(0, (1 - age * 0.92) * nebula.opacity * (0.6 + bloom * 0.8));
        const rx = Math.max(24, nebula.rx * proj.scale * 165 * pulse * (0.8 + bloom * 0.75));
        const ry = Math.max(10, nebula.ry * proj.scale * 165 * (0.9 + bloom * 0.55));
        const rotation = nebula.angle - cameraRef.current.rotY * 0.2;

        const outer = ctx.createRadialGradient(proj.screenX, proj.screenY, 0, proj.screenX, proj.screenY, rx * 1.12);
        outer.addColorStop(0, `rgba(255,248,220,${alpha * 0.9})`);
        outer.addColorStop(0.18, `${nebula.color}${Math.floor(alpha * 255).toString(16).padStart(2, '0')}`);
        outer.addColorStop(0.58, `${nebula.color}${Math.floor(alpha * 92).toString(16).padStart(2, '0')}`);
        outer.addColorStop(1, `${nebula.color}00`);
        ctx.fillStyle = outer;
        ctx.beginPath();
        ctx.ellipse(proj.screenX, proj.screenY, rx, ry, rotation, 0, Math.PI * 2);
        ctx.fill();

        const inner = ctx.createRadialGradient(proj.screenX, proj.screenY, 0, proj.screenX, proj.screenY, rx * 0.52);
        inner.addColorStop(0, `rgba(255,251,235,${alpha * 0.95})`);
        inner.addColorStop(0.35, `${nebula.color}${Math.floor(alpha * 180).toString(16).padStart(2, '0')}`);
        inner.addColorStop(1, `${nebula.color}00`);
        ctx.fillStyle = inner;
        ctx.beginPath();
        ctx.ellipse(proj.screenX, proj.screenY, rx * 0.58, ry * 0.58, rotation - 0.35, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = alpha * 0.22;
        ctx.strokeStyle = '#fff8dc';
        ctx.lineWidth = Math.max(1, proj.scale * 18);
        ctx.beginPath();
        ctx.ellipse(proj.screenX, proj.screenY, rx * (0.4 + bloom * 0.2), ry * (0.35 + bloom * 0.15), rotation + 0.45, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // ── PERSPECTIVE GRID ──
      ctx.lineWidth = 0.35;
      const gridSize = 18;
      for (let i = -gridSize; i <= gridSize; i += 2) {
        const p1 = project(i, -3.5, -gridSize, w, h);
        const p2 = project(i, -3.5, gridSize, w, h);
        if (p1.depth > 0 && p2.depth > 0) {
          const fade = Math.max(0, 1 - Math.abs(i) / gridSize);
          ctx.globalAlpha = (i === 0 ? 0.09 : 0.028) * fade;
          ctx.strokeStyle = i === 0 ? '#d4a017' : 'rgba(180,150,30,0.8)';
          ctx.beginPath(); ctx.moveTo(p1.screenX, p1.screenY); ctx.lineTo(p2.screenX, p2.screenY); ctx.stroke();
        }
        const p3 = project(-gridSize, -3.5, i, w, h);
        const p4 = project(gridSize, -3.5, i, w, h);
        if (p3.depth > 0 && p4.depth > 0) {
          const fade = Math.max(0, 1 - Math.abs(i) / gridSize);
          ctx.globalAlpha = (i === 0 ? 0.09 : 0.028) * fade;
          ctx.strokeStyle = i === 0 ? '#d4a017' : 'rgba(180,150,30,0.8)';
          ctx.beginPath(); ctx.moveTo(p3.screenX, p3.screenY); ctx.lineTo(p4.screenX, p4.screenY); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      // ── COLLECT + SORT PARTICLES ──
      const sortedParticles: { p: Particle; proj: ReturnType<typeof project> }[] = [];
      particlesRef.current.forEach((particle) => {
        // Smooth spring physics
        const ax = (particle.targetX - particle.x) * 4.5;
        const ay = (particle.targetY - particle.y) * 4.5;
        const az = (particle.targetZ - particle.z) * 4.5;
        particle.velX = (particle.velX + ax * dt) * 0.88;
        particle.velY = (particle.velY + ay * dt) * 0.88;
        particle.velZ = (particle.velZ + az * dt) * 0.88;
        particle.x += particle.velX * dt;
        particle.y += particle.velY * dt;
        particle.z += particle.velZ * dt;
        particle.rotation += dt * (0.2 + Math.abs(particle.velX + particle.velZ) * 0.15);
        particle.opacity = Math.min(1, particle.opacity + dt * 2.2);
        particle.glow = Math.max(0, particle.glow - dt * 0.35);
        particle.eventPulse = Math.max(0, particle.eventPulse - dt * 1.35);
        const proj = project(particle.x, particle.y, particle.z, w, h);
        if (proj.depth > 0.5) sortedParticles.push({ p: particle, proj });
      });
      sortedParticles.sort((a, b) => b.proj.depth - a.proj.depth);

      // ── CONSTELLATION LINES (folder groups + nearby cross-folder) ──
      // Same-folder lines
      for (let i = 0; i < sortedParticles.length && i < 300; i++) {
        for (let j = i + 1; j < Math.min(sortedParticles.length, i + 6); j++) {
          const a = sortedParticles[i]; const b = sortedParticles[j];
          if (a.p.folder !== b.p.folder) continue;
          const dx = a.p.x - b.p.x; const dy = a.p.y - b.p.y; const dz = a.p.z - b.p.z;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (dist < 1.8) {
            const alpha = 0.07 * (1 - dist / 1.8) * Math.min(a.p.opacity, b.p.opacity);
            const midX = (a.proj.screenX + b.proj.screenX) / 2;
            const midY = (a.proj.screenY + b.proj.screenY) / 2;
            const lineGrad = ctx.createLinearGradient(a.proj.screenX, a.proj.screenY, b.proj.screenX, b.proj.screenY);
            lineGrad.addColorStop(0, a.p.color + Math.floor(alpha * 255).toString(16).padStart(2, '0'));
            lineGrad.addColorStop(0.5, '#f9d98a' + Math.floor(alpha * 0.4 * 255).toString(16).padStart(2, '0'));
            lineGrad.addColorStop(1, b.p.color + Math.floor(alpha * 255).toString(16).padStart(2, '0'));
            ctx.strokeStyle = lineGrad;
            ctx.lineWidth = 0.5;
            ctx.globalAlpha = 1;
            ctx.beginPath(); ctx.moveTo(a.proj.screenX, a.proj.screenY); ctx.lineTo(midX, midY);
            ctx.lineTo(b.proj.screenX, b.proj.screenY); ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;

      // ── DRAW PARTICLES ──
      const mx = mouseRef.current.x; const my = mouseRef.current.y;
      let newHovered: string | null = null;

      for (const { p, proj } of sortedParticles) {
        const size = Math.max(4.5, p.size * proj.scale * 68);
        const pulse = 1 + Math.sin(t * 2.2 + p.pulsePhase) * 0.14 + p.eventPulse * 0.75;
        const finalSize = size * pulse;
        const isHovered = p.path === hoveredRef.current;
        const isSelected = p.path === store.selectedFile;
        const isSpotlit = !store.spotlightAuthor || spotlightFilesRef.current.has(p.path);
        const dimFactor = store.spotlightAuthor ? (isSpotlit ? 1.0 : 0.08) : 1.0;

        // Hover detection
        const dx = mx - proj.screenX; const dy = my - proj.screenY;
        if (dx * dx + dy * dy < (finalSize + 10) * (finalSize + 10)) newHovered = p.path;

        // Outer glow / aura
        if (p.glow > 0.05 || isHovered || isSelected) {
          const glowR = isHovered ? 6.2 : isSelected ? 4.6 : 4.1;
          const glowI = isHovered ? 0.82 : isSelected ? 0.66 : p.glow * 0.6;
          const gr = ctx.createRadialGradient(proj.screenX, proj.screenY, 0, proj.screenX, proj.screenY, finalSize * glowR);
          gr.addColorStop(0, p.color + Math.floor(glowI * 200).toString(16).padStart(2, '0'));
          gr.addColorStop(0.4, p.color + Math.floor(glowI * 60).toString(16).padStart(2, '0'));
          gr.addColorStop(1, p.color + '00');
          ctx.fillStyle = gr;
          ctx.beginPath(); ctx.arc(proj.screenX, proj.screenY, finalSize * glowR, 0, Math.PI * 2); ctx.fill();

          // Second ring for selected
          if (isSelected) {
            ctx.strokeStyle = '#f9d98a44'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(proj.screenX, proj.screenY, finalSize * 2.2 + Math.sin(t * 3) * 2, 0, Math.PI * 2); ctx.stroke();
          }
        }

        if (p.eventPulse > 0.04) {
          ctx.globalAlpha = p.eventPulse * 0.4 * dimFactor;
          ctx.strokeStyle = '#f9d98a';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(proj.screenX, proj.screenY, finalSize * (2 + (1 - p.eventPulse) * 3.4), 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Particle body (hexagon)
        ctx.globalAlpha = p.opacity * Math.min(1, proj.scale * 2.8) * dimFactor;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = p.glow > 0.2 ? 16 : isHovered ? 18 : 5;

        ctx.save();
        ctx.translate(proj.screenX, proj.screenY);
        ctx.rotate(p.rotation);

        // Hexagon
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i - Math.PI / 6;
          const hx = Math.cos(a) * finalSize / 2; const hy = Math.sin(a) * finalSize / 2;
          if (i === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
        }
        ctx.closePath(); ctx.fill();

        // Inner specular
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i - Math.PI / 6;
          const hx = Math.cos(a) * finalSize * 0.22; const hy = Math.sin(a) * finalSize * 0.22;
          if (i === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
        }
        ctx.closePath(); ctx.fill();

        // Edge highlight
        ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 0.8;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i - Math.PI / 6;
          const hx = Math.cos(a) * finalSize / 2; const hy = Math.sin(a) * finalSize / 2;
          if (i === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
        }
        ctx.closePath(); ctx.stroke();

        ctx.restore();
        ctx.shadowBlur = 0; ctx.globalAlpha = 1;

        // Floating label on hover
        if (isHovered && !mouseRef.current.down) {
          const node = store.fileTree.get(p.path);
          const label = p.name;
          const sublabel = node ? `${node.modCount}x modified` : '';
          ctx.font = '700 11px "Inter", sans-serif';
          const textW = Math.max(ctx.measureText(label).width, ctx.measureText(sublabel).width);
          const padX = 12; const boxW = textW + padX * 2; const boxH = sublabel ? 40 : 26;
          const boxX = Math.max(4, Math.min(w - boxW - 4, proj.screenX - boxW / 2));
          const boxY = proj.screenY - finalSize - boxH - 10;

          ctx.globalAlpha = 0.97;
          // Shadow
          ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 20;
          roundRect(ctx, boxX, boxY, boxW, boxH, 8);
          ctx.fillStyle = 'rgba(5,5,18,0.97)'; ctx.fill();
          ctx.shadowBlur = 0;

          // Gold left border
          ctx.fillStyle = '#d4a017';
          roundRect(ctx, boxX, boxY, 3, boxH, [8, 0, 0, 8]);
          ctx.fill();

          // Top gold line
          ctx.strokeStyle = '#d4a01788'; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(boxX + 8, boxY); ctx.lineTo(boxX + boxW - 8, boxY); ctx.stroke();

          // Text
          ctx.fillStyle = '#f4f5f8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.font = '600 11px "Inter", sans-serif';
          ctx.fillText(label, boxX + boxW / 2, boxY + (sublabel ? 14 : boxH / 2));
          if (sublabel) {
            ctx.font = '400 9px "Inter", sans-serif';
            ctx.fillStyle = '#d4a017cc';
            ctx.fillText(sublabel, boxX + boxW / 2, boxY + 28);
          }
          ctx.globalAlpha = 1;
        }
      }

      hoveredRef.current = newHovered;
      canvas.style.cursor = newHovered ? 'pointer' : mouseRef.current.down ? 'grabbing' : 'grab';

      // ── BURST PARTICLES ──
      for (let i = shockwavesRef.current.length - 1; i >= 0; i--) {
        const wave = shockwavesRef.current[i];
        wave.life -= dt * 0.9;
        wave.radius += dt * (7.5 + wave.thickness * 10);
        if (wave.life <= 0) { shockwavesRef.current.splice(i, 1); continue; }
        const center = project(wave.x, wave.y, wave.z, w, h);
        if (center.depth <= 0.4) continue;
        const radiusPx = Math.max(24, wave.radius * center.scale * 120);
        const alpha = wave.life * 0.3;
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = wave.color;
        ctx.lineWidth = Math.max(1, wave.thickness * center.scale * 60);
        ctx.beginPath(); ctx.ellipse(center.screenX, center.screenY, radiusPx, radiusPx * 0.42, -cameraRef.current.rotX * 0.65, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = alpha * 0.4;
        ctx.strokeStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(center.screenX, center.screenY, radiusPx * 0.68, radiusPx * 0.22, -cameraRef.current.rotX * 0.65, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      }

      for (let i = centerCloudsRef.current.length - 1; i >= 0; i--) {
        const cloud = centerCloudsRef.current[i];
        cloud.life -= dt * 0.72;
        cloud.x += cloud.vx * dt;
        cloud.y += cloud.vy * dt;
        cloud.vx *= 0.985;
        cloud.vy *= 0.982;
        if (cloud.life <= 0) { centerCloudsRef.current.splice(i, 1); continue; }
        const alpha = cloud.life * cloud.alpha;
        const radius = cloud.radius * (1 + (1 - cloud.life) * 0.6);
        const grad = ctx.createRadialGradient(cloud.x, cloud.y, radius * 0.08, cloud.x, cloud.y, radius);
        grad.addColorStop(0, `rgba(255,248,220,${alpha * 0.95})`);
        grad.addColorStop(0.16, `${cloud.color}${Math.floor(alpha * 255).toString(16).padStart(2, '0')}`);
        grad.addColorStop(0.55, `${cloud.color}${Math.floor(alpha * 70).toString(16).padStart(2, '0')}`);
        grad.addColorStop(1, `${cloud.color}00`);
        ctx.globalAlpha = 1;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(cloud.x, cloud.y, radius, radius * 0.72, timeRef.current * 0.22 + i * 0.1, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = burstsRef.current.length - 1; i >= 0; i--) {
        const bp = burstsRef.current[i];
        bp.life -= dt * 1.05;
        bp.x += bp.vx * dt;
        bp.y += bp.vy * dt;
        bp.z += bp.vz * dt;
        bp.vx *= 0.985;
        bp.vy = bp.vy * 0.987 - dt * 0.25;
        bp.vz *= 0.985;
        if (bp.life <= 0) { burstsRef.current.splice(i, 1); continue; }
        const proj = project(bp.x, bp.y, bp.z, w, h);
        if (proj.depth <= 0.4) continue;
        const lr = bp.life / bp.maxLife;
        const streakLength = (0.8 + bp.sparkle * 1.6) * proj.scale * 60;
        const dx = bp.vx * proj.scale * 18;
        const dy = (-bp.vy + bp.vz * 0.1) * proj.scale * 18;
        ctx.globalAlpha = lr * 0.9;
        ctx.strokeStyle = bp.color;
        ctx.lineWidth = Math.max(1, bp.size * proj.scale * 18);
        ctx.shadowColor = bp.color; ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(proj.screenX - dx * streakLength, proj.screenY - dy * streakLength);
        ctx.lineTo(proj.screenX, proj.screenY);
        ctx.stroke();
        ctx.fillStyle = '#fff8dc';
        ctx.beginPath(); ctx.arc(proj.screenX, proj.screenY, Math.max(1.4, bp.size * proj.scale * 22 * lr), 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.globalAlpha = 1;

      // ── LENS FLARE ──
      if (lensFlareRef.current) {
        const lf = lensFlareRef.current;
        lf.life -= dt * 1.8;
        if (lf.life <= 0) {
          lensFlareRef.current = null;
        } else {
          const alpha = lf.life * 0.55;
          const flareGrad = ctx.createRadialGradient(lf.x, lf.y, 0, lf.x, lf.y, lf.size * (1 - lf.life * 0.5 + 1));
          flareGrad.addColorStop(0, `rgba(255,248,220,${alpha})`);
          flareGrad.addColorStop(0.15, `rgba(212,160,23,${alpha * 0.6})`);
          flareGrad.addColorStop(0.5, `rgba(212,160,23,${alpha * 0.15})`);
          flareGrad.addColorStop(1, 'rgba(212,160,23,0)');
          ctx.fillStyle = flareGrad;
          ctx.beginPath(); ctx.arc(lf.x, lf.y, lf.size * 3, 0, Math.PI * 2); ctx.fill();

          // Cross streaks
          ctx.globalAlpha = lf.life * 0.35;
          ctx.strokeStyle = '#f9d98a'; ctx.lineWidth = 1;
          for (let ang = 0; ang < Math.PI; ang += Math.PI / 4) {
            const len = lf.size * 2.5;
            ctx.beginPath();
            ctx.moveTo(lf.x + Math.cos(ang) * 4, lf.y + Math.sin(ang) * 4);
            ctx.lineTo(lf.x + Math.cos(ang) * len, lf.y + Math.sin(ang) * len);
            ctx.moveTo(lf.x - Math.cos(ang) * 4, lf.y - Math.sin(ang) * 4);
            ctx.lineTo(lf.x - Math.cos(ang) * len, lf.y - Math.sin(ang) * len);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
      }

      // ── DEPTH-OF-FIELD VIGNETTE ──
      const vigGrad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.max(w, h) * 0.72);
      vigGrad.addColorStop(0, 'rgba(0,0,0,0)');
      vigGrad.addColorStop(1, 'rgba(0,0,8,0.62)');
      ctx.fillStyle = vigGrad; ctx.fillRect(0, 0, w, h);

      // ── AMBIENT GOLD CORE PULSE ──
      const corePulse = 0.5 + Math.sin(t * 0.6) * 0.5;
      const cg = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, 320);
      cg.addColorStop(0, `rgba(212,160,23,${0.016 + corePulse * 0.01})`);
      cg.addColorStop(1, 'rgba(212,160,23,0)');
      ctx.fillStyle = cg; ctx.fillRect(0, 0, w, h);

      if (commitFlashRef.current) {
        const flash = commitFlashRef.current;
        flash.life -= dt * 0.95;
        if (flash.life <= 0) {
          commitFlashRef.current = null;
        } else {
          const alpha = flash.life * flash.intensity;
          const centerX = w / 2;
          const centerY = h * 0.52;
          const overlay = ctx.createRadialGradient(w / 2, h * 0.46, 0, w / 2, h * 0.5, Math.max(w, h) * 0.5);
          overlay.addColorStop(0, `rgba(249,217,138,${alpha * 0.2})`);
          overlay.addColorStop(0.45, `rgba(79,142,247,${alpha * 0.08})`);
          overlay.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = overlay;
          ctx.fillRect(0, 0, w, h);

          const cloudBursts = [
            { ox: 0, oy: 0, r: 210, color: '249,217,138', a: 0.22 },
            { ox: -110, oy: -22, r: 150, color: '212,160,23', a: 0.16 },
            { ox: 116, oy: -12, r: 166, color: '79,142,247', a: 0.12 },
            { ox: -66, oy: 78, r: 136, color: '251,146,60', a: 0.11 },
            { ox: 78, oy: 88, r: 126, color: '52,211,153', a: 0.1 },
          ];
          for (const cloud of cloudBursts) {
            const radius = cloud.r * (1 + (1 - flash.life) * 0.55);
            const gx = centerX + cloud.ox * (1 + (1 - flash.life) * 0.18);
            const gy = centerY + cloud.oy * (1 + (1 - flash.life) * 0.18);
            const grad = ctx.createRadialGradient(gx, gy, radius * 0.06, gx, gy, radius);
            grad.addColorStop(0, `rgba(255,248,220,${alpha * cloud.a * 1.9})`);
            grad.addColorStop(0.22, `rgba(${cloud.color},${alpha * cloud.a})`);
            grad.addColorStop(0.7, `rgba(${cloud.color},${alpha * cloud.a * 0.3})`);
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.ellipse(gx, gy, radius, radius * 0.72, t * 0.15, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.globalAlpha = alpha * 0.4;
          ctx.strokeStyle = '#fff8dc';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(centerX, centerY, 44 + (1 - flash.life) * 240, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = alpha * 0.22;
          ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.arc(centerX, centerY, 72 + (1 - flash.life) * 320, 0, Math.PI * 2);
          ctx.stroke();

          ctx.globalAlpha = alpha * 0.55;
          ctx.strokeStyle = '#f9d98a';
          ctx.lineWidth = 2;
          for (let i = 0; i < 10; i++) {
            const angle = (Math.PI * 2 * i) / 10 + t * 0.18;
            const inner = 26;
            const outer = 140 + flash.intensity * 120;
            ctx.beginPath();
            ctx.moveTo(centerX + Math.cos(angle) * inner, centerY + Math.sin(angle) * inner);
            ctx.lineTo(centerX + Math.cos(angle) * outer, centerY + Math.sin(angle) * outer);
            ctx.stroke();
          }

          const core = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 120 + flash.intensity * 90);
          core.addColorStop(0, `rgba(255,248,220,${alpha * 0.42})`);
          core.addColorStop(0.25, `rgba(249,217,138,${alpha * 0.24})`);
          core.addColorStop(1, 'rgba(249,217,138,0)');
          ctx.fillStyle = core;
          ctx.beginPath();
          ctx.arc(centerX, centerY, 120 + flash.intensity * 90, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = alpha * 0.95;
          ctx.fillStyle = '#f9d98a';
          ctx.font = '700 13px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(flash.author, w / 2, h * 0.16);
          ctx.fillStyle = '#f4f5f8';
          ctx.font = '700 18px "Inter", sans-serif';
          ctx.fillText(flash.message.slice(0, 88), w / 2, h * 0.16 + 26);
          ctx.globalAlpha = 1;
        }
      }

      // ── SCANLINE ──
      const scanY = (t * 38) % h;
      ctx.globalAlpha = 0.018;
      ctx.fillStyle = 'rgba(212,160,23,1)';
      ctx.fillRect(0, scanY, w, 1.2);
      ctx.globalAlpha = 1;

      // Cleanup
      if (burstNebulaeRef.current.length > 24) burstNebulaeRef.current.splice(0, burstNebulaeRef.current.length - 24);
      if (centerCloudsRef.current.length > 48) centerCloudsRef.current.splice(0, centerCloudsRef.current.length - 48);
      if (burstsRef.current.length > 300) burstsRef.current.splice(0, 80);
      if (shockwavesRef.current.length > 8) shockwavesRef.current.splice(0, shockwavesRef.current.length - 8);

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [project, store.selectedFile, store.spotlightAuthor, store.fileTree]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full"
      style={{ touchAction: 'none' }}
    />
  );
}

// Helper: round rect path
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number | number[]) {
  const radii = typeof r === 'number' ? [r, r, r, r] : r;
  ctx.beginPath();
  ctx.moveTo(x + radii[0], y);
  ctx.lineTo(x + w - radii[1], y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radii[1]);
  ctx.lineTo(x + w, y + h - radii[2]);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radii[2], y + h);
  ctx.lineTo(x + radii[3], y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radii[3]);
  ctx.lineTo(x, y + radii[0]);
  ctx.quadraticCurveTo(x, y, x + radii[0], y);
  ctx.closePath();
}
