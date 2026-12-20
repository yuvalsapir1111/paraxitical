import React from 'react';
import { AbsoluteFill, Easing, Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Sequence, Audio } from 'remotion';
import { continueRender, delayRender } from 'remotion';
const FACES: [string, string, string, string][] = [
  ['PX Oswald', 'osw700', '700', 'normal'], ['PX Barlow', 'bar500', '500', 'normal'], ['PX Barlow', 'bar600', '600', 'normal'], ['PX Barlow', 'bar700', '700', 'normal'],
  ['PX Old', 'old700', '700', 'normal'], ['PX Old', 'old400i', '400', 'italic'], ['PX Serif', 'ser400i', '400', 'italic'],
];
if (typeof document !== 'undefined' && !(window as any).__pxFonts) {
  (window as any).__pxFonts = true;
  const h = delayRender('fonts');
  Promise.all(FACES.map(([fam, file, w, st]) => { const ff = new FontFace(fam, `url(${staticFile('fonts/' + file + '.woff2')})`, { weight: w, style: st }); document.fonts.add(ff); return ff.load(); }))
    .then(() => continueRender(h)).catch((e) => { console.error(e); continueRender(h); });
}
export const OSW = "'PX Oswald'";
export const BAR = "'PX Barlow'";
export const OLD = "'PX Old'";
export const SER = "'PX Serif'";

export const GOLD = '#f2b632';
export const GREEN = '#7dffb0';
export const RED = '#d8262b';
const C = { extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const };
export const ease = Easing.bezier(0.22, 1, 0.36, 1);
export const fadeIO = (f: number, dur: number, a = 10, b = 10) => interpolate(f, [0, a, dur - b, dur], [0, 1, 1, 0], C);

// ---------- footage ----------
export const Footage: React.FC<{ src: string; from?: number; dim?: number; zoom?: [number, number]; blur?: number; rate?: number; pos?: string }> =
  ({ src, from = 0, dim = 0.2, zoom = [1.0, 1.07], blur = 0, rate = 1, pos = 'center' }) => {
    const f = useCurrentFrame(), { durationInFrames } = useVideoConfig();
    const s = interpolate(f, [0, durationInFrames], zoom, C);
    return (
      <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
        <AbsoluteFill style={{ transform: `scale(${s})`, transformOrigin: pos, filter: blur ? `blur(${blur}px)` : undefined }}>
          <OffthreadVideo src={staticFile(`clips/${src}.mp4`)} trimBefore={Math.round(from * 30)} playbackRate={rate} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </AbsoluteFill>
        <AbsoluteFill style={{ background: `rgba(0,0,0,${dim})` }} />
        <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)' }} />
      </AbsoluteFill>
    );
  };

// ---------- labels ----------
export const VersionTag: React.FC<{ text: string; color?: string }> = ({ text, color = '#e9e9e9' }) => {
  const f = useCurrentFrame();
  const x = interpolate(f, [0, 12], [-40, 0], { ...C, easing: ease }), o = interpolate(f, [0, 10], [0, 1], C);
  return <div style={{ position: 'absolute', left: 92, top: 70, opacity: o, transform: `translateX(${x}px)`, border: `3px solid ${color}`, background: 'rgba(10,10,12,0.72)', padding: '10px 26px', fontFamily: BAR, fontWeight: 600, fontSize: 36, letterSpacing: '0.2em', color }}>{text}</div>;
};

export const RecTag: React.FC = () => {
  const f = useCurrentFrame();
  return <div style={{ position: 'absolute', left: 92, top: 74, display: 'flex', alignItems: 'center', gap: 16, fontFamily: BAR, fontWeight: 700, fontSize: 34, letterSpacing: '0.14em', color: '#fff', opacity: interpolate(f, [0, 8], [0, 1], C) }}>
    <div style={{ width: 22, height: 22, borderRadius: 11, background: '#ff3030', opacity: Math.floor(f / 15) % 2 ? 0.25 : 1, boxShadow: '0 0 16px #ff3030' }} />REC · PLAYTEST
  </div>;
};

export const ChapterBadge: React.FC<{ n: number | string; title: string }> = ({ n, title }) => {
  const f = useCurrentFrame();
  const x = interpolate(f, [0, 14], [120, 0], { ...C, easing: ease }), o = interpolate(f, [0, 10], [0, 1], C);
  return <div style={{ position: 'absolute', right: 70, top: 52, opacity: o, transform: `translateX(${x}px)`, background: 'rgba(8,8,10,0.86)', padding: '14px 30px 16px', textAlign: 'right', boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }}>
    <div style={{ fontFamily: BAR, fontWeight: 700, fontSize: 24, letterSpacing: '0.24em', color: GOLD }}>CHAPTER {n}</div>
    <div style={{ fontFamily: OSW, fontWeight: 700, fontSize: 56, lineHeight: 1.05, color: '#fff', letterSpacing: '0.01em' }}>{title}</div>
  </div>;
};

