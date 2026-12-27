'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { paletteOf } from '@/lib/dyes';

/* One stripe per thread, oldest to newest, in a single row that scrolls sideways. */
const colour = (dye) => (dye === 'turmeric' ? paletteOf(dye).bg : paletteOf(dye).c1);

export default function Bolt({ threads }) {
  const strip = useRef(null);
  const motion = useRef({ goal: 0, raf: 0, drag: null, moved: false });
  const [label, setLabel] = useState('');

  // eases towards the goal at the same speed on 60, 90 or 120 Hz screens
  const glide = (x) => {
    const el = strip.current, m = motion.current;
    m.goal = Math.max(0, Math.min(el.scrollWidth - el.clientWidth, x));
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { el.scrollLeft = m.goal; return; }
    if (m.raf) return;
    let last = performance.now();
    const step = (now) => {
      const d = m.goal - el.scrollLeft;
      const move = d * (1 - Math.exp(-Math.min(now - last, 50) / 90));
      last = now;
      if (Math.abs(d) < 1.5) { el.scrollLeft = m.goal; m.raf = 0; return; }
      el.scrollLeft += Math.abs(move) < 1 ? Math.sign(d) : move;
      m.raf = requestAnimationFrame(step);
    };
    m.raf = requestAnimationFrame(step);
  };
  const from = () => (motion.current.raf ? motion.current.goal : strip.current.scrollLeft);
  const stop = () => { cancelAnimationFrame(motion.current.raf); motion.current.raf = 0; };

  useEffect(() => {
    const el = strip.current;
    el.scrollLeft = el.scrollWidth; // open on the newest threads
    const wheel = (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // zoom and trackpad swipes stay native
      const d = e.deltaY * (e.deltaMode ? 30 : 1), at = from(), max = el.scrollWidth - el.clientWidth;
      if ((d < 0 && at <= 0) || (d > 0 && at >= max - 1)) return; // at an end, the page scrolls as usual
      e.preventDefault();
      glide(at + d);
    };
    const move = (e) => {
      const m = motion.current;
      if (!m.drag) return;
      const dx = e.clientX - m.drag.x;
      if (Math.abs(dx) > 4) { m.moved = true; stop(); el.scrollLeft = m.drag.left - dx; }
    };
    const up = () => { motion.current.drag = null; };
    el.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => { stop(); el.removeEventListener('wheel', wheel); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  }, [threads.length]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="bolt wrap" aria-labelledby="bolt-h">
      <h2 id="bolt-h" className="sec-title">The cloth on the loom</h2>
      <p className="bolt-sub">{threads.length} threads woven. Every stripe is one of them.</p>
      <ol
        ref={strip}
        className="bolt-strip"
        onMouseLeave={() => setLabel('')}
        onBlur={() => setLabel('')}
        onPointerDown={(e) => { motion.current.moved = false; if (e.pointerType === 'mouse') motion.current.drag = { x: e.clientX, left: strip.current.scrollLeft }; }}
        onClickCapture={(e) => { if (motion.current.moved) { e.preventDefault(); e.stopPropagation(); } }}
        onDragStart={(e) => e.preventDefault()}
      >
        {[...threads].reverse().map((t) => {
          const name = `${t.title} (${t.category})`;
          return (
            <li key={t.slug}>
              <Link href={`/threads/${t.slug}/`} style={{ background: colour(t.dye) }} aria-label={name} onMouseEnter={() => setLabel(name)} onFocus={() => setLabel(name)} />
            </li>
          );
        })}
      </ol>
      <p className="bolt-label" aria-hidden="true">{label}</p>
    </section>
  );
}
