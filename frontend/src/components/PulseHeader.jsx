import { useEffect, useRef } from 'react';
import './PulseHeader.css';

/**
 * The signature element: an oscilloscope-style line that reads as the
 * "vital sign" of whatever page is being audited. It idles with a soft
 * heartbeat, quickens while a scan is running, and settles into a colored
 * spike reflecting the outcome (green = healthy page, amber = mild issues,
 * red = broken). This is the one place the design spends its personality.
 *
 * @param {{ state: 'idle' | 'scanning' | 'good' | 'warn' | 'bad' }} props
 */
export function PulseHeader({ state }) {
  const pathRef = useRef(null);

  useEffect(() => {
    // Nudge the SVG line's animation duration based on state, so
    // "scanning" visibly speeds up rather than just changing color.
    const el = pathRef.current;
    if (!el) return;
    el.style.animationDuration = state === 'scanning' ? '0.6s' : '2.4s';
  }, [state]);

  return (
    <div className={`pulse-header pulse-header--${state}`}>
      <svg viewBox="0 0 600 80" preserveAspectRatio="none" className="pulse-svg">
        <path
          ref={pathRef}
          className="pulse-line"
          d="M0,40 L140,40 L162,40 L172,10 L184,70 L196,20 L208,40 L230,40 L600,40"
          fill="none"
        />
      </svg>
    </div>
  );
}
