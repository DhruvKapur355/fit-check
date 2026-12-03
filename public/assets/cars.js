// Simple, original side-view car drawings (generic body styles, no brand designs).
// FC.car({ type: 'sedan' | 'crossover' | 'bigsedan' | 'suv' | 'pickup', paint: '#hex' }) -> SVG string
(function () {
  const SHAPES = {
    // front x, rear x, wheel x's, wheel radius, sill y, nose top y, cowl, roof front, roof rear, tail top, glass end
    sedan:     { x0: 70,  x1: 930, wf: 235, wr: 762, r: 60, sill: 292, nose: 236, cowl: [370, 206], rf: [545, 142], rr: [640, 144], tail: [905, 206], glassEnd: 835, kind: 'fastback' },
    bigsedan:  { x0: 45,  x1: 955, wf: 225, wr: 790, r: 61, sill: 292, nose: 236, cowl: [380, 204], rf: [560, 144], rr: [680, 147], tail: [935, 203], glassEnd: 865, kind: 'fastback' },
    crossover: { x0: 80,  x1: 920, wf: 240, wr: 762, r: 66, sill: 280, nose: 212, cowl: [345, 178], rf: [505, 104], rr: [640, 106], tail: [912, 176], glassEnd: 820, kind: 'fastback' },
    suv:       { x0: 50,  x1: 950, wf: 228, wr: 790, r: 65, sill: 284, nose: 218, cowl: [360, 184], rf: [525, 112], rr: [790, 116], tail: [935, 176], glassEnd: 900, kind: 'hatch' },
    pickup:    { x0: 40,  x1: 960, wf: 215, wr: 790, r: 68, sill: 280, nose: 206, cowl: [330, 180], rf: [500, 108], rr: [640, 106], tail: [955, 172], glassEnd: 655, kind: 'bed' },
  };

  function bodyPath(s) {
    const { x0, x1, wf, wr, r, sill, nose, cowl, rf, rr, tail } = s;
    const a = r + 12; // wheel arch radius
    const p = [];
    p.push(`M ${x0 + 14} ${sill}`);
    p.push(`C ${x0 - 4} ${sill - 22}, ${x0 - 2} ${nose + 10}, ${x0 + 55} ${nose}`); // nose
    p.push(`C ${x0 + 160} ${nose - 10}, ${cowl[0] - 90} ${cowl[1] + 6}, ${cowl[0]} ${cowl[1]}`); // hood
    p.push(`C ${cowl[0] + 70} ${cowl[1] - 30}, ${rf[0] - 70} ${rf[1] + 4}, ${rf[0]} ${rf[1]}`); // windshield
    p.push(`C ${rf[0] + 40} ${rf[1] - 3}, ${rr[0] - 40} ${rr[1] - 3}, ${rr[0]} ${rr[1]}`); // roof
    if (s.kind === 'fastback') {
      p.push(`C ${rr[0] + 110} ${rr[1] + 8}, ${tail[0] - 110} ${tail[1] - 14}, ${tail[0]} ${tail[1]}`);
    } else if (s.kind === 'hatch') {
      p.push(`C ${rr[0] + 90} ${rr[1] + 4}, ${tail[0] - 25} ${tail[1] - 40}, ${tail[0]} ${tail[1]}`);
    } else { // pickup: cab drops to the bed rail
      p.push(`C ${rr[0] + 20} ${rr[1] + 2}, ${rr[0] + 28} ${rr[1] + 30}, ${rr[0] + 32} ${tail[1]}`);
      p.push(`L ${tail[0] - 6} ${tail[1]}`);
    }
    p.push(`C ${x1 + 8} ${tail[1] + 14}, ${x1 + 8} ${sill - 36}, ${x1} ${sill}`); // tail
    p.push(`L ${wr + a} ${sill}`);
    p.push(`A ${a} ${a} 0 0 0 ${wr - a} ${sill}`);
    p.push(`L ${wf + a} ${sill}`);
    p.push(`A ${a} ${a} 0 0 0 ${wf - a} ${sill}`);
    p.push('Z');
    return p.join(' ');
  }

  function glassPath(s) {
    const { cowl, rf, rr, glassEnd } = s;
    const belt = cowl[1] + 4;
    const end = s.kind === 'bed' ? [glassEnd, belt - 2] : [glassEnd, belt + (s.kind === 'fastback' ? 2 : -2)];
    return [
      `M ${cowl[0] + 22} ${belt}`,
      `C ${cowl[0] + 80} ${cowl[1] - 22}, ${rf[0] - 60} ${rf[1] + 14}, ${rf[0] + 6} ${rf[1] + 10}`,
      `C ${rf[0] + 40} ${rf[1] + 7}, ${rr[0] - 40} ${rr[1] + 7}, ${rr[0] - 4} ${rr[1] + 11}`,
      s.kind === 'fastback'
        ? `C ${rr[0] + 80} ${rr[1] + 22}, ${end[0] - 40} ${end[1] - 10}, ${end[0]} ${end[1]}`
        : s.kind === 'hatch'
          ? `C ${rr[0] + 60} ${rr[1] + 14}, ${end[0] - 10} ${end[1] - 30}, ${end[0]} ${end[1]}`
          : `C ${rr[0] + 12} ${rr[1] + 14}, ${end[0]} ${end[1] - 40}, ${end[0]} ${end[1]}`,
      'Z',
    ].join(' ');
  }

  function wheel(cx, cy, r, id) {
    const rim = r * 0.7;
    const spokes = Array.from({ length: 5 }, (_, i) =>
      `<path d="M ${cx} ${cy} L ${cx + rim * 0.95} ${cy - 9} A ${rim * 0.95} ${rim * 0.95} 0 0 1 ${cx + rim * 0.95} ${cy + 9} Z" transform="rotate(${i * 72 + 18} ${cx} ${cy})" fill="url(#${id}-spoke)"/>`
    ).join('');
    return `
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="#121315"/>
      <circle cx="${cx}" cy="${cy}" r="${r - 6}" fill="none" stroke="#1d1f22" stroke-width="3"/>
      <circle cx="${cx}" cy="${cy}" r="${rim}" fill="url(#${id}-rim)"/>
      ${spokes}
      <circle cx="${cx}" cy="${cy}" r="${rim}" fill="none" stroke="#9aa0a6" stroke-opacity=".5" stroke-width="1.5"/>
      <circle cx="${cx}" cy="${cy}" r="${r * 0.13}" fill="#2a2c30"/>`;
  }

  let n = 0;
  function car({ type = 'sedan', paint = '#e9eaec', shadow = true } = {}) {
    const s = SHAPES[type] || SHAPES.sedan;
    const id = `car${++n}`;
    const cy = s.sill;
    const dark = isDark(paint);
    const doorX = Math.round((s.cowl[0] + s.rr[0]) / 2) + (s.kind === 'bed' ? -40 : 10);
    return `
<svg class="car-svg" viewBox="0 0 1000 380" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Illustration of a ${type}">
  <defs>
    <linearGradient id="${id}-paint" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${shade(paint, dark ? 0.28 : 0.12)}"/>
      <stop offset=".42" stop-color="${paint}"/>
      <stop offset=".58" stop-color="${shade(paint, dark ? -0.15 : -0.12)}"/>
      <stop offset="1" stop-color="${shade(paint, -0.38)}"/>
    </linearGradient>
    <linearGradient id="${id}-glass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3b4048"/><stop offset=".5" stop-color="#15181c"/><stop offset="1" stop-color="#0b0c0e"/>
    </linearGradient>
    <radialGradient id="${id}-rim" cx=".4" cy=".35" r=".8">
      <stop offset="0" stop-color="#d9dce0"/><stop offset=".6" stop-color="#8d939a"/><stop offset="1" stop-color="#4a4f55"/>
    </radialGradient>
    <linearGradient id="${id}-spoke" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#3a3d42"/><stop offset="1" stop-color="#202226"/>
    </linearGradient>
    <linearGradient id="${id}-shine" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <filter id="${id}-blur" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="9"/></filter>
  </defs>
  ${shadow ? `<ellipse cx="500" cy="${cy + s.r - 4}" rx="${(s.x1 - s.x0) / 2 + 10}" ry="16" fill="#000" opacity=".38" filter="url(#${id}-blur)"/>` : ''}
  ${[s.wf, s.wr].map((x) => `<path d="M ${x - s.r - 12} ${s.sill} A ${s.r + 12} ${s.r + 12} 0 0 1 ${x + s.r + 12} ${s.sill} Z" fill="#0d0e10"/>`).join('')}
  <path d="${bodyPath(s)}" fill="url(#${id}-paint)"/>
  <path d="${glassPath(s)}" fill="url(#${id}-glass)"/>
  <path d="M ${s.cowl[0] + 40} ${s.cowl[1] + 22} C ${doorX} ${s.cowl[1] + 18}, ${s.tail[0] - 140} ${s.tail[1] + 4}, ${s.tail[0] - 30} ${s.tail[1] + 8}" stroke="url(#${id}-shine)" stroke-width="3" fill="none"/>
  <path d="M ${doorX} ${s.cowl[1] + 8} L ${doorX + 4} ${s.sill - 24}" stroke="#000" stroke-opacity=".25" stroke-width="1.5"/>
  <rect x="${doorX - 70}" y="${s.cowl[1] + 30}" width="26" height="4" rx="2" fill="#000" opacity=".22"/>
  <rect x="${doorX + 40}" y="${s.cowl[1] + 30}" width="26" height="4" rx="2" fill="#000" opacity=".22"/>
  <path d="M ${s.x0 + 8} ${s.nose + 16} C ${s.x0 + 30} ${s.nose + 6}, ${s.x0 + 70} ${s.nose + 2}, ${s.x0 + 92} ${s.nose + 4}" stroke="#f4f6fb" stroke-width="5" stroke-linecap="round" fill="none" opacity=".95"/>
  <path d="M ${s.x1 - 2} ${s.tail[1] + 12} L ${s.x1 - 46} ${s.tail[1] + 8}" stroke="#d1202f" stroke-width="5" stroke-linecap="round"/>
  <path d="M ${s.x0 + 30} ${s.sill - 8} L ${s.x1 - 24} ${s.sill - 8}" stroke="#000" stroke-opacity=".18" stroke-width="10"/>
  ${wheel(s.wf, cy, s.r, id)}
  ${wheel(s.wr, cy, s.r, id)}
</svg>`;
  }

  function hexToRgb(h) {
    const v = h.replace('#', '');
    const f = v.length === 3 ? v.split('').map((c) => c + c).join('') : v;
    return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
  }
  function shade(hex, amt) {
    const [r, g, b] = hexToRgb(hex);
    const t = amt < 0 ? 0 : 255;
    const p = Math.abs(amt);
    const c = (x) => Math.round((t - x) * p + x).toString(16).padStart(2, '0');
    return `#${c(r)}${c(g)}${c(b)}`;
  }
  function isDark(hex) {
    const [r, g, b] = hexToRgb(hex);
    return 0.299 * r + 0.587 * g + 0.114 * b < 110;
  }

  window.FC = Object.assign(window.FC || {}, { car, SHAPES });
})();
