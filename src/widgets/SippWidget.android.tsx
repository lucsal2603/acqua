import { Column, LinearProgressIndicator, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import { background, fillMaxSize, fillMaxWidth, height, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';
import { EMPTY_WIDGET, type SippWidgetProps } from './types';

export type { SippWidgetProps };

/** Android: widget di sola lettura (tocca per aprire Sipp). */
const SippWidgetView = (props: SippWidgetProps) => {
  'widget';
  const d = new Date();
  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const total = props.day === key ? props.total : 0;
  const pct = props.goal > 0 ? Math.min(total / props.goal, 1) : 0;
  const liters = (n: number) => (n / 1000).toFixed(1).replace('.', ',');
  return (
    <Column modifiers={[fillMaxSize(), background('#0A95FF'), paddingAll(16)]}>
      <Row>
        <Text color="#FFFFFF" style={{ fontSize: 14, fontWeight: '800' }}>Sipp.</Text>
        <Spacer modifiers={[fillMaxWidth(0.5)]} />
        <Text color="#FFFFFF" style={{ fontSize: 13, fontWeight: '700' }}>{props.streak > 0 ? `🔥 ${props.streak}` : ''}</Text>
      </Row>
      <Spacer modifiers={[height(14)]} />
      <Text color="#FFFFFF" style={{ fontSize: 34, fontWeight: '800' }}>{liters(total)} L</Text>
      <Text color="#DDF1FF" style={{ fontSize: 13, fontWeight: '600' }}>
        di {liters(props.goal)} L · {Math.round(pct * 100)}%
      </Text>
      <Spacer modifiers={[height(12)]} />
      <LinearProgressIndicator progress={pct} color="#FFFFFF" trackColor="#5CB8FF" modifiers={[fillMaxWidth()]} />
    </Column>
  );
};

export default createWidget<SippWidgetProps>('SippWidget', SippWidgetView, EMPTY_WIDGET);
