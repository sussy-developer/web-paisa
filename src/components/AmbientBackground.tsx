import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  isEmber: boolean;
  phase: number;
}

/**
 * Subtle hardware-composited ambient obsidian background:
 * 1. GSAP-driven slow thermal glow drift (GPU transform only)
 * 2. Lightweight <canvas> warm-stone & muted-ember drift field
 * Automatically pauses when tab is hidden and stops motion under prefers-reduced-motion.
 */
interface AmbientBackgroundProps {
  scheme?: 'light' | 'dark';
}

export function AmbientBackground({ scheme = 'dark' }: AmbientBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const schemeRef = useRef<'light' | 'dark'>(scheme);
  schemeRef.current = scheme;

  // 1. GSAP slow breathing thermal light drift
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl1 = gsap.to('.ambient-orb-primary', {
          xPercent: 8,
          yPercent: 6,
          scale: 1.06,
          duration: 14,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });

        const tl2 = gsap.to('.ambient-orb-secondary', {
          xPercent: -9,
          yPercent: -7,
          scale: 1.08,
          duration: 18,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });

        const handleVisibility = () => {
          if (document.hidden) {
            tl1.pause();
            tl2.pause();
          } else {
            tl1.resume();
            tl2.resume();
          }
        };

        document.addEventListener('visibilitychange', handleVisibility);
        return () => {
          document.removeEventListener('visibilitychange', handleVisibility);
        };
      });
    },
    { scope: containerRef }
  );

  // 2. Canvas micro-motes + subtle hairline waveform traces
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;
    let width = 0;
    let height = 0;
    let rafId = 0;
    let pointer = { x: -9999, y: -9999, active: false };

    const particles: Particle[] = [];

    const initParticles = () => {
      const targetCount = width < 768 ? 20 : 40;
      particles.length = 0;
      for (let i = 0; i < targetCount; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.2,
          vy: -0.07 - Math.random() * 0.16,
          radius: 0.9 + Math.random() * 1.35,
          alpha: 0.12 + Math.random() * 0.32,
          isEmber: i % 3 === 0,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initParticles();
    };

    const drawFrame = (timeSec: number, animate: boolean) => {
      ctx.clearRect(0, 0, width, height);

      // Subtle drifting horizon curves in deep obsidian slate + faint ember
      for (let ribbon = 0; ribbon < 2; ribbon++) {
        ctx.beginPath();
        const baseY = height * (ribbon === 0 ? 0.32 : 0.72);
        const amp = ribbon === 0 ? 22 : 28;
        const speed = ribbon === 0 ? 0.25 : -0.18;

        for (let x = 0; x <= width; x += 40) {
          const wave =
            Math.sin(x * 0.0032 + timeSec * speed + ribbon * 1.8) * amp +
            Math.cos(x * 0.0015 - timeSec * 0.14) * 10;
          const y = baseY + wave;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        const isLight = schemeRef.current === 'light';
        ctx.strokeStyle =
          ribbon === 0
            ? isLight
              ? 'rgba(222, 88, 18, 0.11)'
              : 'rgba(224, 109, 59, 0.065)'
            : isLight
              ? 'rgba(24, 20, 17, 0.055)'
              : 'rgba(236, 232, 225, 0.035)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Draw & update subtle floating motes
      const isLight = schemeRef.current === 'light';
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (animate) {
          p.x += p.vx + Math.sin(timeSec * 0.5 + p.phase) * 0.08;
          p.y += p.vy;

          if (p.y < -12) {
            p.y = height + 12;
            p.x = Math.random() * width;
          }
          if (p.x < -12) p.x = width + 12;
          if (p.x > width + 12) p.x = -12;
        }

        let drawAlpha = p.alpha;
        if (pointer.active) {
          const dx = pointer.x - p.x;
          const dy = pointer.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 150) {
            const proximity = 1 - dist / 150;
            drawAlpha = Math.min(0.75, p.alpha + proximity * 0.35);
            if (dist < 120) {
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(pointer.x, pointer.y);
              ctx.strokeStyle = isLight
                ? `rgba(222, 88, 18, ${proximity * 0.16})`
                : `rgba(224, 109, 59, ${proximity * 0.11})`;
              ctx.lineWidth = 0.8;
              ctx.stroke();
            }
          }
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.isEmber
          ? isLight
            ? `rgba(222, 88, 18, ${drawAlpha * 0.85})`
            : `rgba(224, 109, 59, ${drawAlpha})`
          : isLight
            ? `rgba(68, 60, 52, ${drawAlpha * 0.35})`
            : `rgba(236, 232, 225, ${drawAlpha * 0.55})`;
        ctx.fill();
      }
    };

    const tick = (now: number) => {
      if (!document.hidden && !reducedMotion) {
        drawFrame(now * 0.001, true);
        rafId = requestAnimationFrame(tick);
      }
    };

    const startOrRenderStatic = () => {
      cancelAnimationFrame(rafId);
      if (reducedMotion) {
        drawFrame(0, false);
      } else if (!document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      pointer = { x: e.clientX, y: e.clientY, active: true };
    };
    const handlePointerLeave = () => {
      pointer.active = false;
    };
    const handleVisibility = () => {
      startOrRenderStatic();
    };
    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      startOrRenderStatic();
    };

    resize();
    startOrRenderStatic();

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave);
    document.addEventListener('visibilitychange', handleVisibility);
    motionQuery.addEventListener('change', handleMotionChange);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
      document.removeEventListener('visibilitychange', handleVisibility);
      motionQuery.removeEventListener('change', handleMotionChange);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      {/* Subtle GPU-composited thermal / liquid caustic pools */}
      <div
        className="ambient-orb-primary"
        style={{
          position: 'absolute',
          top: '-18%',
          right: '-10%',
          width: 'min(62vw, 760px)',
          height: 'min(62vw, 760px)',
          borderRadius: '50%',
          background:
            scheme === 'light'
              ? 'radial-gradient(circle, rgba(255, 138, 66, 0.34) 0%, rgba(255, 184, 120, 0.14) 45%, transparent 72%)'
              : 'radial-gradient(circle, rgba(224, 109, 59, 0.14) 0%, rgba(160, 65, 28, 0.04) 45%, transparent 72%)',
          willChange: 'transform',
        }}
      />

      <div
        className="ambient-orb-secondary"
        style={{
          position: 'absolute',
          bottom: '-22%',
          left: '-12%',
          width: 'min(66vw, 820px)',
          height: 'min(66vw, 820px)',
          borderRadius: '50%',
          background:
            scheme === 'light'
              ? 'radial-gradient(circle, rgba(96, 178, 245, 0.28) 0%, rgba(145, 212, 232, 0.11) 46%, transparent 74%)'
              : 'radial-gradient(circle, rgba(196, 88, 40, 0.11) 0%, rgba(84, 34, 15, 0.04) 46%, transparent 74%)',
          willChange: 'transform',
        }}
      />

      {scheme === 'light' && (
        <div
          style={{
            position: 'absolute',
            top: '28%',
            left: '24%',
            width: 'min(48vw, 560px)',
            height: 'min(48vw, 560px)',
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(255, 194, 145, 0.22) 0%, rgba(235, 224, 248, 0.12) 48%, transparent 74%)',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Interactive hairline wave & ember particle layer */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          inset: 0,
          display: 'block',
        }}
      />
    </div>
  );
}
