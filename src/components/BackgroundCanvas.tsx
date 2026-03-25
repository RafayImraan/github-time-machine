import { useRef, useEffect } from 'react';

interface Dot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  opacity: number;
  twinkleOffset: number;
  twinkleSpeed: number;
}

export default function BackgroundCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Premium gold/platinum dot palette
    const colors = [
      'rgba(212,160,23,1)',   // gold
      'rgba(249,217,138,1)',  // champagne
      'rgba(240,192,80,1)',   // amber
      'rgba(200,204,216,1)',  // platinum
      'rgba(244,245,248,1)',  // white
      'rgba(192,132,252,1)',  // amethyst accent
      'rgba(79,142,247,1)',   // sapphire accent
    ];

    const dots: Dot[] = [];
    for (let i = 0; i < 55; i++) {
      dots.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.00025,
        vy: (Math.random() - 0.5) * 0.00025,
        size: Math.random() * 1.8 + 0.4,
        color: colors[Math.floor(Math.random() * colors.length)],
        opacity: Math.random() * 0.2 + 0.05,
        twinkleOffset: Math.random() * Math.PI * 2,
        twinkleSpeed: Math.random() * 1.5 + 0.5,
      });
    }

    let animFrame: number;
    let t = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      t += dt;

      const dpr = window.devicePixelRatio || 1;
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.clearRect(0, 0, w, h);

      // Draw connections first (behind dots)
      for (let i = 0; i < dots.length; i++) {
        for (let j = i + 1; j < dots.length; j++) {
          const dx = (dots[i].x - dots[j].x) * w;
          const dy = (dots[i].y - dots[j].y) * h;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 140) {
            const alpha = (1 - dist / 140) * 0.04;
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = 'rgba(212,160,23,0.8)';
            ctx.lineWidth = 0.4;
            ctx.beginPath();
            ctx.moveTo(dots[i].x * w, dots[i].y * h);
            ctx.lineTo(dots[j].x * w, dots[j].y * h);
            ctx.stroke();
          }
        }
      }

      // Draw and update dots
      for (const dot of dots) {
        dot.x += dot.vx;
        dot.y += dot.vy;
        if (dot.x < 0 || dot.x > 1) dot.vx *= -1;
        if (dot.y < 0 || dot.y > 1) dot.vy *= -1;

        const twinkle = 0.5 + Math.sin(t * dot.twinkleSpeed + dot.twinkleOffset) * 0.5;
        ctx.globalAlpha = dot.opacity * twinkle;
        ctx.fillStyle = dot.color;
        ctx.beginPath();
        ctx.arc(dot.x * w, dot.y * h, dot.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      animFrame = requestAnimationFrame(animate);
    };

    animFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animFrame);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
}
