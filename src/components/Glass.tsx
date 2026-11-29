import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import { Platform, StyleProp, StyleSheet, View, ViewProps, ViewStyle } from 'react-native';

type Props = ViewProps & {
  radius?: number;
  interactive?: boolean;
  /** "clear" è più trasparente, adatto sopra l'acqua */
  variant?: 'regular' | 'clear';
  tintColor?: string;
  style?: StyleProp<ViewStyle>;
};

const NATIVE_GLASS = Platform.OS === 'ios' && isLiquidGlassAvailable();

/**
 * Superficie in vetro. Su iOS 26 usa il Liquid Glass nativo; altrove una
 * ricostruzione: sfocatura, riflesso superiore, bordo luminoso e ombra morbida.
 */
export function Glass({ radius = 24, interactive, variant = 'regular', tintColor, style, children, ...rest }: Props) {
  if (NATIVE_GLASS) {
    return (
      <GlassView
        {...rest}
        glassEffectStyle={variant}
        isInteractive={interactive}
        tintColor={tintColor}
        style={[{ borderRadius: radius }, style]}
      >
        {children}
      </GlassView>
    );
  }

  const clear = variant === 'clear';
  return (
    <View
      {...rest}
      style={[
        {
          borderRadius: radius,
          boxShadow: clear
            ? '0 10px 30px rgba(4, 40, 90, 0.16)'
            : '0 1px 2px rgba(11,18,22,0.04), 0 12px 32px rgba(11, 18, 22, 0.08)',
        },
        style,
      ]}
    >
      <View style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]} pointerEvents="none">
        {Platform.OS !== 'android' ? (
          <BlurView intensity={clear ? 28 : 40} tint="light" style={StyleSheet.absoluteFill} />
        ) : null}
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: tintColor ?? (clear ? 'rgba(255,255,255,0.20)' : Platform.OS === 'android' ? 'rgba(255,255,255,0.86)' : 'rgba(255,255,255,0.52)'),
            },
          ]}
        />
        <LinearGradient
          colors={clear ? ['rgba(255,255,255,0.55)', 'rgba(255,255,255,0.04)', 'rgba(255,255,255,0.14)'] : ['rgba(255,255,255,0.9)', 'rgba(255,255,255,0.15)', 'rgba(255,255,255,0.35)']}
          locations={[0, 0.55, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              borderRadius: radius,
              borderWidth: StyleSheet.hairlineWidth * 2,
              borderColor: clear ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.95)',
            },
          ]}
        />
      </View>
      {children}
    </View>
  );
}
