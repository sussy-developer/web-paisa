import { useEffect, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
} from 'motion/react';

type CursorVariant = 'default' | 'interactive' | 'text';

interface Ripple {
  id: number;
  x: number;
  y: number;
}

const INTERACTIVE_SELECTOR =
  'button, a, [role="tab"], [role="button"], summary, label, .ledger-row';
const TEXT_INPUT_SELECTOR = 'input:not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]';

/**
 * Spring-driven precision aperture ring + subtle click ripple that accompanies
 * the pointer on fine-pointer desktop devices while honoring prefers-reduced-motion.
 */
export function AnimatedCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [variant, setVariant] = useState<CursorVariant>('default');
  const [pressed, setPressed] = useState(false);
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);

  const ringX = useSpring(rawX, { stiffness: 520, damping: 38, mass: 0.4 });
  const ringY = useSpring(rawY, { stiffness: 520, damping: 38, mass: 0.4 });

  useEffect(() => {
    const fineQuery = window.matchMedia('(pointer: fine) and (hover: hover)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const updateEnabled = () => {
      setEnabled(fineQuery.matches && !motionQuery.matches);
    };

    updateEnabled();
    fineQuery.addEventListener('change', updateEnabled);
    motionQuery.addEventListener('change', updateEnabled);

    return () => {
      fineQuery.removeEventListener('change', updateEnabled);
      motionQuery.removeEventListener('change', updateEnabled);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const resolveVariant = (target: EventTarget | null): CursorVariant => {
      if (!(target instanceof Element)) return 'default';
      if (target.closest(TEXT_INPUT_SELECTOR)) return 'text';
      if (target.closest(INTERACTIVE_SELECTOR)) return 'interactive';
      return 'default';
    };

    const handleMove = (e: PointerEvent) => {
      rawX.set(e.clientX);
      rawY.set(e.clientY);
      setVisible(true);
      const next = resolveVariant(e.target);
      setVariant((prev) => (prev === next ? prev : next));
    };

    const handleDown = (e: PointerEvent) => {
      setPressed(true);
      const id = Date.now() + Math.random();
      setRipples((prev) => [...prev.slice(-3), { id, x: e.clientX, y: e.clientY }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 460);
    };

    const handleUp = () => setPressed(false);
    const handleLeave = () => {
      setVisible(false);
      setPressed(false);
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerdown', handleDown, { passive: true });
    window.addEventListener('pointerup', handleUp, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    window.addEventListener('blur', handleLeave);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointerup', handleUp);
      document.removeEventListener('mouseleave', handleLeave);
      window.removeEventListener('blur', handleLeave);
    };
  }, [enabled, rawX, rawY]);

  if (!enabled) return null;

  const ringScale = pressed
    ? 0.82
    : variant === 'interactive'
      ? 1.42
      : variant === 'text'
        ? 0.65
        : 1;

  const ringOpacity = !visible ? 0 : variant === 'text' ? 0.16 : 1;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 90,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      {/* Trailing spring aperture ring */}
      <motion.div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          x: ringX,
          y: ringY,
          translateX: '-50%',
          translateY: '-50%',
          width: 32,
          height: 32,
          borderRadius: '50%',
          border:
            variant === 'interactive'
              ? '1.5px solid rgba(224, 109, 59, 0.72)'
              : '1px solid rgba(236, 232, 225, 0.28)',
          backgroundColor:
            variant === 'interactive'
              ? 'rgba(224, 109, 59, 0.08)'
              : 'rgba(236, 232, 225, 0.015)',
        }}
        animate={{
          scale: ringScale,
          opacity: ringOpacity,
        }}
        transition={{
          scale: { type: 'spring', stiffness: 420, damping: 28 },
          opacity: { duration: 0.16 },
        }}
      />

      {/* Crisp ember click pulse ripples */}
      <AnimatePresence>
        {ripples.map((r) => (
          <motion.span
            key={r.id}
            initial={{ opacity: 0.55, scale: 0.35 }}
            animate={{ opacity: 0, scale: 1.75 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            style={{
              position: 'fixed',
              top: r.y,
              left: r.x,
              width: 36,
              height: 36,
              marginTop: -18,
              marginLeft: -18,
              borderRadius: '50%',
              border: '1px solid rgba(224, 109, 59, 0.65)',
            }}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
