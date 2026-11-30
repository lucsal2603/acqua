import { useId } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

/**
 * Illustrazioni delle bevande (viewBox 48 × 48).
 * Linguaggio unico: forme piene senza contorno, luce da in alto a sinistra,
 * riflessi su vetro e ceramica, liquidi con il loro colore, ombra morbida a terra.
 */
export type ArtName =
  | 'glass'
  | 'bottle'
  | 'flask'
  | 'espresso'
  | 'doppio'
  | 'mug'
  | 'cappuccino'
  | 'tea'
  | 'milk'
  | 'milkGlass'
  | 'juice'
  | 'brick'
  | 'can'
  | 'colaBottle'
  | 'sip'
  | 'bigBottle'
  | 'waterMug';

const shadow = (cx = 24, w = 13) => <Ellipse cx={cx} cy={44.5} rx={w} ry={2.2} fill="rgba(11,18,22,0.10)" />;

/** Tazzina di ceramica bianca con piattino; `top` è il liquido visto dall'alto. */
function Cup({ id, x = 0, scale = 1, top }: { id: string; x?: number; scale?: number; top: React.ReactNode }) {
  return (
    <G transform={`translate(${x} 0) translate(24 44) scale(${scale}) translate(-24 -44)`}>
      {/* piattino */}
      <Ellipse cx={24} cy={41.6} rx={15} ry={3.4} fill={`url(#${id}-saucer)`} />
      <Ellipse cx={24} cy={40.9} rx={11} ry={2} fill="#E4E8EC" />
      {/* manico */}
      <Path d="M33.5 27.5c3.6-.6 5.8 1.2 5.6 3.8-.2 2.8-3 4.3-6.6 3.9" stroke="#E9EDF1" strokeWidth={2.6} fill="none" strokeLinecap="round" />
      {/* corpo */}
      <Path d="M13 25h22v4.4c0 6.2-4.8 11-11 11s-11-4.8-11-11V25Z" fill={`url(#${id}-cer)`} />
      <Path d="M16 28.5c.3 4.4 2.6 7.7 6.2 9" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" fill="none" opacity={0.9} />
      {/* bordo e liquido */}
      <Ellipse cx={24} cy={25} rx={11} ry={2.9} fill="#F6F8FA" />
      {top}
    </G>
  );
}

