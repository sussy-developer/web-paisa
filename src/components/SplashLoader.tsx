import { useEffect, useRef } from 'react';
import { animate, createScope, createTimeline, svg } from 'animejs';
import { motion } from 'motion/react';
import { prefersReducedMotion } from '../utils/cinematicFx';

interface SplashLoaderProps {
  message?: string;
}

export function SplashLoader({
  message = 'Connecting to Cognito & DynamoDB...',
}: SplashLoaderProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!rootRef.current || prefersReducedMotion()) return;

    const scope = createScope({ root: rootRef }).add(() => {
      createTimeline({ defaults: { ease: 'outExpo' } })
        .add(svg.createDrawable('.splash-stroke'), {
          draw: ['0 0', '0 1'],
          duration: 760,
        })
        .add(
          '.splash-title-reveal',
          {
            translateY: [14, 0],
            opacity: [0, 1],
            duration: 500,
          },
          '-=360'
        );

      animate('.splash-bar-fill', {
        scaleX: [0.08, 1],
        duration: 920,
        ease: 'inOutQuart',
      });
    });

    return () => scope.revert();
  }, []);

  return (
    <motion.main
      ref={rootRef}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        minHeight: '100dvh',
        display: 'grid',
        placeItems: 'center',
        background: 'var(--bg-canvas)',
        padding: '1.5rem',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '1.15rem',
          width: 'min(290px, 100%)',
          textAlign: 'center',
        }}
      >
        {/* Anime.js SVG Emblem Trace */}
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: 20,
            background: 'var(--accent-soft)',
            border: '1px solid var(--accent-border)',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <svg viewBox="0 0 48 48" width="40" height="40" fill="none" aria-hidden="true">
            <rect
              className="splash-stroke"
              x="7"
              y="12"
              width="34"
              height="24"
              rx="6"
              stroke="var(--accent)"
              strokeWidth="2.4"
            />
            <path
              className="splash-stroke"
              d="M7 20H41"
              stroke="var(--emerald)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="33" cy="28" r="2.6" fill="var(--accent)" />
          </svg>
        </div>

        <div className="splash-title-reveal">
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1.45rem',
              fontWeight: 600,
              letterSpacing: '-0.02em',
            }}
          >
            Paisa Ledger
          </h1>
          <p style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', marginTop: '0.25rem' }}>
            {message}
          </p>
        </div>

        {/* Sleek Ember Progress Track */}
        <div
          style={{
            width: '100%',
            height: 3,
            borderRadius: 999,
            background: 'var(--border-hairline)',
            overflow: 'hidden',
          }}
          role="progressbar"
          aria-label="Loading application"
        >
          <div
            className="splash-bar-fill"
            style={{
              width: '100%',
              height: '100%',
              transformOrigin: 'left center',
              background: 'linear-gradient(90deg, var(--accent), var(--emerald))',
              borderRadius: 999,
            }}
          />
        </div>
      </div>
    </motion.main>
  );
}
