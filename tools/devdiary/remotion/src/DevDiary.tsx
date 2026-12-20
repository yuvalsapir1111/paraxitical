import React from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { Footage, VersionTag, RecTag, ChapterBadge, Caption, QuoteCard, Stamp, Banner, Counter, Flash, Whoosh, Polaroid, Title, OSW, BAR, GOLD, GREEN, fadeIO } from './ui';

export const TOTAL = 3480;
const S: React.FC<{ a: number; b: number; children: React.ReactNode; name?: string }> = ({ a, b, children, name }) =>
  <Sequence from={a} durationInFrames={b - a} name={name}>{children}</Sequence>;

// music bed: the game's own synthesized score (title theme, battle drums, boss), crossfaded
const vol = (f: number, len: number, inF: number, outF: number, v: number) =>
  interpolate(f, [0, inF, len - outF, len], [0, v, v, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
const Music: React.FC = () => <>
  <S a={0} b={650}><Audio src={staticFile('audio/n_menu.wav')} volume={(f) => vol(f, 650, 12, 60, 0.95)} /></S>
  <S a={600} b={2680}><Audio src={staticFile('audio/n_battle.wav')} volume={(f) => vol(f, 2080, 40, 50, 0.62)} /></S>
  <S a={2640} b={3330}><Audio src={staticFile('audio/n_boss.wav')} volume={(f) => vol(f, 690, 30, 60, 0.62)} /></S>
  <S a={3290} b={TOTAL}><Audio src={staticFile('audio/n_menu.wav')} trimBefore={300} volume={(f) => vol(f, TOTAL - 3290, 30, 70, 0.95)} /></S>
</>;

const BigNumber: React.FC = () => {
  const f = useCurrentFrame();
  const v = Math.round(interpolate(f, [6, 40], [0, 10], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  const o = fadeIO(f, 135, 8, 12);
  return <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: o }}>
    <div style={{ fontFamily: OSW, fontWeight: 700, fontSize: 330, lineHeight: 0.95, color: GOLD, textShadow: '0 10px 50px rgba(0,0,0,0.8)' }}>{v}</div>
    <div style={{ fontFamily: OSW, fontWeight: 700, fontSize: 84, letterSpacing: '0.08em', color: '#fff', marginTop: 6 }}>PLAYTESTERS</div>
    <div style={{ fontFamily: BAR, fontWeight: 500, fontSize: 36, color: '#e8e8e8', marginTop: 26, opacity: interpolate(f, [30, 45], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) }}>
      Every session went into a shared sheet. We read every note. Then we changed the game.
    </div>
  </AbsoluteFill>;
};

const Split: React.FC = () => {
  const f = useCurrentFrame();
  const L = (label: string, sub: string, c: string) => <div style={{ position: 'absolute', left: 40, top: 40, fontFamily: BAR, fontWeight: 700, fontSize: 32, letterSpacing: '0.16em', color: '#111', background: c, padding: '4px 16px' }}>{label}<span style={{ fontWeight: 500, letterSpacing: '0.06em', marginLeft: 12 }}>{sub}</span></div>;
  const w = interpolate(f, [0, 16], [0, 1], { extrapolateRight: 'clamp' });
  return <AbsoluteFill style={{ background: '#000' }}>
    <div style={{ position: 'absolute', left: 0, top: 0, width: 960, height: 1080, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: -480, top: 0, width: 1920, height: 1080 }}><Footage src="v1_town" dim={0.1} zoom={[1.0, 1.05]} rate={0.48} /></div>
      {L('2D', 'DEC 15', '#e9e9e9')}
    </div>
    <div style={{ position: 'absolute', left: 960, top: 0, width: 960, height: 1080, overflow: 'hidden', clipPath: `inset(0 0 ${(1 - w) * 100}% 0)` }}>
      <div style={{ position: 'absolute', left: -480, top: 0, width: 1920, height: 1080 }}><Footage src="new_town" dim={0.1} zoom={[1.0, 1.05]} /></div>
      {L('3D', 'DEC 20', GREEN)}
    </div>
    <div style={{ position: 'absolute', left: 957, top: 0, width: 6, height: 1080, background: GOLD, boxShadow: `0 0 20px ${GOLD}` }} />
  </AbsoluteFill>;
};

export const DevDiary: React.FC = () => (
  <AbsoluteFill style={{ background: '#000' }}>
    <Music />

    {/* ---------- intro ---------- */}
    <S a={0} b={185} name="intro">
      <Footage src="new_battle" from={6} dim={0.62} blur={4} zoom={[1.08, 1.0]} />
      <S a={0} b={185}><Title sub="DEV DIARY" tagline={`From a 2D prototype to a 3D dark-ages roguelike, <span style="color:${GOLD}">shaped by 10 playtesters</span>`} /></S>
      <S a={4} b={40}><Audio src={staticFile('audio/n_thud.wav')} volume={0.7} /></S>
      <S a={170} b={185}><AbsoluteFill style={{ background: '#000', opacity: 0 }} /></S>
    </S>

    {/* ---------- chapter 1: the first playable (2D, Dec 15) ---------- */}
    <S a={180} b={240}><Footage src="v1_title" from={0.3} dim={0.1} /></S>
    <S a={240} b={330}><Footage src="v1_town" dim={0.1} zoom={[1.0, 1.08]} /></S>
    <S a={330} b={605}><Footage src="v1_battle" from={1} dim={0.05} zoom={[1.22, 1.34]} pos="50% 72%" /></S>
    <S a={180} b={605}><VersionTag text="VERSION 1 · HOSTBOUND" /></S>
    <S a={186} b={605}><ChapterBadge n={1} title="THE FIRST PLAYABLE" /><Whoosh /></S>
    <S a={248} b={330}><Caption tag="THE IDEA" text="You are a worm that wears bodies. Serve the Lord for 250 years." /></S>
    <S a={375} b={590}><Caption tag="THE IDEA" text="No sword in your hand: you grab, hurl and slam your foes, and every gesture you draw is a spell." /></S>
    <S a={180} b={192}><Flash /></S>

    {/* ---------- playtest ---------- */}
    <S a={600} b={900}><Footage src="v1_battle" from={3} dim={0.72} blur={6} zoom={[1.1, 1.0]} /></S>
    <S a={600} b={900}><RecTag /></S>
    <S a={600} b={735}><BigNumber /></S>
    <S a={600} b={612}><Flash color="#000" /></S>
    <S a={735} b={900}>
      <Polaroid src="pt1.jpg" x={600} y={520} rot={-5} w={700} cap="Dec 20 · the town" />
      <Polaroid src="pt2.jpg" x={1340} y={540} rot={4} w={500} cap="Dec 20 · pick a body" delay={14} />
      <Whoosh v={0.3} />
    </S>

    {/* ---------- chapter 2: first contact ---------- */}
    <S a={900} b={1290}><Footage src="old2d_battle" from={0} dim={0.35} zoom={[1.0, 1.08]} /></S>
    <S a={900} b={1290}><VersionTag text="BEFORE · 2D" /></S>
    <S a={904} b={1290}><ChapterBadge n={2} title="FIRST CONTACT" /><Whoosh /></S>
    <S a={900} b={912}><Flash /></S>
    <S a={925} b={1040}><QuoteCard head="FIRST IMPRESSIONS" quote="It took me a long time to understand what I'm even doing." who="Shabo" /></S>
    <S a={1040} b={1120}><QuoteCard head="THE LOOK" quote="I didn't like the visuals." who="Dan" rot={1.2} x={900} /></S>
    <S a={1125} b={1250}><Stamp text="ROCKS DON'T HIT" x={700} y={330} rot={-9} /></S>
    <S a={1145} b={1250}><Stamp text="NEW GAME LOADS THE OLD SAVE" x={1080} y={500} rot={4} size={64} /></S>
    <S a={1165} b={1250}><Stamp text="SCREEN DOESN'T FIT" x={820} y={680} rot={-5} /></S>
    <S a={1185} b={1250}><Stamp text="WHAT ARE YEARS?" x={1380} y={300} rot={8} size={60} /></S>
    <S a={1225} b={1290}><Banner text="FIXED THE SAME DAY ✓" y={880} /></S>

    {/* ---------- chapter 3: the look, 2D to 3D ---------- */}
    <S a={1290} b={1530}><Footage src="old2d_battle" from={5} dim={0.05} zoom={[1.0, 1.12]} pos="50% 80%" /></S>
    <S a={1290} b={1530}><VersionTag text="BEFORE · 2D" /></S>
    <S a={1294} b={1530}><ChapterBadge n={3} title="THE LOOK" /><Whoosh /></S>
    <S a={1290} b={1302}><Flash /></S>
    <S a={1305} b={1520}><Caption tag="BEFORE" tagBg="#e9e9e9" text="Painted 2D cut-outs: flat, tiny, and hard to read in a crowd." /></S>
    <S a={1530} b={1835}><Footage src="new_battle" from={0} dim={0.02} zoom={[1.0, 1.08]} /></S>
    <S a={1530} b={1545}><Flash color={GREEN} /><Whoosh v={0.5} /></S>
    <S a={1530} b={1835}><VersionTag text="NOW · 3D" color={GREEN} /></S>
    <S a={1545} b={1830}><Caption tag="NOW" text="Every body, foe and boss sculpted in code and baked to 3D. Real light, real shadows, the armour you buy." /></S>
    <S a={1560} b={1830}><Counter label="3D MODELS" to={18} /></S>

    {/* ---------- chapter 4: what stayed ---------- */}
    <S a={1830} b={2010}><Split /></S>
    <S a={1834} b={2190}><ChapterBadge n={4} title="WHAT STAYED" /><Whoosh /></S>
    <S a={1830} b={1842}><Flash /></S>
    <S a={1850} b={2005}><Caption tag="THE TOWN" text="The painted town became a living 3D hamlet. Same places, same names." /></S>
    <S a={2010} b={2128}><Footage src="new_pick" from={0} dim={0.05} zoom={[1.0, 1.06]} /></S>
    <S a={2128} b={2190}><Footage src="new_possess" from={0.5} dim={0.05} zoom={[1.0, 1.1]} /></S>
    <S a={2020} b={2185}><Caption tag="STILL 2D" tagBg="#e9e9e9" text="The hand-painted portraits survived the move. Every body you take still has its painted face." /></S>

    {/* ---------- chapter 5: the tutorial ---------- */}
    <S a={2190} b={2440}><Footage src="new_tut" from={0} dim={0.45} blur={2} zoom={[1.0, 1.06]} /></S>
    <S a={2440} b={2535}><Footage src="new_possess" from={2.7} dim={0.0} zoom={[1.0, 1.05]} /></S>
    <S a={2535} b={2640}><Footage src="new_tut" from={6.0} dim={0.05} zoom={[1.05, 1.12]} pos="50% 20%" /></S>
    <S a={2440} b={2452}><Flash /></S>
    <S a={2194} b={2640}><ChapterBadge n={5} title="THE TUTORIAL" /><Whoosh /></S>
    <S a={2190} b={2202}><Flash /></S>
    <S a={2200} b={2335}><QuoteCard head="PLAYTEST NOTES" quote="I didn't get that someone comes to rescue me. And it's too long." who="Amit" size={48} /></S>
    <S a={2340} b={2440}><QuoteCard head="TOO MUCH TEXT" quote="I didn't read any of it." who="Nitzan" rot={1.5} x={880} y={420} /></S>
    <S a={2385} b={2440}><Stamp text="TOO MUCH TEXT" x={1300} y={720} rot={-7} /></S>
    <S a={2445} b={2540}><Caption tag="NOW" text="Three short fights: the worm, the throw, on your own. Then the Lord's mage saves you." /></S>
    <S a={2545} b={2638}><Caption tag="NOW" text="One short line per prompt. Cooldowns no longer crawl in slow motion." /></S>

    {/* ---------- chapter 6: still listening ---------- */}
    <S a={2640} b={2905}><Footage src="new_boss" from={0} dim={0.35} zoom={[1.0, 1.06]} /></S>
    <S a={2905} b={3065}><Footage src="new_battle" from={12} dim={0.55} blur={2} zoom={[1.04, 1.0]} /></S>
    <S a={2644} b={3065}><ChapterBadge n={6} title="STILL LISTENING" /><Whoosh /></S>
    <S a={2640} b={2652}><Flash /></S>
    <S a={2660} b={2785}><QuoteCard head="TOO HARD?" quote="It's fun, but a bit too hard. A group takes 200 of my 300 HP in a second." who="Gal" size={46} /></S>
    <S a={2790} b={2905}><QuoteCard head="WHO'S DRIVING?" quote="I can't control where my body walks. It walks straight into them." who="Omri" rot={1} size={48} /></S>
    <S a={2915} b={3060}><Caption tag="NEXT" text="Steering and a dodge for the host. Staggered enemy blows. A bigger circle for Vortex." /></S>
    <S a={2930} b={3060}><Banner text="TO BE FIXED IN THE NEXT UPDATE..." y={330} /></S>

    {/* ---------- verdict ---------- */}
    <S a={3060} b={3300}><Footage src="new_battle" from={4} dim={0.3} zoom={[1.0, 1.07]} /></S>
    <S a={3060} b={3072}><Flash /></S>
    <S a={3070} b={3300}><QuoteCard head="VERDICT" quote="Really cool. Great for a web game." who="Ori" x={620} y={280} w={860} rot={-1.5} size={46} /></S>
    <S a={3120} b={3300}><QuoteCard head="WOULD PLAY AGAIN" quote="I'd play it tomorrow." who="Y. Meushar" x={1330} y={545} w={740} rot={2} size={46} /></S>
    <S a={3170} b={3300}><QuoteCard head="FIRST LOOK" quote="Loved the concept and all the variables." who="Omri" x={640} y={830} w={820} rot={-0.5} size={44} /></S>

    {/* ---------- outro ---------- */}
    <S a={3300} b={TOTAL}>
      <Footage src="new_boss" from={1} dim={0.66} blur={4} zoom={[1.0, 1.06]} />
      <Title sub="A PARASITE'S GAMBLE" big={170} />
      <Outro />
    </S>
  </AbsoluteFill>
);

const Outro: React.FC = () => {
  const f = useCurrentFrame();
  const o = interpolate(f, [40, 56], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const end = interpolate(f, [150, 180], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return <>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 760, textAlign: 'center', opacity: o, fontFamily: BAR, fontWeight: 700, fontSize: 40, letterSpacing: '0.12em', color: '#fff' }}>
      PLAY NOW · <span style={{ color: GREEN }}>yuvalsapir1111.github.io/paraxitical</span>
    </div>
    <AbsoluteFill style={{ background: '#000', opacity: end }} />
  </>;
};