function ceramicDefs(id: string) {
  return (
    <>
      <LinearGradient id={`${id}-cer`} x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor="#FFFFFF" />
        <Stop offset="0.65" stopColor="#F1F4F7" />
        <Stop offset="1" stopColor="#D5DCE3" />
      </LinearGradient>
      <LinearGradient id={`${id}-saucer`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#F7F9FB" />
        <Stop offset="1" stopColor="#D8DFE6" />
      </LinearGradient>
    </>
  );
}

function steam(d = 'M21 19c-1.6-2 1.4-3.2 0-5.4M27 19c-1.6-2 1.4-3.2 0-5.4') {
  return <Path d={d} stroke="#B9C3CC" strokeWidth={1.6} strokeLinecap="round" fill="none" opacity={0.85} />;
}

export function DrinkArt({ name, size = 32 }: { name: ArtName; size?: number }) {
  const id = `a${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  let body: React.ReactNode = null;

  switch (name) {
    case 'glass':
      body = (
        <>
          <Defs>
            <LinearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.95} />
              <Stop offset="1" stopColor="#D6EBFB" stopOpacity={0.95} />
            </LinearGradient>
            <LinearGradient id={`${id}-w`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#8FD8FF" />
              <Stop offset="1" stopColor="#1C8FF0" />
            </LinearGradient>
          </Defs>
          {shadow(24, 11)}
          <Path d="M12.5 7h23l-2.6 32.2a3.4 3.4 0 0 1-3.4 3.1H18.5a3.4 3.4 0 0 1-3.4-3.1L12.5 7Z" fill={`url(#${id}-g)`} />
          <Path d="M13.9 19h20.2l-1.6 20.1a2.6 2.6 0 0 1-2.6 2.4H18.1a2.6 2.6 0 0 1-2.6-2.4L13.9 19Z" fill={`url(#${id}-w)`} />
          <Ellipse cx={24} cy={19} rx={10.1} ry={1.6} fill="#BDEBFF" />
          {/* cubetti di ghiaccio */}
          <Rect x={17} y={21.5} width={6.4} height={6.4} rx={1.6} fill="#FFFFFF" opacity={0.55} transform="rotate(-12 20 24.7)" />
          <Rect x={24.6} y={24.5} width={5.6} height={5.6} rx={1.4} fill="#FFFFFF" opacity={0.45} transform="rotate(14 27.4 27.3)" />
          <Path d="M15.6 10.5 17.4 37" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.9} />
          <Ellipse cx={24} cy={7} rx={11.5} ry={1.5} fill="#EAF6FF" />
        </>
      );
      break;

    case 'bottle':
      body = (
        <>
          <Defs>
            <LinearGradient id={`${id}-b`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#E9F6FF" />
              <Stop offset="1" stopColor="#BFE0F7" />
            </LinearGradient>
            <LinearGradient id={`${id}-w`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#7FD0FF" />
              <Stop offset="1" stopColor="#168CEB" />
            </LinearGradient>
            <LinearGradient id={`${id}-c`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#2E9BFF" />
              <Stop offset="1" stopColor="#0761C9" />
            </LinearGradient>
          </Defs>
          {shadow(24, 9)}
          <Rect x={19.5} y={2.5} width={9} height={5} rx={1.4} fill={`url(#${id}-c)`} />
          <Path d="M21 5.2v2.3M23.2 5.2v2.3M25.4 5.2v2.3" stroke="#0A55B0" strokeWidth={0.8} opacity={0.6} />
          <Path d="M20.4 7.5h7.2v2.6c0 1.6 5.4 3.6 5.4 8.4V40a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3V18.5c0-4.8 5.4-6.8 5.4-8.4V7.5Z" fill={`url(#${id}-b)`} />
          <Path d="M15.6 20.5h16.8V40a2.4 2.4 0 0 1-2.4 2.4H18a2.4 2.4 0 0 1-2.4-2.4V20.5Z" fill={`url(#${id}-w)`} />
          {/* etichetta */}
          <Rect x={15} y={26} width={18} height={8} fill="#FFFFFF" opacity={0.92} />
          <Path d="M15 31.2c3-1.6 6 1.6 9 0s6-1.6 9 0" stroke="#22A2FF" strokeWidth={1.6} fill="none" />
          <Path d="M17.6 14.5c-.9 1-1.2 2.2-1.2 3.4M17.4 36.5v3" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" opacity={0.9} />
        </>
      );
      break;

    case 'flask':
      body = (
        <>
          <Defs>
            <LinearGradient id={`${id}-f`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#3FB0FF" />
              <Stop offset="0.55" stopColor="#1677E8" />
              <Stop offset="1" stopColor="#0A4FB0" />
            </LinearGradient>
            <LinearGradient id={`${id}-k`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#3B4650" />
              <Stop offset="1" stopColor="#141B21" />
            </LinearGradient>
          </Defs>
          {shadow(24, 10)}
          {/* tappo con anello */}
          <Path d="M20 5.5a4 4 0 0 1 8 0" stroke="#2A333B" strokeWidth={2} fill="none" />
          <Rect x={17.5} y={5.5} width={13} height={7} rx={2.4} fill={`url(#${id}-k)`} />
          <Rect x={18.5} y={12} width={11} height={2.2} fill="#9AA6B1" />
          <Rect x={14.5} y={14} width={19} height={29} rx={6} fill={`url(#${id}-f)`} />
          {/* fascia e goccia incisa */}
          <Rect x={14.5} y={24} width={19} height={7} fill="#FFFFFF" opacity={0.16} />
          <Path d="M24 24.8s-2.4 2.6-2.4 4.1a2.4 2.4 0 0 0 4.8 0c0-1.5-2.4-4.1-2.4-4.1Z" fill="#FFFFFF" opacity={0.9} />
          <Path d="M17.8 17.5v21" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.55} />
        </>
      );
      break;

    case 'espresso':
    case 'doppio': {
      const crema = (
        <>
          <Ellipse cx={24} cy={25.4} rx={9.2} ry={2.2} fill={`url(#${id}-cr)`} />
          <Ellipse cx={22} cy={25.1} rx={3.2} ry={0.7} fill="#E8C08E" opacity={0.8} />
        </>
      );
      body = (
        <>
          <Defs>
            {ceramicDefs(id)}
            <RadialGradient id={`${id}-cr`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#C88A4E" />
              <Stop offset="1" stopColor="#6B3E22" />
            </RadialGradient>
          </Defs>
          {name === 'espresso' ? (
            <>
              {shadow(24, 17)}
              {steam('M21 17c-1.6-2 1.4-3.2 0-5.4M27 17c-1.6-2 1.4-3.2 0-5.4')}
              <Cup id={id} top={crema} scale={1.22} />
            </>
          ) : (
            <>
              {shadow(24, 21)}
              {steam('M13 24c-1.4-1.8 1.2-2.8 0-4.8M35 24c-1.4-1.8 1.2-2.8 0-4.8')}
              <Cup id={id} x={-10.5} scale={0.86} top={crema} />
              <Cup id={id} x={10.5} scale={0.86} top={crema} />
            </>
          )}
        </>
      );
      break;
    }

    case 'mug':
      body = (
        <>
          <Defs>
            {ceramicDefs(id)}
            <LinearGradient id={`${id}-m`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#F7F9FB" />
              <Stop offset="1" stopColor="#CDD5DD" />
            </LinearGradient>
          </Defs>
          {shadow(23, 12)}
          {steam('M19 12c-1.6-2 1.4-3.2 0-5.4M25 12c-1.6-2 1.4-3.2 0-5.4')}
          <Path d="M33 21c4.6-.6 7.6 1.6 7.4 5.4-.2 4-4 6-8.4 5.4" stroke="#DCE2E8" strokeWidth={3.2} fill="none" strokeLinecap="round" />
          <Path d="M11 16h23v22a5 5 0 0 1-5 5H16a5 5 0 0 1-5-5V16Z" fill={`url(#${id}-m)`} />
          <Ellipse cx={22.5} cy={16} rx={11.5} ry={2.8} fill="#EEF2F5" />
          <Ellipse cx={22.5} cy={16.6} rx={9.8} ry={2} fill="#5A3420" />
          <Ellipse cx={20.5} cy={16.2} rx={3.4} ry={0.6} fill="#8A5A38" opacity={0.8} />
          <Path d="M14 20.5v17" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.9} />
          {/* fascia color caffè */}
          <Rect x={11} y={30} width={23} height={3.4} fill="#B07A52" opacity={0.85} />
        </>
      );
      break;

    case 'cappuccino':
      body = (
        <>
          <Defs>
            {ceramicDefs(id)}
            <RadialGradient id={`${id}-fo`} cx="50%" cy="50%" r="50%">
              <Stop offset="0.55" stopColor="#F6E7D2" />
              <Stop offset="1" stopColor="#B47A4C" />
            </RadialGradient>
          </Defs>
          {shadow(24, 18)}
          {steam('M21 17c-1.6-2 1.4-3.2 0-5.4M27 17c-1.6-2 1.4-3.2 0-5.4')}
          <Cup
            id={id}
            scale={1.25}
            top={
              <>
                <Ellipse cx={24} cy={25.4} rx={9.6} ry={2.4} fill={`url(#${id}-fo)`} />
                {/* cuore nel latte */}
                <Path d="M24 26.6c-1.8-.9-3-1.6-3-2.4 0-.6.6-1 1.3-1 .8 0 1.4.5 1.7 1 .3-.5.9-1 1.7-1 .7 0 1.3.4 1.3 1 0 .8-1.2 1.5-3 2.4Z" fill="#B07A52" />
              </>
            }
          />
        </>
      );
      break;

    case 'tea':
      body = (
        <>
          <Defs>
            <LinearGradient id={`${id}-tg`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.95} />
              <Stop offset="1" stopColor="#E7EEF3" stopOpacity={0.95} />
            </LinearGradient>
            <LinearGradient id={`${id}-t`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#F2B54C" />
              <Stop offset="1" stopColor="#B8661A" />
            </LinearGradient>
          </Defs>
          {shadow(23, 12)}
          {steam('M17 12c-1.6-2 1.4-3.2 0-5.4M23 11c-1.6-2 1.4-3.2 0-5.4')}
          <Path d="M33 22c4.2-.4 6.8 1.6 6.6 5-.2 3.6-3.6 5.4-7.6 4.9" stroke="#E2E8ED" strokeWidth={2.8} fill="none" strokeLinecap="round" />
          <Path d="M10.5 18h23v12.5c0 6.9-5.1 12.5-11.5 12.5S10.5 37.4 10.5 30.5V18Z" fill={`url(#${id}-tg)`} />
          <Path d="M12 22.5h20v8c0 6-4.5 10.9-10 10.9S12 36.5 12 30.5v-8Z" fill={`url(#${id}-t)`} />
          <Ellipse cx={22} cy={22.5} rx={10} ry={1.6} fill="#F7C977" />
          {/* bustina */}
          <Path d="M28 18c.6-3.4 2.2-5 4.6-5.6" stroke="#9AA4AD" strokeWidth={0.9} fill="none" />
          <Rect x={31.4} y={8.8} width={5.4} height={4.6} rx={0.8} fill="#FFFFFF" />
          <Rect x={31.4} y={8.8} width={5.4} height={1.6} rx={0.6} fill="#5FA36B" />
          <Path d="M14 21v13" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" opacity={0.85} />
        </>
      );
      break;

    case 'milk':
      body = (
        <>
          <Defs>
            <LinearGradient id={`${id}-mk`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#FFFFFF" />
              <Stop offset="0.7" stopColor="#F2F5F8" />
              <Stop offset="1" stopColor="#D3DCE4" />
            </LinearGradient>
          </Defs>
          {shadow(24, 10)}
          <Rect x={18.8} y={3.5} width={10.4} height={4} rx={1.6} fill="#2E9BFF" />
          <Path d="M19.5 7.5h9v3.5c0 1.6 5 3 5 8V40a3 3 0 0 1-3 3h-13a3 3 0 0 1-3-3V19c0-5 5-6.4 5-8V7.5Z" fill={`url(#${id}-mk)`} />
          {/* etichetta con mucca stilizzata: macchie */}
          <Rect x={14.5} y={25} width={19} height={9.5} fill="#E8F4FF" />
          <Path d="M17 27.6c1.4-.8 3 .2 2.6 1.4-.4 1.2-2.6 1.2-3 .2-.2-.6 0-1.2.4-1.6ZM27.2 29.6c1.2-.6 2.8.2 2.4 1.2-.3 1-2.2 1-2.6.2-.2-.5 0-1 .2-1.4Z" fill="#9FB4C7" />
          <Path d="M17.6 14.5c-.9 1-1.2 2.2-1.2 3.4M17.4 37v3" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" />
        </>
      );
      break;

    case 'milkGlass':
      body = (
        <>
          <Defs>
            <LinearGradient id={`${id}-mg`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#FFFFFF" />
              <Stop offset="1" stopColor="#DDE5EC" />
            </LinearGradient>
          </Defs>
          {shadow(24, 11)}
          <Path d="M12.5 7h23l-2.6 32.2a3.4 3.4 0 0 1-3.4 3.1H18.5a3.4 3.4 0 0 1-3.4-3.1L12.5 7Z" fill="#D9ECFA" stroke="#BCD3E6" strokeWidth={0.8} />
          <Path d="M13.6 15h20.8l-1.9 24.1a2.6 2.6 0 0 1-2.6 2.4H18.1a2.6 2.6 0 0 1-2.6-2.4L13.6 15Z" fill={`url(#${id}-mg)`} />
          <Ellipse cx={24} cy={15} rx={10.4} ry={1.6} fill="#FFFFFF" stroke="#DCE4EB" strokeWidth={0.6} />
          <Path d="M16.4 18 17.6 37" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" />
          <Path d="M32 18 30.9 37" stroke="#CBD6E0" strokeWidth={1.6} strokeLinecap="round" />
          <Ellipse cx={24} cy={7} rx={11.5} ry={1.5} fill="#EAF6FF" stroke="#BCD3E6" strokeWidth={0.6} />
        </>
      );
      break;

    case 'juice':
      body = (
        <>
          <Defs>
            <LinearGradient id={`${id}-j`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFC25A" />
              <Stop offset="1" stopColor="#F2771A" />
            </LinearGradient>
          </Defs>
          {shadow(24, 11)}
          {/* cannuccia a righe */}
          <Path d="M27 20 31.5 3.5l4 .6" stroke="#FFFFFF" strokeWidth={2.8} strokeLinecap="round" fill="none" />
          <Path d="M27 20 31.5 3.5" stroke="#F04E4E" strokeWidth={2.8} strokeDasharray="2.2 2.2" fill="none" />
          <Path d="M12.5 9h23l-2.6 30.2a3.4 3.4 0 0 1-3.4 3.1H18.5a3.4 3.4 0 0 1-3.4-3.1L12.5 9Z" fill="#FFF6EA" opacity={0.95} />
          <Path d="M13.4 15h21.2l-2.1 24.1a2.6 2.6 0 0 1-2.6 2.4H18.1a2.6 2.6 0 0 1-2.6-2.4L13.4 15Z" fill={`url(#${id}-j)`} />
          <Ellipse cx={24} cy={15} rx={10.6} ry={1.6} fill="#FFD27F" />
          {/* fetta d'arancia sul bordo */}
          <Circle cx={13} cy={10} r={5.6} fill="#FF9A1F" />
          <Circle cx={13} cy={10} r={4.4} fill="#FFD36B" />
          <Path d="M13 10V5.8M13 10l3.6-2M13 10l3.6 2M13 10v4.2M13 10l-3.6 2M13 10l-3.6-2" stroke="#FF9A1F" strokeWidth={0.8} />
          <Path d="M15.8 17.5 17.4 37" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" opacity={0.7} />
        </>
      );
      break;

    case 'brick':
      body = (
        <>
          <Defs>
            <LinearGradient id={`${id}-br`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#FFB13D" />
              <Stop offset="1" stopColor="#E8741A" />
            </LinearGradient>
          </Defs>
          {shadow(24, 10)}
          <Path d="M28.5 10.5 31 2.5" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" />
          <Path d="M15 13l3-4h12l3 4v28a2 2 0 0 1-2 2H17a2 2 0 0 1-2-2V13Z" fill={`url(#${id}-br)`} />
          <Path d="M15 13h18" stroke="#C85F12" strokeWidth={1} />
          <Path d="M18 9h12l3 4H15l3-4Z" fill="#FFC870" />
          {/* etichetta con frutto */}
          <Rect x={15} y={22} width={18} height={13} fill="#FFF3DF" />
          <Circle cx={24} cy={28.5} r={4.2} fill="#FF9A1F" />
          <Path d="M24 24.3c.8-1.4 2.2-1.8 3.2-1.4-.8 1.2-2 1.6-3.2 1.4Z" fill="#5FA36B" />
          <Path d="M17.6 16v20" stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" opacity={0.55} />
        </>
      );
      break;

    case 'can':
      body = (
        <>
          <Defs>
            <LinearGradient id={`${id}-cn`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#F05A5E" />
              <Stop offset="0.5" stopColor="#D2262D" />
              <Stop offset="1" stopColor="#8F1419" />
            </LinearGradient>
            <LinearGradient id={`${id}-al`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#F3F5F7" />
              <Stop offset="1" stopColor="#9AA5AF" />
            </LinearGradient>
          </Defs>
          {shadow(24, 10)}
          <Path d="M15 9.5c0-1.4 4-2.5 9-2.5s9 1.1 9 2.5V40c0 1.6-4 3-9 3s-9-1.4-9-3V9.5Z" fill={`url(#${id}-cn)`} />
          <Ellipse cx={24} cy={9.4} rx={9} ry={2.5} fill={`url(#${id}-al)`} />
          <Ellipse cx={24} cy={9.2} rx={7.2} ry={1.7} fill="#C9D0D6" />
          <Path d="M24.5 8.2h3.2a1 1 0 0 1 0 2h-3.2" stroke="#8C979F" strokeWidth={0.9} fill="none" />
          <Path d="M15 40c0 1.6 4 3 9 3s9-1.4 9-3v-1.6c0 1.6-4 3-9 3s-9-1.4-9-3V40Z" fill="#B8C1C9" />
          {/* onda bianca */}
          <Path d="M15 27c4-3 7 2.4 10.6-.6S31 23 33 25v4c-2-2-4.8-1.2-7.4 1-3.6 3-6.6-2.4-10.6.6V27Z" fill="#FFFFFF" opacity={0.92} />
          <Path d="M17.6 13v24" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.5} />
        </>
      );
      break;

    case 'colaBottle':
      body = (
        <>
          <Defs>
            <LinearGradient id={`${id}-cb`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#6A3A22" />
              <Stop offset="1" stopColor="#2E170C" />
            </LinearGradient>
          </Defs>
          {shadow(24, 9)}
          <Rect x={19.5} y={2.5} width={9} height={5} rx={1.4} fill="#D2262D" />
          <Path d="M20.4 7.5h7.2v2.6c0 1.6 5.4 3.6 5.4 8.4V40a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3V18.5c0-4.8 5.4-6.8 5.4-8.4V7.5Z" fill={`url(#${id}-cb)`} />
          <Rect x={15} y={24.5} width={18} height={9} fill="#D2262D" />
          <Path d="M15 30c3-2 6 1.6 9 0s6-1.6 9 0" stroke="#FFFFFF" strokeWidth={1.6} fill="none" />
          <Path d="M17.6 14.5c-.9 1-1.2 2.2-1.2 3.4M17.4 36.5v3" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" opacity={0.6} />
        </>
      );
      break;

    case 'sip':
      // una goccia sola che cade su un velo d'acqua: la misura più piccola, ed è una stima
      body = (
        <>
          <Defs>
            <LinearGradient id={`${id}-d`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#9BDDFF" />
              <Stop offset="1" stopColor="#1580E6" />
            </LinearGradient>
          </Defs>
          <Ellipse cx={24} cy={41} rx={13} ry={3.2} fill="#BFE6FF" opacity={0.7} />
          <Ellipse cx={24} cy={41} rx={7.5} ry={1.8} fill="none" stroke="#7CCBFF" strokeWidth={1.2} />
          <Path d="M24 8.5s-9 10.4-9 16.6a9 9 0 0 0 18 0C33 18.9 24 8.5 24 8.5Z" fill={`url(#${id}-d)`} />
          <Path d="M19.6 24.6a5 5 0 0 0 2.6 4.6" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.85} />
        </>
      );
      break;

    case 'bigBottle':
      // bottiglia da un litro o più: più alta e stretta, con le costolature
      body = (
        <>
          <Defs>
            <LinearGradient id={`${id}-b`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#EAF6FF" />
              <Stop offset="1" stopColor="#BCDDF6" />
            </LinearGradient>
            <LinearGradient id={`${id}-w`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#82D2FF" />
              <Stop offset="1" stopColor="#1289EA" />
            </LinearGradient>
          </Defs>
          {shadow(24, 8)}
          <Rect x={20.6} y={1.8} width={6.8} height={3.6} rx={1.1} fill="#1F7FE0" />
          <Path d="M21.2 5.4h5.6v2.2c0 1.4 4.6 3 4.6 7.4v26a2.6 2.6 0 0 1-2.6 2.6H19.2a2.6 2.6 0 0 1-2.6-2.6V15c0-4.4 4.6-6 4.6-7.4V5.4Z" fill={`url(#${id}-b)`} />
          <Path d="M17.2 18h13.6v23a2 2 0 0 1-2 2H19.2a2 2 0 0 1-2-2V18Z" fill={`url(#${id}-w)`} />
          <Path d="M16.6 24.5h14.8M16.6 30.5h14.8M16.6 36.5h14.8" stroke="#FFFFFF" strokeWidth={1.1} opacity={0.5} />
          <Path d="M19 12.5c-.8.9-1 2-1 3M19 20v19" stroke="#FFFFFF" strokeWidth={1.7} strokeLinecap="round" opacity={0.85} />
        </>
      );
      break;

    case 'waterMug':
      body = (
        <>
          <Defs>
            <LinearGradient id={`${id}-m`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#F7F9FB" />
              <Stop offset="1" stopColor="#CDD5DD" />
            </LinearGradient>
          </Defs>
          {shadow(23, 12)}
          <Path d="M33 21c4.6-.6 7.6 1.6 7.4 5.4-.2 4-4 6-8.4 5.4" stroke="#DCE2E8" strokeWidth={3.2} fill="none" strokeLinecap="round" />
          <Path d="M11 16h23v22a5 5 0 0 1-5 5H16a5 5 0 0 1-5-5V16Z" fill={`url(#${id}-m)`} />
          <Ellipse cx={22.5} cy={16} rx={11.5} ry={2.8} fill="#EEF2F5" />
          <Ellipse cx={22.5} cy={16.6} rx={9.8} ry={2} fill="#5CC2FF" />
          <Ellipse cx={20.5} cy={16.2} rx={3.4} ry={0.6} fill="#C9EDFF" opacity={0.9} />
          <Path d="M14 20.5v17" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.9} />
          <Rect x={11} y={30} width={23} height={3.4} fill="#22A2FF" opacity={0.85} />
        </>
      );
      break;
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      {body}
    </Svg>
  );
}
