// Lighting for each fishing period. Colours are sRGB hex. Sun angles are degrees:
// azimuth 0 is straight ahead of the angler, positive to the right.
export const TIMES = {
  morning: {
    label: 'Morning', clock: '7:52 AM', air: '−11°F, light snow',
    sun: { az: 24, el: 5.5, color: '#ffb27a', power: 3.0 },
    zenith: '#3f649c', mid: '#9fa9c4', horizon: '#f2b08a', glow: '#ff9a55', glowPower: 0.9, disc: 1, halo: 0.55,
    cloud: 0.55, cloudColor: '#ffc9ae', stars: 0, aurora: 0,
    hemi: { sky: '#9db4dc', ground: '#a9a3b5', power: 1.25 }, fog: 0.0042, mist: 0.75, exposure: 1.0,
    snow: 0.7, drift: 0.25, tree: '#8a7f8c', windows: 0.7, lantern: 0, headlamp: 0
  },
  day: {
    label: 'Day', clock: '12:40 PM', air: '4°F, clear and breezy',
    sun: { az: -48, el: 24, color: '#fff1dc', power: 3.7 },
    zenith: '#2d68b4', mid: '#7fb0de', horizon: '#d3e4f0', glow: '#fff3df', glowPower: 0.5, disc: 1, halo: 0.3,
    cloud: 0.35, cloudColor: '#ffffff', stars: 0, aurora: 0,
    hemi: { sky: '#8fb8ec', ground: '#c7d6e6', power: 1.35 }, fog: 0.0016, mist: 0.15, exposure: 0.82,
    snow: 0, drift: 1, tree: '#a9b4ba', windows: 0.05, lantern: 0, headlamp: 0
  },
  night: {
    label: 'Night', clock: '8:15 PM', air: '−19°F, dead calm',
    sun: { az: -58, el: 34, color: '#8fb0ea', power: 0.5 },
    zenith: '#03060f', mid: '#0a1630', horizon: '#1b3050', glow: '#7f9fd8', glowPower: 0.12, disc: 0.5, halo: 0.0,
    cloud: 0.05, cloudColor: '#24344f', stars: 1, aurora: 1,
    hemi: { sky: '#32527e', ground: '#1a2639', power: 0.75 }, fog: 0.0022, mist: 0.3, exposure: 1.15,
    snow: 0.08, drift: 0.05, tree: '#1d2a3d', windows: 1.6, lantern: 1, headlamp: 1
  }
};
