import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Svg, { ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';
import { C, F } from '@/lib/theme';

/** Forma della goccia (viewBox 200 × 240). */
const DROP = 'M100 10 C88 36 28 96 28 150 C28 192 60 228 100 228 C140 228 172 192 172 150 C172 96 112 36 100 10 Z';
const TOP = 22; // y in cui la goccia è "piena"
const BOTTOM = 228;

/**
 * Molla smorzata scritta a mano: l'acqua dentro la goccia sale, supera appena
 * il livello e si assesta. Funziona ovunque perché aggiorna lo stato in JS.
 */
function useSpringLevel(target: number, intro: boolean) {
  const [v, setV] = useState(intro ? 0 : target);
  const from = useRef(intro ? 0 : target);
  const cur = useRef(v);
  useEffect(() => {
    from.current = cur.current;
    const zeta = 0.55;
    const omega = 8.5;
    const wd = omega * Math.sqrt(1 - zeta * zeta);
    const start = Date.now() + (intro && from.current === 0 ? 250 : 0);
    let raf = 0;
    const tick = () => {
      const t = Math.max((Date.now() - start) / 1000, 0);
      const e = Math.exp(-zeta * omega * t);
      const x = 1 - e * (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t));
      const val = from.current + (target - from.current) * x;
      cur.current = val;
      setV(val);
      if (t < 2.2) raf = requestAnimationFrame(tick);
      else {
        cur.current = target;
        setV(target);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]); // eslint-disable-line react-hooks/exhaustive-deps
  return v;
}

/** Fase dell'onda e respiro, aggiornati a ~30 fps. */
function useAmbient() {
  const [t, setT] = useState(0);
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const start = Date.now();
    const tick = () => {
      const now = Date.now();
      if (now - last > 33) {
        last = now;
        setT((now - start) / 1000);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return t;
}

/** Sbatte le palpebre ogni tanto. */
function useBlink() {
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const loop = () => {
      timer = setTimeout(() => {
        if (!alive) return;
        setClosed(true);
        timer = setTimeout(() => {
          if (!alive) return;
          setClosed(false);
          loop();
        }, 140);
      }, 2600 + Math.random() * 2400);
    };
    loop();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, []);
  return closed;
}

type Props = {
  /** 0..1 (oltre 1 resta piena) */
  progress: number;
  size?: number;
  showPercent?: boolean;
  intro?: boolean;
  id?: string;
};

/** La mascotte di Sipp: una goccia di vetro che si riempie e cambia espressione. */
export function Mascot({ progress, size = 180, showPercent = true, intro = true, id = 'm' }: Props) {
  const target = Math.min(Math.max(progress, 0), 1);
  const level = useSpringLevel(target, intro);
  const t = useAmbient();
  const blink = useBlink();

  const y = BOTTOM - (BOTTOM - TOP) * Math.min(Math.max(level, 0), 1.06);
  const amp = 3.2;
  let wave = `M0 ${y}`;
  for (let x = 0; x <= 200; x += 10) wave += ` L${x} ${(y + Math.sin(x / 26 + t * 2.4) * amp).toFixed(1)}`;
  wave += ' L200 240 L0 240 Z';
  let back = `M0 ${y - 4}`;
  for (let x = 0; x <= 200; x += 10) back += ` L${x} ${(y - 4 + Math.sin(x / 30 - t * 1.8 + 1.5) * amp).toFixed(1)}`;
  back += ' L200 240 L0 240 Z';

  const happy = target >= 1;
  const sleepy = target === 0;
  const bob = Math.sin(t * 1.6) * 3; // galleggia
  const pct = Math.round(progress * 100);
  const pctY = 196;
  const pctOnWater = y < pctY - 14;

  // occhi
  const eyeY = 140;
  const eyes = happy ? (
    <>
      <Path d="M68 142 q9 -11 18 0" stroke={C.ink} strokeWidth={5} strokeLinecap="round" fill="none" />
      <Path d="M114 142 q9 -11 18 0" stroke={C.ink} strokeWidth={5} strokeLinecap="round" fill="none" />
    </>
  ) : blink || sleepy ? (
    <>
      <Path d={`M69 ${eyeY} h16`} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
      <Path d={`M115 ${eyeY} h16`} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
    </>
  ) : (
    <>
      <Ellipse cx={77} cy={eyeY} rx={6.5} ry={9} fill={C.ink} />
      <Ellipse cx={123} cy={eyeY} rx={6.5} ry={9} fill={C.ink} />
      <Ellipse cx={79} cy={eyeY - 3.5} rx={2.2} ry={2.6} fill="#FFFFFF" />
      <Ellipse cx={125} cy={eyeY - 3.5} rx={2.2} ry={2.6} fill="#FFFFFF" />
    </>
  );
  const mouth = happy ? (
    <Path d="M88 156 q12 16 24 0 Z" fill={C.ink} stroke={C.ink} strokeWidth={3} strokeLinejoin="round" />
  ) : sleepy ? (
    <Path d="M94 160 q6 4 12 0" stroke={C.ink} strokeWidth={4.5} strokeLinecap="round" fill="none" />
  ) : (
    <Path d="M89 155 q11 12 22 0" stroke={C.ink} strokeWidth={4.5} strokeLinecap="round" fill="none" />
  );

  return (
    <View style={{ width: size, height: size * 1.2, transform: [{ translateY: bob }] }}>
      <Svg width={size} height={size * 1.2} viewBox="0 0 200 240">
        <Defs>
          <ClipPath id={`${id}-clip`}>
            <Path d={DROP} />
          </ClipPath>
          <LinearGradient id={`${id}-water`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={C.waterTop} />
            <Stop offset="0.55" stopColor={C.waterMid} />
            <Stop offset="1" stopColor={C.waterDeep} />
          </LinearGradient>
          <RadialGradient id={`${id}-glass`} cx="40%" cy="35%" r="75%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.95} />
            <Stop offset="1" stopColor="#D9ECFF" stopOpacity={0.9} />
          </RadialGradient>
        </Defs>

        {/* vetro */}
        <Path d={DROP} fill={`url(#${id}-glass)`} />
        {/* acqua */}
        <G clipPath={`url(#${id}-clip)`}>
          {level > 0.005 ? (
            <>
              <Path d={back} fill={C.aqua} opacity={0.55} />
              <Path d={wave} fill={`url(#${id}-water)`} />
            </>
          ) : null}
        </G>
        {/* riflesso */}
        <Path d="M66 70 C56 86 48 102 45 118" stroke="rgba(255,255,255,0.9)" strokeWidth={7} strokeLinecap="round" fill="none" />
        {/* bordo */}
        <Path d={DROP} fill="none" stroke="rgba(10,149,255,0.28)" strokeWidth={2.5} />

        {/* viso */}
        {eyes}
        <Ellipse cx={62} cy={160} rx={11} ry={7} fill="#FF8FA3" opacity={0.65} />
        <Ellipse cx={138} cy={160} rx={11} ry={7} fill="#FF8FA3" opacity={0.65} />
        {mouth}

        {showPercent ? (
          <SvgText
            x={100}
            y={pctY + 10}
            textAnchor="middle"
            fontFamily={F.heavy}
            fontSize={30}
            fill={pctOnWater ? '#FFFFFF' : C.ink}
          >
            {`${pct}%`}
          </SvgText>
        ) : null}
      </Svg>
    </View>
  );
}
