import { StyleSheet, Text, TextProps, TextStyle } from 'react-native';
import { C, F } from '@/lib/theme';

type Variant = 'display' | 'title' | 'headline' | 'body' | 'label' | 'number';

type Props = TextProps & { variant?: Variant; color?: string; size?: number; dot?: boolean };

/** Tipografia: tutto in Outfit. Le etichette sono piccole e in minuscolo, senza maiuscoletto da template. */
export function T({ variant = 'body', color, size, dot, style, children, ...rest }: Props) {
  const base: TextStyle = styles[variant];
  const fs = size ?? (base.fontSize as number);
  const tracking =
    variant === 'display' || variant === 'number' ? -fs * 0.045 : variant === 'title' ? -fs * 0.03 : variant === 'headline' ? -fs * 0.015 : undefined;
  return (
    <Text
      {...rest}
      style={[base, { fontSize: fs, letterSpacing: tracking ?? base.letterSpacing }, color ? { color } : null, style]}
    >
      {children}
      {dot ? <Text style={{ color: C.dot }}>.</Text> : null}
    </Text>
  );
}

const styles = StyleSheet.create({
  display: { fontFamily: F.heavy, fontSize: 112, color: C.ink, includeFontPadding: false },
  number: { fontFamily: F.bold, fontSize: 28, color: C.ink },
  title: { fontFamily: F.bold, fontSize: 40, color: C.ink, lineHeight: 44 },
  headline: { fontFamily: F.semibold, fontSize: 20, color: C.ink, lineHeight: 26 },
  body: { fontFamily: F.regular, fontSize: 16, color: C.inkSoft, lineHeight: 22 },
  label: { fontFamily: F.semibold, fontSize: 13, color: C.muted, letterSpacing: 0 },
});
