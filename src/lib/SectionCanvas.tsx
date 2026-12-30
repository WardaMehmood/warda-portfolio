import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import type { CanvasProps } from '@react-three/fiber';

const Canvas = lazy(() => import('./canvas').then((m) => ({ default: m.Canvas })));

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

type Props = CanvasProps & { fallback?: ReactNode; className?: string; label?: string };

/**
 * A 3D canvas that exists only while its section is near the screen, and only
 * draws while it is visible. Seven always-on canvases would be too heavy.
 * State that must survive scrolling away belongs in the section, not in here.
 */
export function SectionCanvas({ fallback = null, className, label, children, ...canvas }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const a = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '70% 0px' });
    const b = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    a.observe(box.current!);
    b.observe(box.current!);
    return () => {
      a.disconnect();
      b.disconnect();
    };
  }, []);

  return (
    <div ref={box} className={className} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {near && (
        <Guard fallback={fallback}>
          <Suspense fallback={null}>
            <Canvas dpr={[1, 1.75]} frameloop={visible ? 'always' : 'never'} {...canvas}>
              <Suspense fallback={null}>{children}</Suspense>
            </Canvas>
          </Suspense>
        </Guard>
      )}
    </div>
  );
}
