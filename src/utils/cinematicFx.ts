import { animate, stagger, utils } from 'animejs';

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Fires a lightweight, GPU-only game-HUD ember particle burst + sonar shockwave
 * anchored to viewport coordinates (defaults to top-center).
 */
export function triggerEmberBurst(
  originX?: number,
  originY?: number,
  tone: 'orange' | 'emerald' = 'emerald'
): void {
  if (typeof document === 'undefined' || prefersReducedMotion()) return;

  const x = originX ?? window.innerWidth * 0.5;
  const y = originY ?? window.innerHeight * 0.28;

  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  Object.assign(host.style, {
    position: 'fixed',
    inset: '0',
    pointerEvents: 'none',
    zIndex: '120',
    overflow: 'hidden',
  });
  document.body.appendChild(host);

  // Expanding HUD sonar ring
  const ring = document.createElement('div');
  Object.assign(ring.style, {
    position: 'fixed',
    left: `${x}px`,
    top: `${y}px`,
    width: '28px',
    height: '28px',
    marginLeft: '-14px',
    marginTop: '-14px',
    borderRadius: '50%',
    border: `1.5px solid ${tone === 'emerald' ? '#2BD488' : '#FF7B29'}`,
  });
  host.appendChild(ring);

  animate(ring, {
    scale: [0.3, 3.6],
    opacity: [0.85, 0],
    duration: 560,
    ease: 'outExpo',
  });

  // 16 geometric spark shards
  const shards: HTMLSpanElement[] = [];
  const palette =
    tone === 'emerald'
      ? ['#2BD488', '#74F2B7', '#FF7B29', '#F6F3EE']
      : ['#FF7B29', '#FFA01C', '#2BD488', '#F6F3EE'];

  for (let i = 0; i < 16; i++) {
    const shard = document.createElement('span');
    const size = i % 3 === 0 ? 7 : 5;
    Object.assign(shard.style, {
      position: 'fixed',
      left: `${x}px`,
      top: `${y}px`,
      width: `${size}px`,
      height: `${size}px`,
      marginLeft: `${-size / 2}px`,
      marginTop: `${-size / 2}px`,
      borderRadius: i % 2 === 0 ? '50%' : '2px',
      backgroundColor: palette[i % palette.length],
    });
    host.appendChild(shard);
    shards.push(shard);
  }

  animate(shards, {
    translateX: () => {
      const angle = utils.random(0, 360) * (Math.PI / 180);
      const dist = utils.random(42, 128);
      return Math.cos(angle) * dist;
    },
    translateY: () => {
      const angle = utils.random(0, 360) * (Math.PI / 180);
      const dist = utils.random(42, 128);
      return Math.sin(angle) * dist + 14;
    },
    rotate: () => utils.random(-180, 180),
    scale: [1.1, 0],
    opacity: [1, 0],
    duration: () => utils.random(520, 820),
    delay: stagger(14),
    ease: 'outExpo',
    onComplete: () => {
      host.remove();
    },
  });
}
