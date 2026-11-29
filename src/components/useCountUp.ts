import { useEffect, useRef, useState } from 'react';
import { easeOutJS } from '@/lib/bezier';

/** Numero che scorre verso il nuovo valore con la stessa curva del resto dell'app. */
export function useCountUp(value: number, duration = 750): number {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  const current = useRef(value);
  useEffect(() => {
    from.current = current.current;
    const start = Date.now();
    let raf = 0;
    const tick = () => {
      const p = Math.min((Date.now() - start) / duration, 1);
      const v = from.current + (value - from.current) * easeOutJS(p);
      current.current = v;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return shown;
}
