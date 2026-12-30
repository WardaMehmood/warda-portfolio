import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { reducedMotion } from '../../lib/SectionCanvas';

/** Shared, mutable position of the bus, in stops. The planet and the cards both read it, so they always agree. */
export type Ride = { pos: number; vel: number; target: number; dragging: boolean; moved: boolean };

export const wrap = (d: number, n: number) => ((((d + n / 2) % n) + n) % n) - n / 2;

export function useRide(count: number, paint: (pos: number) => void) {
  const ride = useRef<Ride>({ pos: 0, vel: 0, target: 0, dragging: false, moved: false }).current;
  const [active, setActive] = useState(0);
  const raf = useRef(0);
  const last = useRef(0);
  const drag = useRef<{ id: number; x: number; from: number; t: number; v: number; dx: number; per: number } | null>(null);
  const draw = useRef(paint);
  draw.current = paint;

  const run = useCallback(() => {
    if (raf.current) return;
    last.current = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.032, (now - last.current) / 1000);
      last.current = now;
      if (!ride.dragging) {
        if (reducedMotion) {
          ride.pos = ride.target;
          ride.vel = 0;
        } else {
          ride.vel += ((ride.target - ride.pos) * 24 - ride.vel * 9.4) * dt;
          ride.vel = Math.max(-4.5, Math.min(4.5, ride.vel));
          ride.pos += ride.vel * dt;
          if (Math.abs(ride.target - ride.pos) < 0.0008 && Math.abs(ride.vel) < 0.004) {
            ride.pos = ride.target;
            ride.vel = 0;
          }
        }
      }
      draw.current(ride.pos);
      raf.current = ride.dragging || ride.pos !== ride.target ? requestAnimationFrame(frame) : 0;
    };
    raf.current = requestAnimationFrame(frame);
  }, [ride]);

  useEffect(() => {
    draw.current(ride.pos);
    return () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [ride]);

  const steer = useCallback(
    (target: number) => {
      ride.target = target;
      setActive(((target % count) + count) % count);
      run();
    },
    [count, ride, run],
  );
  const step = useCallback((n: number) => steer(ride.target + n), [ride, steer]);
  const goTo = useCallback((i: number) => steer(ride.target + Math.round(wrap(i - ride.target, count))), [count, ride, steer]);

  const dragProps = useMemo(() => {
    const end = (e: PointerEvent<HTMLElement>, cancelled: boolean) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      drag.current = null;
      if (!ride.dragging) return;
      ride.dragging = false;
      const flick = performance.now() - d.t < 90 ? d.v : 0;
      let to = Math.round(ride.pos + flick * 0.22);
      if (to === Math.round(d.from) && Math.abs(d.dx) > 40) to -= Math.sign(d.dx);
      steer(cancelled ? Math.round(ride.pos) : to);
      // The click that ends a drag arrives after this event.
      setTimeout(() => (ride.moved = false), 60);
    };
    return {
      onPointerDown(e: PointerEvent<HTMLElement>) {
        if (e.button || drag.current) return;
        ride.moved = false;
        drag.current = { id: e.pointerId, x: e.clientX, from: ride.pos, t: 0, v: 0, dx: 0, per: window.innerWidth < 860 ? 170 : 250 };
      },
      onPointerMove(e: PointerEvent<HTMLElement>) {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const dx = e.clientX - d.x;
        if (!ride.dragging) {
          if (Math.abs(dx) < 7) return;
          ride.dragging = ride.moved = true;
          d.x = e.clientX;
          d.from = ride.pos;
          d.t = performance.now();
          e.currentTarget.setPointerCapture(e.pointerId);
          run();
          return;
        }
        const now = performance.now();
        const pos = d.from - dx / d.per;
        d.v = d.v * 0.6 + ((pos - ride.pos) / Math.max(0.004, (now - d.t) / 1000)) * 0.4;
        d.t = now;
        d.dx = dx;
        ride.vel = d.v;
        ride.pos = pos;
      },
      onPointerUp: (e: PointerEvent<HTMLElement>) => end(e, false),
      onPointerCancel: (e: PointerEvent<HTMLElement>) => end(e, true),
    };
  }, [ride, run, steer]);

  return { ride, active, step, goTo, dragProps };
}
