import { Button, Gauge, HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  buttonBorderShape,
  buttonStyle,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  gaugeStyle,
  monospacedDigit,
  opacity,
  tint,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import { EMPTY_WIDGET, type SippWidgetProps } from './types';

export type { SippWidgetProps };

const SippWidgetView = (props: SippWidgetProps, env: WidgetEnvironment) => {
  'widget';
  // Tutto deve stare dentro la funzione: il widget gira in un runtime isolato.
  const keyOf = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const liters = (n: number) => (n / 1000).toFixed(1).replace('.', ',');
  const total = props.day === keyOf(env.date ?? new Date()) ? props.total : 0;
  const pct = props.goal > 0 ? Math.min(total / props.goal, 1) : 0;

  const add = (ml: number): SippWidgetProps => {
    const t = Date.now();
    const k = keyOf(new Date(t));
    return {
      ...props,
      day: k,
      total: (props.day === k ? props.total : 0) + ml,
      pending: [...props.pending, { ml, t }],
    };
  };

  const water = containerBackground(
    { type: 'linearGradient', colors: ['#8AD6FF', '#22A2FF', '#0763D6'], startPoint: { x: 0, y: 0 }, endPoint: { x: 0.4, y: 1 } },
    'widget'
  );
  const white = foregroundStyle('#FFFFFF');
  const addButton = (ml: number) => (
    <Button
      label={`+${ml}`}
      target={`add${ml}`}
      onPress={() => add(ml)}
      modifiers={[buttonStyle('bordered'), buttonBorderShape('capsule'), tint('#FFFFFF'), font({ weight: 'bold', size: 14, design: 'rounded' })]}
    />
  );

  if (env.widgetFamily === 'accessoryCircular') {
    return (
      <Gauge value={pct} modifiers={[gaugeStyle('circularCapacity')]} currentValueLabel={<Text>{Math.round(pct * 100)}</Text>}>
        <Image systemName="drop.fill" />
      </Gauge>
    );
  }

  if (env.widgetFamily === 'accessoryRectangular') {
    return (
      <VStack alignment="leading" spacing={2}>
        <Text modifiers={[font({ weight: 'bold', size: 13 })]}>Sipp</Text>
        <Text modifiers={[font({ weight: 'semibold', size: 15, design: 'rounded' }), monospacedDigit()]}>
          {liters(total)} di {liters(props.goal)} L
        </Text>
        <Gauge value={pct} modifiers={[gaugeStyle('linearCapacity')]} />
      </VStack>
    );
  }

  const summary = (
    <VStack alignment="leading" spacing={2}>
      <HStack>
        <Text modifiers={[font({ weight: 'heavy', size: 13, design: 'rounded' }), white]}>Sipp</Text>
        <Text modifiers={[font({ weight: 'heavy', size: 13, design: 'rounded' }), white, opacity(0.6)]}>.</Text>
        <Spacer />
        {props.streak > 0 ? (
          <Text modifiers={[font({ weight: 'bold', size: 12, design: 'rounded' }), white]}>🔥 {props.streak}</Text>
        ) : (
          <Text> </Text>
        )}
      </HStack>
      <Spacer />
      <Text modifiers={[font({ weight: 'heavy', size: 34, design: 'rounded' }), monospacedDigit(), white]}>{liters(total)}</Text>
      <Text modifiers={[font({ weight: 'semibold', size: 12, design: 'rounded' }), white, opacity(0.8)]}>
        di {liters(props.goal)} L, {Math.round(pct * 100)}%
      </Text>
      <Gauge value={pct} modifiers={[gaugeStyle('linearCapacity'), tint('#FFFFFF')]} />
    </VStack>
  );

  if (env.widgetFamily === 'systemMedium' || env.widgetFamily === 'systemLarge') {
    return (
      <HStack spacing={16} modifiers={[water]}>
        {summary}
        <VStack spacing={8} modifiers={[frame({ width: 92 })]}>
          {addButton(150)}
          {addButton(250)}
          {addButton(500)}
        </VStack>
      </HStack>
    );
  }

  // systemSmall
  return (
    <VStack alignment="leading" spacing={8} modifiers={[water]}>
      {summary}
      <HStack spacing={6}>
        {addButton(250)}
        {addButton(500)}
      </HStack>
    </VStack>
  );
};

export default createWidget<SippWidgetProps>('SippWidget', SippWidgetView, EMPTY_WIDGET);
