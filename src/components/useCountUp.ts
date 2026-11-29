import { useEffect, useRef, useState } from 'react';
import { bezier, easeOutJS } from '@/lib/bezier';

/**
 * Numero che scorre verso il nuovo valore con la stessa curva del resto dell'app.
 * Con `startFrom` all'apertura parte da quel valore (es. 0) e usa `firstDuration`.
 */
export function useCountUp(
  value: number,
  duration = 750,
  opts?: { startFrom?: number; firstDuration?: number; firstDelay?: number; firstCurve?: [number, number, number, number] }
): number {
  const initial = opts?.startFrom ?? value;
  const [shown, setShown] = useState(initial);
  const from = useRef(initial);
  const current = useRef(initial);
  const first = useRef(true);
  const firstDuration = opts?.firstDuration ?? duration;
  useEffect(() => {
    from.current = current.current;
    const isFirst = first.current;
    const d = isFirst ? firstDuration : duration;
    const curve = isFirst && opts?.firstCurve ? bezier(...opts.firstCurve) : easeOutJS;
    first.current = false;
    const start = Date.now() + (isFirst ? opts?.firstDelay ?? 0 : 0);
    let raf = 0;
    const tick = () => {
      const p = Math.min(Math.max((Date.now() - start) / d, 0), 1);
      const v = from.current + (value - from.current) * curve(p);
      current.current = v;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]); // eslint-disable-line react-hooks/exhaustive-deps
  return shown;
}
