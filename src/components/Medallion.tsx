import Svg, { Circle, Defs, Ellipse, LinearGradient, Stop } from 'react-native-svg';
import { View } from 'react-native';
import type { Glyph } from '@/lib/achievements';
import { C } from '@/lib/theme';
import { Icon, IconName } from './Icons';

/** Medaglia del traguardo: sbloccata è una goccia di vetro azzurra, bloccata è un'incisione. */
export function Medallion({ glyph, unlocked, size = 64, progress = 0 }: { glyph: Glyph; unlocked: boolean; size?: number; progress?: number }) {
  const r = size / 2;
  const id = `med-${glyph}-${size}`;
  const ring = r - 2;
  const circ = 2 * Math.PI * ring;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Defs>
          <LinearGradient id={id} x1="0.2" y1="0" x2="0.8" y2="1">
            <Stop offset="0" stopColor="#A9E2FF" />
            <Stop offset="0.5" stopColor={C.dot} />
            <Stop offset="1" stopColor={C.waterDeep} />
          </LinearGradient>
        </Defs>
        {unlocked ? (
          <>
            <Circle cx={r} cy={r} r={r} fill={`url(#${id})`} />
            <Ellipse cx={r} cy={r * 0.52} rx={r * 0.62} ry={r * 0.3} fill="rgba(255,255,255,0.28)" />
            <Circle cx={r} cy={r} r={r - 1} stroke="rgba(255,255,255,0.6)" strokeWidth={1.5} fill="none" />
          </>
        ) : (
          <>
            <Circle cx={r} cy={r} r={r - 1} fill="rgba(255,255,255,0.55)" stroke={C.hairline} strokeWidth={1} />
            {progress > 0 ? (
              <Circle
                cx={r}
                cy={r}
                r={ring}
                stroke={C.dot}
                strokeWidth={2.5}
                strokeLinecap="round"
                fill="none"
                strokeDasharray={`${circ * progress} ${circ}`}
                transform={`rotate(-90 ${r} ${r})`}
              />
            ) : null}
          </>
        )}
      </Svg>
      <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={glyph as IconName} size={size * 0.44} color={unlocked ? '#FFFFFF' : C.muted} stroke={unlocked ? 2 : 1.6} />
      </View>
    </View>
  );
}