export const Caption: React.FC<{ tag: string; text: string; tagBg?: string; tagColor?: string; dur?: number; width?: number }> = ({ tag, text, tagBg = GOLD, tagColor = '#111', dur, width = 1320 }) => {
  const f = useCurrentFrame(), { durationInFrames } = useVideoConfig();
  const D = dur || durationInFrames;
  const o = fadeIO(f, D, 10, 10), y = interpolate(f, [0, 14], [26, 0], { ...C, easing: ease });
  return <div style={{ position: 'absolute', left: 110, bottom: 118, width, opacity: o, transform: `translateY(${y}px)` }}>
    <div style={{ display: 'inline-block', background: tagBg, color: tagColor, fontFamily: BAR, fontWeight: 700, fontSize: 27, letterSpacing: '0.16em', padding: '4px 14px 3px', marginBottom: 0 }}>{tag}</div><br />
    <div style={{ display: 'inline-block', background: 'rgba(6,6,8,0.78)', padding: '12px 24px 14px', boxShadow: '0 10px 40px rgba(0,0,0,0.55)', fontFamily: BAR, fontWeight: 600, fontSize: 50, lineHeight: 1.2, color: '#fff', textShadow: '0 2px 6px rgba(0,0,0,0.9)' }}>{text}</div>
  </div>;
};

export const QuoteCard: React.FC<{ head: string; quote: string; who: string; role?: string; x?: number; y?: number; rot?: number; w?: number; size?: number }> =
  ({ head, quote, who, role = 'playtester', x = 960, y = 470, rot = -1, w = 1000, size = 52 }) => {
    const f = useCurrentFrame(), { durationInFrames, fps } = useVideoConfig();
    const sp = spring({ frame: f, fps, config: { damping: 14, stiffness: 160 } });
    const s = interpolate(sp, [0, 1], [1.18, 1]), o = Math.min(interpolate(f, [0, 6], [0, 1], C), interpolate(f, [durationInFrames - 8, durationInFrames], [1, 0], C));
    return <div style={{ position: 'absolute', left: x - w / 2, top: y, width: w, opacity: o, transform: `translateY(-50%) rotate(${rot}deg) scale(${s})`,
      background: 'linear-gradient(160deg,#f6ecd2 0%,#efe1bd 60%,#e6d3a6 100%)', padding: '30px 44px 32px', boxShadow: '0 24px 60px rgba(0,0,0,0.6), inset 0 0 60px rgba(150,110,40,0.18)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: '3px solid #5a4a30', paddingBottom: 8, marginBottom: 14 }}>
        <div style={{ fontFamily: OLD, fontWeight: 700, fontSize: 27, letterSpacing: '0.08em', color: '#1d1710' }}>THE PLAYTEST TIMES</div>
        <div style={{ fontFamily: OLD, fontStyle: 'italic', fontSize: 25, color: '#3a2e1e' }}>Paraxitical edition</div>
      </div>
      <div style={{ fontFamily: OLD, fontWeight: 700, fontSize: 38, color: '#15110b', marginBottom: 6, letterSpacing: '0.02em' }}>{head}</div>
      <div style={{ fontFamily: SER, fontStyle: 'italic', fontSize: size, lineHeight: 1.22, color: '#1b150e' }}>“{quote}”</div>
      <div style={{ marginTop: 16, fontFamily: BAR, fontSize: 29, color: '#4d4232', letterSpacing: '0.03em' }}><span style={{ color: '#8f1d16', fontWeight: 700 }}>— {who}</span>, {role}</div>
    </div>;
  };

export const Stamp: React.FC<{ text: string; x: number; y: number; rot?: number; size?: number; color?: string }> = ({ text, x, y, rot = -8, size = 74, color = RED }) => {
  const f = useCurrentFrame(), { durationInFrames } = useVideoConfig();
  const s = interpolate(f, [0, 6], [2.2, 1], { ...C, easing: Easing.in(Easing.quad) }), o = Math.min(interpolate(f, [0, 5], [0, 0.95], C), interpolate(f, [durationInFrames - 8, durationInFrames], [0.95, 0], C));
  return <>
    <Sequence durationInFrames={30}><Audio src={staticFile('audio/n_thud.wav')} volume={0.55} /></Sequence>
    <div style={{ position: 'absolute', left: x, top: y, opacity: o, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${s})`, border: `7px solid ${color}`, color, background: 'rgba(216,38,43,0.14)', padding: '4px 28px 8px', fontFamily: OSW, fontWeight: 700, fontSize: size, letterSpacing: '0.04em', whiteSpace: 'nowrap', textShadow: '0 0 1px rgba(0,0,0,0.3)' }}>{text}</div>
  </>;
};

export const Banner: React.FC<{ text: string; color?: string; y?: number; rot?: number; size?: number }> = ({ text, color = GOLD, y = 760, rot = -2, size = 60 }) => {
  const f = useCurrentFrame(), { durationInFrames } = useVideoConfig();
  const s = interpolate(f, [0, 7], [1.6, 1], { ...C, easing: Easing.in(Easing.quad) }), o = Math.min(interpolate(f, [0, 6], [0, 1], C), interpolate(f, [durationInFrames - 10, durationInFrames], [1, 0], C));
  return <>
    <Sequence durationInFrames={30}><Audio src={staticFile('audio/n_thud.wav')} volume={0.6} /></Sequence>
    <div style={{ position: 'absolute', left: '50%', top: y, opacity: o, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${s})`, border: `5px solid ${color}`, color, background: 'rgba(0,0,0,0.82)', padding: '10px 36px 14px', fontFamily: OSW, fontWeight: 700, fontSize: size, letterSpacing: '0.05em', whiteSpace: 'nowrap', boxShadow: `0 0 40px rgba(242,182,50,0.25)` }}>{text}</div>
  </>;
};

export const Counter: React.FC<{ label: string; to: number; prefix?: string }> = ({ label, to, prefix = '×' }) => {
  const f = useCurrentFrame(), { durationInFrames } = useVideoConfig();
  const v = Math.round(interpolate(f, [8, 50], [0, to], { ...C, easing: ease })), o = fadeIO(f, durationInFrames, 8, 10);
  return <div style={{ position: 'absolute', right: 80, top: 250, textAlign: 'right', opacity: o }}>
    <div style={{ display: 'inline-block', background: 'rgba(6,6,8,0.78)', padding: '4px 12px', fontFamily: BAR, fontWeight: 700, fontSize: 26, letterSpacing: '0.2em', color: '#fff' }}>{label}</div>
    <div style={{ fontFamily: OSW, fontWeight: 700, fontSize: 120, lineHeight: 1, color: GOLD, textShadow: '0 4px 24px rgba(0,0,0,0.8)' }}>{prefix}{v}</div>
  </div>;
};

export const Flash: React.FC<{ color?: string }> = ({ color = '#fff' }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ background: color, opacity: interpolate(f, [0, 2, 9], [0, 0.75, 0], C) }} />;
};

