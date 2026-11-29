import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { C } from '@/lib/theme';

export type IconName =
  | 'drop' | 'cup' | 'glass' | 'bottle' | 'flask' | 'flame' | 'chart' | 'trophy' | 'user'
  | 'target' | 'sunrise' | 'wave' | 'stack' | 'crown' | 'calendar' | 'balance' | 'ocean' | 'spark'
  | 'bell' | 'lock' | 'check' | 'chevronLeft' | 'chevronRight' | 'plus' | 'minus' | 'close' | 'undo' | 'widget'
  | 'espresso' | 'cappuccino' | 'tea' | 'milk' | 'juice' | 'can' | 'bean' | 'more';

type Props = { name: IconName; size?: number; color?: string; stroke?: number; fill?: string };

/** Icone disegnate su misura: tratto sottile, terminali arrotondati. */
export function Icon({ name, size = 24, color = C.ink, stroke = 1.8, fill }: Props) {
  const p = { stroke: color, strokeWidth: stroke, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  const f = fill ?? 'none';
  const body = (() => {
    switch (name) {
      case 'drop':
        return <Path {...p} fill={f} d="M12 3.2C12 3.2 5.8 9.7 5.8 14.1a6.2 6.2 0 0 0 12.4 0C18.2 9.7 12 3.2 12 3.2Z" />;
      case 'cup':
        return (
          <>
            <Path {...p} fill={f} d="M5 9h10v5.5A4.5 4.5 0 0 1 10.5 19h-1A4.5 4.5 0 0 1 5 14.5V9Z" />
            <Path {...p} d="M15 10.5h1.2a2.3 2.3 0 0 1 0 4.6H15" />
            <Path {...p} d="M8.5 3.8c0 1 .9 1.3.9 2.3M11.8 3.8c0 1 .9 1.3.9 2.3" />
          </>
        );
      case 'glass':
        return (
          <>
            <Path {...p} fill={f} d="M6.2 4.5h11.6l-1.5 14a2 2 0 0 1-2 1.8H9.7a2 2 0 0 1-2-1.8l-1.5-14Z" />
            <Path {...p} d="M6.9 10.5h10.2" />
          </>
        );
      case 'bottle':
        return (
          <>
            <Path {...p} d="M10 2.8h4" />
            <Path {...p} fill={f} d="M10.3 2.8v2.4c0 .8-.6 1.3-1.3 1.9-.9.8-1.5 1.8-1.5 3V19a2 2 0 0 0 2 2h5a2 2 0 0 0 2-2v-8.9c0-1.2-.6-2.2-1.5-3-.7-.6-1.3-1.1-1.3-1.9V2.8" />
            <Path {...p} d="M7.5 13h9" />
          </>
        );
      case 'flask':
        return (
          <>
            <Rect {...p} x={9.3} y={2.5} width={5.4} height={2.8} rx={1} />
            <Path {...p} fill={f} d="M8.2 5.3h7.6a2 2 0 0 1 2 2v12.2a2 2 0 0 1-2 2H8.2a2 2 0 0 1-2-2V7.3a2 2 0 0 1 2-2Z" />
            <Path {...p} d="M6.2 10.5h11.6M6.2 15.5h11.6" />
          </>
        );
      case 'flame':
        return <Path {...p} fill={f} d="M12 21.2c-3.7 0-6.4-2.6-6.4-6.1 0-2.8 1.7-4.8 3.3-6.5.4 1.6 1.2 2.6 2.3 3-.3-3.4 1.1-6.3 3.5-8.4.1 2.7 1.4 4.3 2.7 6 1.1 1.5 2 3.1 2 5.4 0 3.8-3.2 6.6-7.4 6.6Z" />;
      case 'chart':
        return <Path {...p} d="M6 20v-8M12 20V5M18 20v-5" />;
      case 'trophy':
        return (
          <>
            <Path {...p} fill={f} d="M8 4h8v5.2a4 4 0 0 1-8 0V4Z" />
            <Path {...p} d="M8 6H5.6a2.4 2.4 0 0 0 2.6 4M16 6h2.4a2.4 2.4 0 0 1-2.6 4M12 13.2V17M8.5 20.5h7M10 17h4" />
          </>
        );
      case 'user':
        return (
          <>
            <Circle {...p} fill={f} cx={12} cy={8.5} r={3.6} />
            <Path {...p} d="M5 20.2c.8-3.6 3.6-5.6 7-5.6s6.2 2 7 5.6" />
          </>
        );
      case 'target':
        return (
          <>
            <Circle {...p} cx={12} cy={12} r={8} />
            <Circle {...p} cx={12} cy={12} r={4.5} />
            <Circle {...p} fill={color} cx={12} cy={12} r={1.2} />
          </>
        );
      case 'sunrise':
        return <Path {...p} d="M4 17h16M7.5 17a4.5 4.5 0 0 1 9 0M12 6v3M5.6 9.6l1.8 1.8M18.4 9.6l-1.8 1.8M8 20.5h8" />;
      case 'wave':
        return (
          <Path
            {...p}
            d="M3 8.5c2 0 2.2-1.5 4.5-1.5S9.7 8.5 12 8.5s2.2-1.5 4.5-1.5S19 8.5 21 8.5M3 13c2 0 2.2-1.5 4.5-1.5S9.7 13 12 13s2.2-1.5 4.5-1.5S19 13 21 13M3 17.5c2 0 2.2-1.5 4.5-1.5s2.2 1.5 4.5 1.5 2.2-1.5 4.5-1.5 2.5 1.5 4.5 1.5"
          />
        );
      case 'stack':
        return (
          <>
            <Path {...p} d="M7 6.5h13M7 12h13M7 17.5h13" />
            <Circle cx={4} cy={6.5} r={1.1} fill={color} />
            <Circle cx={4} cy={12} r={1.1} fill={color} />
            <Circle cx={4} cy={17.5} r={1.1} fill={color} />
          </>
        );
      case 'crown':
        return <Path {...p} fill={f} d="M4 8.5l4 3.8 4-6 4 6 4-3.8-1.6 10H5.6L4 8.5Z" />;
      case 'calendar':
        return (
          <>
            <Rect {...p} x={4} y={5.5} width={16} height={14.5} rx={3} />
            <Path {...p} d="M4 10h16M8.5 3.5v4M15.5 3.5v4M9.2 15l2 2 3.8-3.8" />
          </>
        );
      case 'balance':
        return <Path {...p} d="M12 4v16M7.5 20h9M5 7.5h14M5 7.5l-2.6 6.2a2.9 2.9 0 0 0 5.2 0L5 7.5ZM19 7.5l-2.6 6.2a2.9 2.9 0 0 0 5.2 0L19 7.5Z" />;
      case 'ocean':
        return (
          <>
            <Path {...p} d="M12 3.2C12 3.2 5.8 9.7 5.8 14.1a6.2 6.2 0 0 0 12.4 0C18.2 9.7 12 3.2 12 3.2Z" />
            <Path {...p} d="M8.4 14.6c1.2 0 1.2-.9 2.4-.9s1.2.9 2.4.9 1.2-.9 2.4-.9" />
          </>
        );
      case 'spark':
        return <Path {...p} d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4M6 6l2.6 2.6M15.4 15.4 18 18M18 6l-2.6 2.6M8.6 15.4 6 18" />;
      case 'bell':
        return <Path {...p} fill={f} d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15l1.5-2ZM10 20.8a2 2 0 0 0 4 0" />;
      case 'lock':
        return (
          <>
            <Rect {...p} fill={f} x={5} y={10.5} width={14} height={10} rx={2.6} />
            <Path {...p} d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
          </>
        );
      case 'check':
        return <Path {...p} d="M5 12.5l4.5 4.5L19 7.5" />;
      case 'chevronLeft':
        return <Path {...p} d="M14.5 6l-6 6 6 6" />;
      case 'chevronRight':
        return <Path {...p} d="M9.5 6l6 6-6 6" />;
      case 'plus':
        return <Path {...p} d="M12 5v14M5 12h14" />;
      case 'minus':
        return <Path {...p} d="M5 12h14" />;
      case 'close':
        return <Path {...p} d="M6.5 6.5l11 11M17.5 6.5l-11 11" />;
      case 'undo':
        return <Path {...p} d="M9 6.5 4.5 11 9 15.5M4.5 11H15a4.5 4.5 0 0 1 0 9h-2" />;
      case 'espresso':
        return (
          <>
            <Path {...p} fill={f} d="M7 10h9v2.6a4.5 4.5 0 0 1-9 0V10Z" />
            <Path {...p} d="M16 11h.9a1.9 1.9 0 0 1 0 3.8H15.6M5 20h13.5" />
            <Path {...p} d="M10 4.5c0 .9.8 1.2.8 2.1M13 4.5c0 .9.8 1.2.8 2.1" />
          </>
        );
      case 'cappuccino':
        return (
          <>
            <Path {...p} fill={f} d="M4.8 11.2h12.4v1.6a6.2 6.2 0 0 1-12.4 0v-1.6Z" />
            <Path {...p} d="M5.6 11.2c-.2-1.7 1.3-2.8 2.8-2.3.6-1.5 2.8-1.9 3.9-.6 1.3-.7 3 .2 2.9 1.6 1-.1 1.6.6 1.3 1.3" />
            <Path {...p} d="M17.2 12.4h.6a1.9 1.9 0 0 1 0 3.8h-1.2M4 21h15" />
          </>
        );
      case 'tea':
        return (
          <>
            <Path {...p} fill={f} d="M5 10.5h11v3.2a5.5 5.5 0 0 1-11 0v-3.2Z" />
            <Path {...p} d="M16 11.5h1a2.1 2.1 0 0 1 0 4.2h-1.6M10.5 10.5V6.2" />
            <Rect {...p} x={9.2} y={3} width={2.6} height={3.2} rx={0.6} />
          </>
        );
      case 'milk':
        return (
          <>
            <Path {...p} fill={f} d="M8 8.5 10 4h4l2 4.5V20a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V8.5Z" />
            <Path {...p} d="M8 8.5h8M10 2.8h4M10.5 13.5c.9-.7 2.1-.7 3 0" />
          </>
        );
      case 'juice':
        return (
          <>
            <Path {...p} fill={f} d="M6.5 8h11l-1.3 11.5a2 2 0 0 1-2 1.8H9.8a2 2 0 0 1-2-1.8L6.5 8Z" />
            <Path {...p} d="M13.2 8l1.8-5h2.6M7 12.5h10" />
          </>
        );
      case 'can':
        return (
          <>
            <Rect {...p} fill={f} x={7} y={3.5} width={10} height={17} rx={2.6} />
            <Path {...p} d="M7 7.5h10M7 16.5h10M10.5 2.8h3" />
          </>
        );
      case 'bean':
        return (
          <>
            <Path {...p} fill={f} d="M12 3.8c4 0 6.8 3.5 6.8 8.2S16 20.2 12 20.2 5.2 16.7 5.2 12 8 3.8 12 3.8Z" />
            <Path {...p} d="M12.6 4c-2 2.5-2.1 5.2-.6 8s1.4 5.5-.6 8" />
          </>
        );
      case 'more':
        return (
          <>
            <Circle cx={6} cy={12} r={1.6} fill={color} />
            <Circle cx={12} cy={12} r={1.6} fill={color} />
            <Circle cx={18} cy={12} r={1.6} fill={color} />
          </>
        );
      case 'widget':
        return (
          <>
            <Rect {...p} x={4} y={4} width={7} height={7} rx={2} />
            <Rect {...p} x={13} y={4} width={7} height={7} rx={2} />
            <Rect {...p} x={4} y={13} width={16} height={7} rx={2} />
          </>
        );
    }
  })();
  // Il View garantisce che l'icona stia sopra gli strati del vetro anche sul web
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        {body}
      </Svg>
    </View>
  );
}