export const Whoosh: React.FC<{ v?: number }> = ({ v = 0.35 }) => <Sequence durationInFrames={30}><Audio src={staticFile('audio/n_whoosh.wav')} volume={v} /></Sequence>;

export const Polaroid: React.FC<{ src: string; x: number; y: number; rot: number; w?: number; cap: string; delay?: number }> = ({ src, x, y, rot, w = 600, cap, delay = 0 }) => {
  const f = useCurrentFrame() - delay, { fps, durationInFrames } = useVideoConfig();
  const sp = spring({ frame: f, fps, config: { damping: 15, stiffness: 120 } });
  const ty = interpolate(sp, [0, 1], [700, 0]), r = interpolate(sp, [0, 1], [rot * 3, rot]);
  const o = interpolate(f + delay, [durationInFrames - 10, durationInFrames], [1, 0], C);
  return <div style={{ position: 'absolute', left: x - w / 2, top: y, width: w, opacity: f < 0 ? 0 : o, transform: `translate(0,-50%) translateY(${ty}px) rotate(${r}deg)`, background: '#f4f1ea', padding: '18px 18px 70px', boxShadow: '0 30px 70px rgba(0,0,0,0.65)' }}>
    <Img src={staticFile(`img/${src}`)} style={{ width: '100%', display: 'block', filter: 'contrast(1.05) saturate(0.95)' }} />
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 16, textAlign: 'center', fontFamily: SER, fontStyle: 'italic', fontSize: 32, color: '#2a241b' }}>{cap}</div>
  </div>;
};

export const Title: React.FC<{ sub?: string; tagline?: string; big?: number }> = ({ sub, tagline, big = 190 }) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, 18], [1.25, 1], { ...C, easing: ease }), o = interpolate(f, [0, 12], [0, 1], C);
  const so = interpolate(f, [16, 30], [0, 1], C), to = interpolate(f, [34, 50], [0, 1], C);
  const glow = '0 0 30px rgba(255,255,255,0.35), 0 0 90px rgba(125,255,176,0.28), 0 6px 30px rgba(0,0,0,0.9)';
  return <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
    <div style={{ opacity: o, transform: `scale(${s})`, fontFamily: OSW, fontWeight: 700, fontSize: big, letterSpacing: '0.03em', color: '#fff', textShadow: glow, lineHeight: 1 }}>
      PARA<span style={{ color: GREEN }}>XI</span>TICAL
    </div>
    {sub && <div style={{ opacity: so, marginTop: 18, fontFamily: BAR, fontWeight: 600, fontSize: 48, letterSpacing: '0.55em', color: GOLD, paddingLeft: '0.55em', textShadow: '0 2px 14px rgba(0,0,0,0.9)' }}>{sub}</div>}
    {tagline && <div style={{ opacity: to, position: 'absolute', bottom: 120, fontFamily: BAR, fontWeight: 600, fontSize: 36, letterSpacing: '0.08em', color: '#eee', background: 'rgba(6,6,8,0.7)', padding: '10px 26px' }} dangerouslySetInnerHTML={{ __html: tagline }} />}
  </AbsoluteFill>;
};
