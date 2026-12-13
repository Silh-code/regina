/* ============================================================================
   Симулятор молитв Genshin Impact — фан-проект. Не связан с HoYoverse.
   Vanilla JS SPA: гача-движок, катсцены, WebAudio, профиль, подарок, админка.
   ============================================================================ */
'use strict';

/* ---------------- Утилиты ---------------- */
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => new Intl.NumberFormat('ru-RU').format(Math.round(n || 0));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let __uid = 0;
const uid = () => Date.now().toString(36) + (++__uid).toString(36) + Math.random().toString(36).slice(2, 6);
const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 233280; return h; };
const dateKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const yesterdayKey = () => { const t = new Date(); t.setDate(t.getDate() - 1); return dateKey(t); };
const msToMidnight = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n; };
const fmtDate = ts => new Date(ts).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
const fmtDay = ts => new Date(ts).toLocaleDateString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' });
function fmtLeft(ms) {
  if (ms <= 0) return '00:00:00';
  const s = Math.floor(ms / 1000), d = Math.floor(s / 86400);
  const hh = String(Math.floor(s % 86400 / 3600)).padStart(2, '0'), mm = String(Math.floor(s % 3600 / 60)).padStart(2, '0'), ss = String(s % 60).padStart(2, '0');
  return (d > 0 ? d + ' д ' : '') + hh + ':' + mm + ':' + ss;
}
const toLocalInput = ts => { const d = new Date(ts); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const jclone = o => JSON.parse(JSON.stringify(o));

/* ---------------- Элементы и иконки ---------------- */
const EL = {
  pyro: { n: 'Пиро', c: '#FF9B54', d: '#7a2d12' }, hydro: { n: 'Гидро', c: '#4CC2F1', d: '#123f63' },
  electro: { n: 'Электро', c: '#C084FC', d: '#3d1f66' }, anemo: { n: 'Анемо', c: '#6FD8C0', d: '#14524a' },
  dendro: { n: 'Дендро', c: '#A8D65C', d: '#2f4d14' }, cryo: { n: 'Крио', c: '#A6DCE8', d: '#23505f' },
  geo: { n: 'Гео', c: '#F0C24A', d: '#5f4514' }, none: { n: 'Нейтральный', c: '#B9C6E8', d: '#2b3352' }
};
const GLYPH = {
  pyro: '<path d="M12 2 C 14 6 18 8.5 18 14 A 6 6 0 0 1 6 14 C 6 10.5 8.6 8.4 9.2 5.4 C 10.6 6.4 11.6 7.8 12.1 9.4 C 13 7.4 12.9 4.6 12 2 Z"/>',
  hydro: '<path d="M12 2 C 15 7 19 10.6 19 15 A 7 7 0 0 1 5 15 C 5 10.6 9 7 12 2 Z"/><circle cx="9.4" cy="15.6" r="1.6" fill="#fff" opacity="0.55"/>',
  electro: '<path d="M13.4 2 L5.4 13.2 L10.4 13.2 L8.6 22 L18.6 9.8 L13.2 9.8 L15.4 2 Z"/>',
  anemo: '<path d="M12 10.6 C 8.2 10.6 5.4 7.8 6.2 3.8 C 10.2 4.6 12 7.4 12 10.6 Z"/><path d="M13.4 12 C 17 10 20.8 11 22 14.8 C 18.4 16.8 14.6 15.2 13.4 12 Z"/><path d="M10.6 13.2 C 9.8 17 6.4 19.2 2.8 17.6 C 4 13.8 7.6 12.4 10.6 13.2 Z"/><circle cx="12" cy="12" r="1.7"/>',
  dendro: '<path d="M12 2 C 17.6 5.8 19.8 11.6 17 17.4 C 15.2 20.8 12 22 12 22 C 12 22 8.8 20.8 7 17.4 C 4.2 11.6 6.4 5.8 12 2 Z"/><path d="M12 7 L12 19" stroke="#0d1330" stroke-width="1.4" opacity="0.5"/>',
  cryo: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 2.5 L12 21.5 M4 7 L20 17 M20 7 L4 17"/><path d="M12 6 L9.8 4 M12 6 L14.2 4 M12 18 L9.8 20 M12 18 L14.2 20"/></g>',
  geo: '<path fill-rule="evenodd" d="M12 2 L21 12 L12 22 L3 12 Z M12 6.4 L16.9 12 L12 17.6 L7.1 12 Z"/>',
  none: '<path d="M12 3 L14 10 L21 12 L14 14 L12 21 L10 14 L3 12 L10 10 Z"/>'
};
const elIcon = (el, size = 16) => '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" style="color:' + (EL[el] || EL.none).c + ';flex:none" fill="currentColor" aria-hidden="true">' + (GLYPH[el] || GLYPH.none) + '</svg>';
const STAR = 'M12 2l2.9 6.2 6.6.8-4.9 4.6 1.3 6.6-5.9-3.3-5.9 3.3 1.3-6.6L2.5 9l6.6-.8z';
const RC = { 3: '#6db3f2', 4: '#c9a2ff', 5: '#ffd98a' };
function stars(r, size = 13) {
  let s = '<span style="display:inline-flex;gap:1px;color:' + RC[r] + '">';
  for (let i = 0; i < r; i++) s += '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="currentColor"><path d="' + STAR + '"/></svg>';
  return s + '</span>';
}
const ICO = {
  primo: '<svg width="17" height="17" viewBox="0 0 24 24" style="flex:none"><defs><linearGradient id="gPrimo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8fd8ff"/><stop offset="1" stop-color="#ff9ad5"/></linearGradient></defs><path d="M12 1.5 L14.6 9.4 L22.5 12 L14.6 14.6 L12 22.5 L9.4 14.6 L1.5 12 L9.4 9.4 Z" fill="url(#gPrimo)"/><path d="M12 6.5 L13.4 10.6 L17.5 12 L13.4 13.4 L12 17.5 L10.6 13.4 L6.5 12 L10.6 10.6 Z" fill="#fff" opacity="0.85"/></svg>',
  crystal: '<svg width="17" height="17" viewBox="0 0 24 24" style="flex:none"><defs><linearGradient id="gCrys" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9ad5"/><stop offset="1" stop-color="#9a5cf0"/></linearGradient></defs><path d="M12 1.8 L19.5 8.2 L16.4 21.5 L7.6 21.5 L4.5 8.2 Z" fill="url(#gCrys)"/><path d="M12 1.8 L12 21.5 M4.5 8.2 L19.5 8.2" stroke="#fff" stroke-width="0.8" opacity="0.5" fill="none"/></svg>',
  fate: '<svg width="17" height="17" viewBox="0 0 24 24" style="flex:none"><defs><linearGradient id="gFate" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8f2ff"/><stop offset="1" stop-color="#7fa8e0"/></linearGradient></defs><circle cx="12" cy="12" r="10.4" fill="url(#gFate)"/><path d="M12 4 L13.8 10.2 L20 12 L13.8 13.8 L12 20 L10.2 13.8 L4 12 L10.2 10.2 Z" fill="#fff" opacity="0.9"/></svg>',
  sndOn: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><path d="M11 5 6 9H2v6h4l5 4z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
  sndOff: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="flex:none"><path d="M11 5 6 9H2v6h4l5 4z" fill="currentColor" stroke="none"/><path d="M16 9l6 6M22 9l-6 6"/></svg>'
};
const WT = { sword: 'Одноручный меч', claymore: 'Двуручный меч', polearm: 'Копьё', bow: 'Лук', catalyst: 'Катализатор' };
const BTYPE = { character: 'Ивент персонажа', weapon: 'Оружейный ивент', standard: 'Стандартный' };
const kindName = k => k === 'character' ? 'Персонаж' : 'Оружие';

/* ---------------- Генеративная графика (SVG dataURL) ---------------- */
const svgURL = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
function starsSeed(seed, n, w, h) {
  let r = seed || 7, out = '';
  const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
  for (let i = 0; i < n; i++) out += '<circle cx="' + (rnd() * w).toFixed(1) + '" cy="' + (rnd() * h).toFixed(1) + '" r="' + (rnd() * 1.6 + 0.4).toFixed(2) + '" fill="#fff" opacity="' + (rnd() * 0.65 + 0.2).toFixed(2) + '"/>';
  return out;
}
function rays(cx, cy, rad, color) {
  let out = '';
  for (let a = 0; a < 360; a += 30) {
    const r1 = (a - 3) * Math.PI / 180, r2 = (a + 3) * Math.PI / 180;
    out += '<path d="M' + cx + ' ' + cy + ' L' + (cx + Math.cos(r1) * rad).toFixed(1) + ' ' + (cy + Math.sin(r1) * rad).toFixed(1) + ' L' + (cx + Math.cos(r2) * rad).toFixed(1) + ' ' + (cy + Math.sin(r2) * rad).toFixed(1) + ' Z" fill="' + color + '" opacity="0.1"/>';
  }
  return out;
}
function constellation(seed, cx, cy) {
  let r = seed || 3, out = ''; const pts = [];
  const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
  for (let i = 0; i < 6; i++) { const a = rnd() * 6.28, d = 130 + rnd() * 85; pts.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.9]); }
  out += '<polyline points="' + pts.map(p => p[0].toFixed(0) + ',' + p[1].toFixed(0)).join(' ') + '" fill="none" stroke="#fff" stroke-width="1" opacity="0.4"/>';
  pts.forEach(p => { out += '<circle cx="' + p[0].toFixed(0) + '" cy="' + p[1].toFixed(0) + '" r="3" fill="#fff" opacity="0.9"/>'; });
  return out;
}
const WPN = {
  sword: '<path d="M300 110 L318 150 L318 452 L300 476 L282 452 L282 150 Z"/><rect x="256" y="452" width="88" height="18" rx="9"/><rect x="291" y="470" width="18" height="78" rx="8"/><circle cx="300" cy="560" r="13"/>',
  claymore: '<path d="M300 96 L344 160 L338 430 L300 470 L262 430 L256 160 Z"/><rect x="252" y="452" width="96" height="20" rx="10"/><rect x="290" y="472" width="20" height="86" rx="9"/><circle cx="300" cy="572" r="14"/>',
  polearm: '<rect x="295" y="196" width="10" height="420" rx="5"/><path d="M300 84 C 326 120 326 172 300 204 C 274 172 274 120 300 84 Z"/><circle cx="300" cy="212" r="10"/>',
  bow: '<path d="M250 130 C 380 240 380 560 250 670 L 264 670 C 388 555 388 245 264 130 Z"/><rect x="252" y="130" width="4" height="540"/><rect x="180" y="396" width="240" height="8"/><path d="M420 380 L456 400 L420 420 Z"/>',
  catalyst: '<circle cx="300" cy="380" r="78"/><path fill-rule="evenodd" d="M170 380 a130 34 0 1 0 260 0 a130 34 0 1 0 -260 0 M184 380 a116 22 0 1 1 232 0 a116 22 0 1 1 -232 0"/><circle cx="170" cy="380" r="13"/><circle cx="430" cy="380" r="13"/><circle cx="300" cy="346" r="10"/>'
};
const ART = {
  item(it) {
    const e = EL[it.element] || EL.none, seed = hash(it.name || 'x'), col = e.c;
    const glyph = (GLYPH[it.element] || GLYPH.none).split('currentColor').join(col);
    const center = it.kind === 'weapon'
      ? '<g transform="rotate(-30 300 400)"><g filter="url(#blur)" opacity="0.85" fill="' + col + '">' + (WPN[it.weaponType] || WPN.sword) + '</g><g fill="url(#mt)" stroke="#0d1330" stroke-width="2">' + (WPN[it.weaponType] || WPN.sword) + '</g></g><g transform="translate(508 96) scale(3.4) translate(-12 -12)" fill="' + col + '" opacity="0.85">' + glyph + '</g>'
      : '<g transform="translate(300 350) scale(10.5) translate(-12 -12)" fill="' + col + '" opacity="0.95">' + glyph + '</g><g>' + constellation(seed, 300, 350) + '</g>';
    return svgURL('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800"><defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + e.d + '"/><stop offset="0.55" stop-color="#101736"/><stop offset="1" stop-color="#0a0f26"/></linearGradient><radialGradient id="gl" cx="0.5" cy="0.42" r="0.62"><stop offset="0" stop-color="' + col + '" stop-opacity="0.5"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></radialGradient><linearGradient id="mt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2f6ff"/><stop offset="0.5" stop-color="#aebfe0"/><stop offset="1" stop-color="#6f81a8"/></linearGradient><filter id="blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="14"/></filter></defs><rect width="600" height="800" fill="url(#bg)"/>' + starsSeed(seed, 46, 600, 800) + '<rect width="600" height="800" fill="url(#gl)"/><g stroke="' + col + '" fill="none"><circle cx="300" cy="360" r="205" stroke-width="1.5" opacity="0.45"/><circle cx="300" cy="360" r="168" stroke-width="1" stroke-dasharray="4 10" opacity="0.6"/></g>' + rays(300, 360, 218, col) + center + '<path d="M0 640 C 150 600 240 660 300 700 C 380 750 520 720 600 660 L600 800 L0 800 Z" fill="#0a0f26" opacity="0.85"/><g stroke="' + col + '" stroke-width="2" fill="none" opacity="0.75"><path d="M20 20 h60 M20 20 v60"/><path d="M580 20 h-60 M580 20 v60"/><path d="M20 780 h60 M20 780 v-60"/><path d="M580 780 h-60 M580 780 v-60"/></g></svg>');
  },
  banner(type, seedName) {
    const th = type === 'weapon'
      ? { a: '#2a1a52', b: '#C084FC', c: '#6FB7FF', el: 'electro' }
      : type === 'standard'
        ? { a: '#0e2a4a', b: '#6FD8C0', c: '#4CC2F1', el: 'anemo' }
        : { a: '#3a1f4d', b: '#FF9B54', c: '#F0C24A', el: 'pyro' };
    const seed = hash(seedName || type);
    let right = '';
    if (type === 'weapon') {
      right = '<g transform="translate(1180 350) rotate(-24) scale(0.62) translate(-300 -400)"><g fill="' + th.b + '" filter="url(#bb)" opacity="0.8">' + WPN.sword + '</g><g fill="url(#mm)">' + WPN.sword + '</g></g><g transform="translate(1330 360) rotate(22) scale(0.62) translate(-300 -400)"><g fill="' + th.c + '" filter="url(#bb)" opacity="0.8">' + WPN.polearm + '</g><g fill="url(#mm)">' + WPN.polearm + '</g></g>';
    } else if (type === 'standard') {
      const els = ['pyro', 'hydro', 'electro', 'anemo', 'dendro', 'cryo', 'geo'];
      right = els.map((el, i) => '<g transform="translate(' + (960 + i * 82) + ' ' + (200 + Math.sin(i * 1.1) * 60) + ') scale(2.6) translate(-12 -12)" fill="' + EL[el].c + '" opacity="0.9">' + GLYPH[el].split('currentColor').join(EL[el].c) + '</g>').join('') + '<g>' + constellation(seed, 1230, 430) + '</g>';
    } else {
      const g = GLYPH[th.el].split('currentColor').join(th.b);
      right = '<circle cx="1240" cy="330" r="215" fill="none" stroke="' + th.c + '" stroke-width="1.5" opacity="0.5"/><circle cx="1240" cy="330" r="175" fill="none" stroke="' + th.b + '" stroke-dasharray="5 12" opacity="0.65"/>' + rays(1240, 330, 235, th.b) + '<g transform="translate(1240 330) scale(13) translate(-12 -12)" fill="' + th.b + '" opacity="0.95">' + g + '</g><g>' + constellation(seed, 1240, 330) + '</g>';
    }
    return svgURL('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="700" viewBox="0 0 1600 700"><defs><linearGradient id="sky" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" stop-color="' + th.a + '"/><stop offset="0.55" stop-color="#0d1330"/><stop offset="1" stop-color="#080d22"/></linearGradient><radialGradient id="n1" cx="0.75" cy="0.4" r="0.5"><stop offset="0" stop-color="' + th.b + '" stop-opacity="0.34"/><stop offset="1" stop-color="' + th.b + '" stop-opacity="0"/></radialGradient><radialGradient id="n2" cx="0.2" cy="0.85" r="0.5"><stop offset="0" stop-color="' + th.c + '" stop-opacity="0.2"/><stop offset="1" stop-color="' + th.c + '" stop-opacity="0"/></radialGradient><linearGradient id="mm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2f6ff"/><stop offset="0.5" stop-color="#aebfe0"/><stop offset="1" stop-color="#6f81a8"/></linearGradient><filter id="bb" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="16"/></filter></defs><rect width="1600" height="700" fill="url(#sky)"/>' + starsSeed(seed, 130, 1600, 700) + '<rect width="1600" height="700" fill="url(#n1)"/><rect width="1600" height="700" fill="url(#n2)"/><path d="M0 560 L180 470 L340 545 L520 440 L700 555 L880 480 L1060 560 L1240 470 L1420 550 L1600 480 L1600 700 L0 700 Z" fill="#0a0f26" opacity="0.9"/><path d="M0 620 L260 545 L480 615 L760 530 L1040 620 L1320 545 L1600 615 L1600 700 L0 700 Z" fill="#070b1d"/><path d="M600 0 L760 0 L520 700 L400 700 Z" fill="#fff" opacity="0.045"/><path d="M900 0 L980 0 L800 700 L740 700 Z" fill="#fff" opacity="0.035"/>' + right + '<g stroke="' + th.c + '" stroke-width="2" fill="none" opacity="0.6"><path d="M24 24 h80 M24 24 v80"/><path d="M1576 24 h-80 M1576 24 v80"/><path d="M24 676 h80 M24 676 v-80"/><path d="M1576 676 h-80 M1576 676 v-80"/></g></svg>');
  },
  avatar(login) {
    const els = Object.keys(EL).filter(k => k !== 'none');
    const el = els[hash(login) % els.length], e = EL[el];
    const g = GLYPH[el].split('currentColor').join('#fff');
    return svgURL('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><defs><linearGradient id="av" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + e.c + '"/><stop offset="1" stop-color="' + e.d + '"/></linearGradient></defs><circle cx="100" cy="100" r="98" fill="url(#av)"/>' + starsSeed(hash(login) + 5, 14, 200, 200) + '<circle cx="100" cy="100" r="82" fill="none" stroke="#fff" stroke-width="2" opacity="0.5"/><g transform="translate(100 100) scale(4.6) translate(-12 -12)" fill="#fff" opacity="0.95">' + g + '</g></svg>');
  }
};

/* Сжатие загружаемых файлов: canvas → WebP/JPEG ≤ 700 КБ dataURL */
function fileToDataURL(file, maxW, maxKB) {
  return new Promise((res, rej) => {
    if (!file || !/^image\//.test(file.type)) return rej('Выберите файл изображения');
    if (file.size > 15 * 1024 * 1024) return rej('Файл больше 15 МБ');
    const fr = new FileReader();
    fr.onerror = () => rej('Не удалось прочитать файл');
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          const sc = Math.min(1, maxW / w);
          let cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc)), q = 0.85, out = '';
          const cv = document.createElement('canvas'), cx = cv.getContext('2d');
          for (let i = 0; i < 12; i++) {
            cv.width = cw; cv.height = ch;
            cx.clearRect(0, 0, cw, ch); cx.drawImage(img, 0, 0, cw, ch);
            out = cv.toDataURL('image/webp', q);
            if (out.indexOf('data:image/webp') !== 0) {
              cx.globalCompositeOperation = 'destination-over';
              cx.fillStyle = '#101736'; cx.fillRect(0, 0, cw, ch);
              cx.globalCompositeOperation = 'source-over';
              out = cv.toDataURL('image/jpeg', q);
            }
            if (out.length <= maxKB * 1024) return res(out);
            if (q > 0.55) q -= 0.12; else { cw = Math.round(cw * 0.82); ch = Math.round(ch * 0.82); q = 0.8; }
          }
          rej('Не удалось сжать изображение до ' + maxKB + ' КБ');
        } catch (e) { rej('Ошибка обработки изображения'); }
      };
      img.onerror = () => rej('Повреждённое изображение');
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

/* ---------------- Звук: WebAudio-синтез ---------------- */
const AudioSys = {
  ctx: null, master: null, on: localStorage.getItem('gs_sound') !== '0',
  music: { timer: 0, step: 0, next: 0, wind: null },
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.on ? 0.85 : 0;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  },
  setOn(v) {
    this.on = v; localStorage.setItem('gs_sound', v ? '1' : '0');
    if (this.master) {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(v ? 0.85 : 0, t, 0.03);
    }
    renderHeader();
    Toast.show(v ? 'Звук включён' : 'Звук выключен', 'info');
  },
  tone(f, o) {
    if (!this.ensure()) return;
    o = o || {};
    const t = this.ctx.currentTime + Math.max(0, o.at || 0);
    const a = o.a || 0.012, d = o.d || 0.3, g = o.g || 0.1;
    const osc = this.ctx.createOscillator(), gn = this.ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f + o.slide), t + a + d);
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.linearRampToValueAtTime(g, t + a);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    osc.connect(gn); gn.connect(this.master);
    osc.start(t); osc.stop(t + a + d + 0.06);
  },
  noise(o) {
    if (!this.ensure()) return;
    o = o || {};
    const t = this.ctx.currentTime + Math.max(0, o.at || 0), d = o.d || 0.3;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * d));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const fl = this.ctx.createBiquadFilter(); fl.type = o.ft || 'bandpass'; fl.frequency.value = o.f || 800; fl.Q.value = 0.8;
    const gn = this.ctx.createGain();
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.linearRampToValueAtTime(o.g || 0.06, t + Math.min(0.05, d * 0.2));
    gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(fl); fl.connect(gn); gn.connect(this.master);
    src.start(t); src.stop(t + d + 0.05);
  },
  click() { this.tone(1250, { type: 'triangle', d: 0.055, g: 0.04 }); },
  coin() { this.tone(1318.5, { d: 0.09, g: 0.09 }); this.tone(1760, { at: 0.07, d: 0.18, g: 0.09 }); },
  gift() { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(f, { at: i * 0.07, d: 0.55, g: 0.075, type: 'triangle' })); },
  gold() {
    this.tone(65, { d: 0.6, g: 0.2 });
    [523.25, 1046.5, 1567.98, 2093].forEach((f, i) => this.tone(f, { at: 0.02 + i * 0.03, d: 2.2 - i * 0.3, g: 0.11 / (i + 1) }));
    [1046.5, 1318.5, 1567.98, 2093, 2637].forEach((f, i) => this.tone(f, { at: 0.25 + i * 0.06, d: 0.35, g: 0.045, type: 'triangle' }));
    this.noise({ d: 1.2, g: 0.025, f: 6000 });
  },
  reveal(r) {
    if (r === 5) this.gold();
    else if (r === 4) { this.tone(659.25, { d: 0.4, g: 0.09 }); this.tone(987.77, { at: 0.1, d: 0.6, g: 0.08 }); }
    else this.tone(440, { d: 0.18, g: 0.06, type: 'triangle' });
  },
  riser(ms) { this.noise({ d: ms / 1000, g: 0.03, f: 1400 }); this.tone(220, { a: ms / 1000 * 0.8, d: 0.3, g: 0.045, slide: 660 }); },
  impact(r) { this.noise({ d: 0.5, g: r === 5 ? 0.13 : 0.07, f: r === 5 ? 900 : 500 }); this.tone(r === 5 ? 98 : 130, { d: 0.4, g: 0.14 }); },
  pad(f, t) {
    const mk = (fr, g0, type) => {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.value = fr;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(g0, t + 1.1);
      g.gain.setValueAtTime(g0, t + 2.4);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.9);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + 4);
    };
    mk(f, 0.045, 'triangle'); mk(f * 2.003, 0.014, 'sine');
  },
  musicStart() {
    if (!this.ensure()) return;
    const M = this.music;
    if (M.timer) return;
    // тихий «ветер»
    const len = this.ctx.sampleRate * 2, buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const fl = this.ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 260;
    const g = this.ctx.createGain(); g.gain.value = 0.014;
    src.connect(fl); fl.connect(g); g.connect(this.master); src.start();
    M.wind = { src, g };
    M.step = 0; M.next = this.ctx.currentTime + 0.1;
    const chords = [[146.83, 220, 293.66], [110, 164.81, 261.63], [98, 146.83, 246.94], [130.81, 196, 329.63]];
    const pent = [587.33, 659.25, 739.99, 880, 987.77, 1174.66];
    M.timer = setInterval(() => {
      const ct = this.ctx.currentTime;
      while (M.next < ct + 0.6) {
        const i = M.step, t = M.next;
        if (i % 8 === 0) chords[Math.floor(i / 8) % 4].forEach(f => this.pad(f, t));
        if (i % 2 === 0 || Math.random() < 0.3) {
          const f = pent[(i * 3 + Math.floor(Math.random() * 2)) % 6];
          this.tone(f, { at: t - ct, d: 0.9, g: 0.042 });
          this.tone(f * 2, { at: t - ct + 0.02, d: 0.5, g: 0.011 });
        }
        M.step++; M.next += 0.42;
      }
    }, 180);
  },
  musicStop() {
    const M = this.music;
    if (M.timer) { clearInterval(M.timer); M.timer = 0; }
    if (M.wind && this.ctx) {
      try {
        M.wind.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
        M.wind.src.stop(this.ctx.currentTime + 1);
      } catch (e) {}
      M.wind = null;
    }
  }
};

/* ---------------- Звёздный фон ---------------- */
const BG = {
  cv: null, c: null, W: 0, H: 0, stars: [], meteor: null, nextMeteor: 5, raf: 0,
  start() {
    this.cv = $('#bg-canvas'); this.c = this.cv.getContext('2d');
    this.size();
    this.stars = Array.from({ length: 110 }, () => ({
      x: Math.random(), y: Math.random(), r: Math.random() * 1.4 + 0.4,
      s: Math.random() * 0.00012 + 0.00003, p: Math.random() * 6.28, tw: Math.random() * 1.5 + 0.5,
      col: Math.random() < 0.72 ? '#cfd8ff' : (Math.random() < 0.5 ? '#ffe9c0' : '#bdf2e4')
    }));
    const loop = () => {
      this.raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      const t = performance.now() / 1000, c = this.c;
      c.clearRect(0, 0, this.W, this.H);
      for (const s of this.stars) {
        s.y -= s.s; if (s.y < -0.02) { s.y = 1.02; s.x = Math.random(); }
        c.globalAlpha = 0.3 + 0.55 * Math.abs(Math.sin(t * s.tw + s.p));
        c.fillStyle = s.col;
        c.beginPath(); c.arc(s.x * this.W, s.y * this.H, s.r, 0, 6.28); c.fill();
      }
      if (t > this.nextMeteor) {
        this.meteor = { x: this.W * (0.3 + Math.random() * 0.6), y: this.H * Math.random() * 0.35, vx: -(5 + Math.random() * 4), vy: 2.5 + Math.random() * 2, life: 1 };
        this.nextMeteor = t + 7 + Math.random() * 9;
      }
      if (this.meteor) {
        const m = this.meteor;
        m.x += m.vx; m.y += m.vy; m.life -= 0.02;
        if (m.life <= 0) this.meteor = null;
        else {
          c.globalAlpha = m.life * 0.7;
          const gr = c.createLinearGradient(m.x, m.y, m.x - m.vx * 9, m.y - m.vy * 9);
          gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'transparent');
          c.strokeStyle = gr; c.lineWidth = 1.6;
          c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(m.x - m.vx * 9, m.y - m.vy * 9); c.stroke();
        }
      }
      c.globalAlpha = 1;
    };
    loop();
  },
  size() {
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    this.W = innerWidth; this.H = innerHeight;
    this.cv.width = this.W * dpr; this.cv.height = this.H * dpr;
    this.cv.style.width = this.W + 'px'; this.cv.style.height = this.H + 'px';
    this.c.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
};

/* ---------------- Состояние ---------------- */
const S = {
  data: { users: [], banners: [], items: [], pulls: [], transactions: [], gifts: [] },
  mode: 'local', session: localStorage.getItem('gs_session') || null, booted: false,
  lastDay: dateKey(new Date()), prevWallet: null,
  ui: {
    page: 'wish', bannerId: null, authMode: 'login', adminTab: 'users',
    userQ: '', userSort: 'date', itemFilter: 'all', invKind: 'all', invRar: 'all',
    histType: 'character', histLimit: 20, profLimit: 12, profRar: 'all',
    udTab: 'inv', udUid: null, udLimit: 20, donTab: 'packs', ex: { c2p: 0, p2f: 1 },
    confirmYes: null, undo: null, edit: null, expSet: new Set()
  }
};
function normUser(u) {
  if (!u) return u;
  u.currencies = Object.assign({ primogems: 0, crystals: 0, fates: 0 }, u.currencies);
  u.pity = u.pity || {};
  u.pity.character = Object.assign({ c5: 0, c4: 0, g5: false, g4: false }, u.pity.character);
  u.pity.weapon = Object.assign({ c5: 0, c4: 0, g4: false, points: 0, target: null }, u.pity.weapon);
  u.pity.standard = Object.assign({ c5: 0, c4: 0 }, u.pity.standard);
  u.stats = Object.assign({ total: 0, r5: 0, r4: 0, r3: 0, pitySum: 0 }, u.stats);
  u.inventory = u.inventory || {};
  u.gift = Object.assign({ last: null, streak: 0 }, u.gift);
  u.firstPurchases = u.firstPurchases || {};
  u.spent = u.spent || 0;
  u.role = u.role || 'user';
  return u;
}
const me = () => normUser(S.data.users.find(u => u.id === S.session) || null);
const isAdmin = () => { const u = me(); return !!u && u.role === 'admin'; };
const byId = id => S.data.items.find(i => i.id === id);
function activeBanners() { return S.data.banners.filter(b => b.active !== false).sort((a, b) => (a.order || 0) - (b.order || 0)); }
function currentBanner() {
  const act = activeBanners();
  if (!act.length) return null;
  let b = act.find(x => x.id === S.ui.bannerId);
  if (!b) { b = act[0]; S.ui.bannerId = b.id; }
  return b;
}
const myPulls = () => S.data.pulls.filter(p => p.uid === S.session).sort((a, b) => b.ts - a.ts);

/* ---------------- Дефолтный контент ---------------- */
const PACKS = [
  { id: 'p60', base: 60, bonus: 0, price: 89 },
  { id: 'p300', base: 300, bonus: 30, price: 449 },
  { id: 'p980', base: 980, bonus: 110, price: 1390 },
  { id: 'p1980', base: 1980, bonus: 260, price: 2790 },
  { id: 'p3280', base: 3280, bonus: 600, price: 4590 },
  { id: 'p6480', base: 6480, bonus: 1600, price: 8990 }
];
const GIFT_REWARDS = [
  { t: 'primo', n: 60 }, { t: 'fate', n: 1 }, { t: 'primo', n: 80 }, { t: 'fate', n: 1 },
  { t: 'primo', n: 100 }, { t: 'fate', n: 2 }, { t: 'primo', n: 160 }
];
function freshUser(login, pass, role) {
  const starter = S.data.items.find(i => i.rarity === 4 && i.kind === 'character') || S.data.items.find(i => i.rarity === 4);
  return normUser({
    id: login.toLowerCase(), login, password: pass, role: role || 'user',
    avatar: ART.avatar(login), createdAt: Date.now(), spent: 0,
    currencies: { primogems: 0, crystals: 0, fates: 10 },
    inventory: starter ? { [starter.id]: 1 } : {},
    gift: { last: null, streak: 0 }, firstPurchases: {}
  });
}
function seedDefaults() {
  const mk = (id, name, rarity, kind, element, wt, std) => {
    const it = { id, name, rarity, kind, element, weaponType: kind === 'weapon' ? wt : null, std: !!std };
    it.image = ART.item(it);
    return it;
  };
  const items = [
    mk('it-aurelia', 'Аурелия', 5, 'character', 'pyro', null, false),
    mk('it-kairos', 'Кайрос', 5, 'character', 'cryo', null, true),
    mk('it-vesper', 'Веспер', 5, 'character', 'electro', null, true),
    mk('it-talia', 'Талия', 5, 'character', 'anemo', null, true),
    mk('it-dawnblade', 'Рассветный клинок', 5, 'weapon', 'none', 'sword', false),
    mk('it-skyspear', 'Копьё небесной оси', 5, 'weapon', 'none', 'polearm', false),
    mk('it-eclipsebow', 'Лук затмения', 5, 'weapon', 'none', 'bow', true),
    mk('it-nightgrimoire', 'Гримуар вечной ночи', 5, 'weapon', 'none', 'catalyst', true),
    mk('it-lien', 'Лиэн', 4, 'character', 'hydro', null, true),
    mk('it-scarlet', 'Скарлет', 4, 'character', 'pyro', null, true),
    mk('it-nimb', 'Нимб', 4, 'character', 'dendro', null, true),
    mk('it-ravenblade', 'Клинок ворона', 4, 'weapon', 'none', 'sword', true),
    mk('it-moonstrings', 'Струны луны', 4, 'weapon', 'none', 'bow', true),
    mk('it-stormstaff', 'Посох бури', 4, 'weapon', 'none', 'catalyst', true),
    mk('it-apprentice', 'Меч ученика', 3, 'weapon', 'none', 'sword', true),
    mk('it-hunterbow', 'Охотничий лук', 3, 'weapon', 'none', 'bow', true),
    mk('it-militia', 'Копьё ополчения', 3, 'weapon', 'none', 'polearm', true),
    mk('it-notes', 'Ученические записи', 3, 'weapon', 'none', 'catalyst', true),
    mk('it-recruit', 'Двуручник новобранца', 3, 'weapon', 'none', 'claymore', true)
  ];
  const now = Date.now(), D = 86400000;
  const banners = [
    { id: 'bn-event', name: 'Эпифания пламени', type: 'character', image: ART.banner('character', 'Эпифания пламени'), endsAt: now + 19 * D, featured5: ['it-aurelia'], featured4: ['it-lien', 'it-scarlet', 'it-nimb'], active: true, order: 1 },
    { id: 'bn-weapon', name: 'Воплощение божества', type: 'weapon', image: ART.banner('weapon', 'Воплощение божества'), endsAt: now + 19 * D, featured5: ['it-dawnblade', 'it-skyspear'], featured4: ['it-ravenblade', 'it-moonstrings', 'it-stormstaff'], active: true, order: 2 },
    { id: 'bn-standard', name: 'Жажда странствий', type: 'standard', image: ART.banner('standard', 'Жажда странствий'), endsAt: now + 730 * D, featured5: [], featured4: [], active: true, order: 3 }
  ];
  // временно в S.data, чтобы гача-движок видел пулы для демо-истории
  S.data.items = items; S.data.banners = banners;

  const admin = freshUser('admin', '725567', 'admin');
  admin.createdAt = now - 30 * D;
  admin.currencies = { primogems: 64000, crystals: 8080, fates: 40 };

  const trav = freshUser('traveler', '1234', 'user');
  trav.createdAt = now - 6 * D;
  trav.spent = 449;
  trav.firstPurchases = { p300: true };
  trav.currencies = { primogems: 9240, crystals: 300, fates: 4 };
  trav.gift = { last: yesterdayKey(), streak: 2 };
  const pulls = [];
  let ts = now - 3 * D;
  const plan = [[banners[0], 12], [banners[1], 10], [banners[2], 12]];
  for (const [b, n] of plan) for (let i = 0; i < n; i++) {
    const r = Gacha.roll(trav, b);
    ts += 3600000;
    pulls.push({ id: 'p' + uid(), uid: trav.id, bannerId: b.id, bannerName: b.name, btype: b.type, itemId: r.item.id, itemName: r.item.name, rarity: r.rarity, pity: r.rarity === 5 ? r.pity : null, isNew: r.isNew, ts, batch: 'seed' });
  }
  const txns = [{ id: 't' + uid(), uid: trav.id, login: trav.login, packId: 'p300', crystals: 630, price: 449, first: true, ts: now - 3 * D - 3600000 }];
  const gifts = [
    { id: 'g' + uid(), uid: trav.id, day: 1, streak: 1, reward: GIFT_REWARDS[0], ts: now - 2 * D },
    { id: 'g' + uid(), uid: trav.id, day: 2, streak: 2, reward: GIFT_REWARDS[1], ts: now - 1 * D }
  ];
  DB.addMany('items', items);
  DB.addMany('banners', banners);
  DB.upsert('users', admin);
  DB.upsert('users', trav);
  DB.addMany('pulls', pulls);
  DB.addMany('transactions', txns);
  DB.addMany('gifts', gifts);
}

/* ---------------- Гача-движок (копия механик Genshin) ---------------- */
const Gacha = {
  cfg(type) {
    return type === 'weapon'
      ? { b5: 0.007, soft: 63, hard: 80, step: 0.07, r4up: 0.75 }
      : { b5: 0.006, soft: 74, hard: 90, step: 0.06, r4up: 0.5 };
  },
  pools(banner) {
    const items = S.data.items;
    const r5 = items.filter(i => i.rarity === 5), r4 = items.filter(i => i.rarity === 4), r3 = items.filter(i => i.rarity === 3);
    return {
      r4, r3, r5,
      feat5: (banner.featured5 || []).map(byId).filter(Boolean),
      feat4: (banner.featured4 || []).map(byId).filter(Boolean),
      std5: r5.filter(i => i.std),
      std5c: r5.filter(i => i.std && i.kind === 'character'),
      std5w: r5.filter(i => i.std && i.kind === 'weapon')
    };
  },
  pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; },
  fallback(rarity) {
    const it = { id: 'fallback-' + rarity, name: rarity === 5 ? 'Забытая реликвия' : rarity === 4 ? 'Реликвия странника' : 'Оружие ополчения', rarity, kind: 'weapon', element: 'none', weaponType: 'sword' };
    it.image = ART.item(it);
    return it;
  },
  roll(user, banner) {
    const P = this.pools(banner), type = banner.type, p = user.pity[type], C = this.cfg(type);
    const n5 = p.c5 + 1, n4 = p.c4 + 1;
    const p5 = n5 >= C.hard ? 1 : n5 >= C.soft ? Math.min(1, C.b5 + C.step * (n5 - C.soft + 1)) : C.b5;
    const p4 = n4 >= 10 ? 1 : n4 === 9 ? 0.561 : 0.051;
    const r = Math.random();
    const rarity = r < p5 ? 5 : r < p5 + p4 ? 4 : 3;
    let item = null, note = '';
    if (rarity === 5) {
      if (type === 'character') {
        const feat = P.feat5[0] || P.std5c[0] || P.r5[0];
        if (p.g5) { item = feat; p.g5 = false; note = 'гарант ивента'; }
        else if (Math.random() < 0.5) { item = feat; note = '50/50 выигран'; }
        else {
          const pool = P.std5c.filter(i => !feat || i.id !== feat.id);
          item = this.pick(pool.length ? pool : (P.std5c.length ? P.std5c : P.r5));
          p.g5 = true; note = '50/50 проигран';
        }
      } else if (type === 'weapon') {
        const feats = P.feat5;
        const target = p.target ? byId(p.target) : null;
        if (target && p.points >= 2) { item = target; note = 'предначертание'; }
        else if (feats.length && Math.random() < 0.75) { item = this.pick(feats); note = '75% выигран'; }
        else {
          const pool = P.std5w.filter(i => !feats.some(f => f.id === i.id));
          item = this.pick(pool.length ? pool : (P.std5w.length ? P.std5w : feats));
          note = '75% проигран';
        }
        if (target && item) { if (item.id === target.id) p.points = 0; else p.points = Math.min(2, p.points + 1); }
      } else {
        item = this.pick(P.std5.length ? P.std5 : P.r5);
      }
      p.c5 = 0; p.c4 = 0; // 5★ сбрасывает счётчик 4★
    } else if (rarity === 4) {
      const feats = P.feat4;
      if (type !== 'standard' && feats.length) {
        if (p.g4) { item = this.pick(feats); p.g4 = false; note = 'гарант rate-up'; }
        else if (Math.random() < C.r4up) { item = this.pick(feats); }
        else {
          const off = P.r4.filter(i => !feats.some(f => f.id === i.id));
          item = this.pick(off.length ? off : P.r4);
          p.g4 = true;
        }
      } else item = this.pick(P.r4);
      p.c4 = 0; p.c5 = n5;
    } else {
      item = this.pick(P.r3);
      p.c5 = n5; p.c4 = n4;
    }
    if (!item) item = this.fallback(rarity);
    const isNew = !user.inventory[item.id];
    user.inventory[item.id] = (user.inventory[item.id] || 0) + 1;
    user.stats.total++; user.stats['r' + rarity]++;
    if (rarity === 5) user.stats.pitySum += n5;
    return { item, rarity, isNew, pity: n5, note };
  },
  /* Сим-тест инвариантов: window.__gachaTest() в консоли */
  selfTest(nPulls) {
    nPulls = nPulls || 60000;
    const b = currentBanner() || S.data.banners[0];
    const out = {};
    for (const type of ['character', 'weapon', 'standard']) {
      const banner = S.data.banners.find(x => x.type === type) || b;
      const u = normUser({ id: 'sim', login: 'sim', password: '', pity: {}, inventory: {}, stats: {} });
      let max5 = 0, max4 = 0, g5viol = 0, prevLoss = false, r5 = 0;
      for (let i = 0; i < nPulls; i++) {
        const before5 = u.pity[type].c5, before4 = u.pity[type].c4;
        const res = this.roll(u, banner);
        max5 = Math.max(max5, before5 + 1);
        if (res.rarity !== 5) max4 = Math.max(max4, before4 + 1);
        if (res.rarity === 5) {
          r5++;
          if (type === 'character' && prevLoss && banner.featured5[0] && res.item.id !== banner.featured5[0]) g5viol++;
          prevLoss = u.pity.character.g5;
        }
      }
      const hard = type === 'weapon' ? 80 : 90;
      out[type] = { pulls: nPulls, maxPity5: max5, hardOK: max5 <= hard, maxGap4: max4, gap4OK: max4 <= 10, rate5: (r5 / nPulls * 100).toFixed(2) + '%', guarantee5050violations: g5viol };
    }
    console.table(out);
    return out;
  }
};
window.__gachaTest = n => Gacha.selfTest(n);

function doPulls(n) {
  if (FX.active) return;
  const u = me(); if (!u) return;
  const b = currentBanner();
  if (!b) { Toast.show('Нет активных баннеров', 'warn'); return; }
  if (b.endsAt && b.endsAt < Date.now()) { Toast.show('Этот баннер уже завершён', 'warn'); return; }
  const useF = Math.min(u.currencies.fates, n);
  const needP = (n - useF) * 160;
  if (u.currencies.primogems < needP) {
    Toast.show('Недостаточно встреч и примогемов — пополните запас', 'warn');
    openDonate();
    return;
  }
  u.currencies.fates -= useF;
  u.currencies.primogems -= needP;
  if (b.type === 'weapon') {
    const p = u.pity.weapon;
    if (p.target && !(b.featured5 || []).includes(p.target)) { p.target = null; p.points = 0; }
  }
  const res = [], ts = Date.now(), batch = 'b' + uid();
  for (let i = 0; i < n; i++) res.push(Gacha.roll(u, b));
  const docs = res.map((r, i) => ({
    id: 'p' + ts + '_' + i + '_' + uid(), uid: u.id, bannerId: b.id, bannerName: b.name, btype: b.type,
    itemId: r.item.id, itemName: r.item.name, rarity: r.rarity,
    pity: r.rarity === 5 ? r.pity : null, isNew: r.isNew, ts: ts + i, batch
  }));
  DB.upsert('users', u);
  DB.addMany('pulls', docs);
  FX.start(res, b, n);
}

/* ---------------- Катсцена молитвы ---------------- */
const FX = {
  active: false, phase: 'idle', raf: 0, timers: [], res: null, n: 0, idx: 0,
  t0: 0, dur: 0, maxR: 3, banner: null, sky: null, trail: [], parts: [],
  canvas: null, ctx: null, W: 0, H: 0, goldPlayed: false,
  start(res, banner, n) {
    if (this.active) return;
    this.active = true; this.res = res; this.banner = banner; this.n = n; this.idx = 0;
    this.maxR = Math.max.apply(null, res.map(r => r.rarity));
    this.goldPlayed = false; this.trail = []; this.parts = []; this.timers = [];
    $('#fx-root').innerHTML =
      '<div class="fx"><canvas id="fx-cv"></canvas><div class="fx-flash" id="fx-flash" style="--fc:' + RC[this.maxR] + '"></div>' +
      '<button class="btn fx-skip" data-action="fx-skip">Пропустить ⏭</button><div class="fx-stage" id="fx-stage"></div></div>';
    this.canvas = $('#fx-cv'); this.ctx = this.canvas.getContext('2d');
    this.size(); this.sky = this.makeSky();
    this.phase = 'comet'; this.t0 = performance.now();
    this.dur = this.maxR === 5 ? 2600 : this.maxR === 4 ? 2000 : 1600;
    AudioSys.musicStart();
    if (this.maxR === 5) AudioSys.riser(this.dur);
    const loop = () => { this.raf = requestAnimationFrame(loop); this.draw(); };
    loop();
  },
  size() {
    if (!this.canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.W = innerWidth; this.H = innerHeight;
    this.canvas.width = this.W * dpr; this.canvas.height = this.H * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  },
  makeSky() {
    const cv = document.createElement('canvas');
    cv.width = this.W; cv.height = this.H;
    const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, this.W * 0.4, this.H);
    g.addColorStop(0, '#0a0f26'); g.addColorStop(0.5, '#111a3f'); g.addColorStop(1, '#070b1d');
    c.fillStyle = g; c.fillRect(0, 0, this.W, this.H);
    const neb = (x, y, r, col) => {
      const rg = c.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, col); rg.addColorStop(1, 'transparent');
      c.fillStyle = rg; c.fillRect(0, 0, this.W, this.H);
    };
    neb(this.W * 0.7, this.H * 0.3, this.W * 0.4, 'rgba(120,90,220,0.16)');
    neb(this.W * 0.25, this.H * 0.75, this.W * 0.35, 'rgba(60,140,190,0.13)');
    for (let i = 0; i < 170; i++) {
      c.globalAlpha = Math.random() * 0.7 + 0.2;
      c.fillStyle = Math.random() < 0.8 ? '#dfe6ff' : '#ffe9c0';
      c.beginPath(); c.arc(Math.random() * this.W, Math.random() * this.H, Math.random() * 1.5 + 0.3, 0, 6.28); c.fill();
    }
    c.globalAlpha = 1;
    return cv;
  },
  spawnParts(n, col) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, sp = Math.random() * 3.4 + 0.6;
      this.parts.push({ x: this.W / 2, y: this.H * 0.42, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.6, life: 1, r: Math.random() * 2.4 + 0.8, col });
    }
  },
  draw() {
    const c = this.ctx; if (!c) return;
    c.clearRect(0, 0, this.W, this.H);
    if (this.sky) c.drawImage(this.sky, 0, 0, this.W, this.H);
    if (this.phase === 'comet') {
      const t = clamp((performance.now() - this.t0) / this.dur, 0, 1);
      const e = Math.pow(t, 1.9);
      const p0 = { x: -70, y: this.H * 0.74 }, p1 = { x: this.W * 0.42, y: this.H * 0.14 }, p2 = { x: this.W * 0.74, y: this.H * 0.36 };
      const x = (1 - e) * (1 - e) * p0.x + 2 * (1 - e) * e * p1.x + e * e * p2.x;
      const y = (1 - e) * (1 - e) * p0.y + 2 * (1 - e) * e * p1.y + e * e * p2.y;
      this.trail.push({ x, y });
      if (this.trail.length > 46) this.trail.shift();
      const col = RC[this.maxR];
      c.globalCompositeOperation = 'lighter';
      for (let i = 1; i < this.trail.length; i++) {
        const a = i / this.trail.length;
        c.strokeStyle = col; c.globalAlpha = a * 0.55; c.lineWidth = a * 9;
        c.beginPath(); c.moveTo(this.trail[i - 1].x, this.trail[i - 1].y); c.lineTo(this.trail[i].x, this.trail[i].y); c.stroke();
      }
      c.globalAlpha = 1;
      const rg = c.createRadialGradient(x, y, 0, x, y, 34);
      rg.addColorStop(0, '#fff'); rg.addColorStop(0.3, col); rg.addColorStop(1, 'transparent');
      c.fillStyle = rg; c.beginPath(); c.arc(x, y, 34, 0, 6.28); c.fill();
      if (Math.random() < 0.5) this.parts.push({ x, y, vx: (Math.random() - 0.5) * 1.6, vy: (Math.random() - 0.5) * 1.6, life: 0.8, r: Math.random() * 1.8 + 0.5, col });
      c.globalCompositeOperation = 'source-over';
      if (t >= 1) this.burst();
    }
    // частицы
    c.globalCompositeOperation = 'lighter';
    this.parts = this.parts.filter(p => p.life > 0);
    for (const p of this.parts) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.012; p.life -= 0.014;
      c.globalAlpha = Math.max(0, p.life) * 0.85;
      c.fillStyle = p.col;
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.28); c.fill();
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  },
  after(ms, fn) { this.timers.push(setTimeout(fn, ms)); },
  clearTimers() { this.timers.forEach(clearTimeout); this.timers = []; },
  burst() {
    if (this.phase !== 'comet') return;
    this.phase = 'burst';
    const fl = $('#fx-flash'); if (fl) fl.classList.add('on');
    if (this.maxR === 5) { const fx = $('.fx'); if (fx) fx.classList.add('shake'); }
    AudioSys.impact(this.maxR);
    this.spawnParts(this.maxR === 5 ? 70 : 34, RC[this.maxR]);
    this.after(380, () => this.reveal(0));
  },
  reveal(i) {
    this.clearTimers();
    this.phase = 'reveal'; this.idx = i;
    const r = this.res[i], it = r.item;
    const fl = $('#fx-flash');
    if (fl) { fl.classList.remove('mini'); void fl.offsetWidth; fl.classList.add('mini'); }
    $('#fx-stage').innerHTML =
      '<div class="rv" data-action="fx-next">' +
      (r.rarity >= 4 ? '<div class="rv-rays r' + r.rarity + '"></div>' : '') +
      '<div class="rv-card r' + r.rarity + '">' + (r.isNew ? '<span class="rv-new">НОВЫЙ</span>' : '') +
      '<img src="' + it.image + '" alt=""></div>' +
      '<div class="rv-stars" style="color:' + RC[r.rarity] + '">' + stars(r.rarity, 22) + '</div>' +
      '<div class="rv-name">' + esc(it.name) + '</div>' +
      '<div class="rv-meta">' + elIcon(it.element, 17) + ' ' + esc((EL[it.element] || EL.none).n) + ' • ' + kindName(it.kind) + (it.weaponType ? ' • ' + WT[it.weaponType] : '') + '</div>' +
      '<div class="rv-count">' + (i + 1) + ' / ' + this.n + '<span>нажмите, чтобы продолжить</span></div></div>';
    AudioSys.reveal(r.rarity);
    if (r.rarity === 5) { this.goldPlayed = true; this.spawnParts(46, '#ffd98a'); }
    this.after(r.rarity === 5 ? 3200 : 2100, () => this.next());
  },
  next() {
    if (this.phase !== 'reveal') return;
    if (this.idx + 1 < this.n) this.reveal(this.idx + 1);
    else this.summary();
  },
  skip() {
    if (!this.active || this.phase === 'summary') return;
    this.clearTimers();
    if (this.maxR === 5 && !this.goldPlayed) { AudioSys.gold(); this.goldPlayed = true; }
    this.summary();
  },
  summary() {
    this.clearTimers();
    this.phase = 'summary';
    AudioSys.musicStop();
    const sorted = this.res.map((r, i) => ({ r, i })).sort((a, b) => b.r.rarity - a.r.rarity || a.i - b.i);
    const cards = sorted.map((o, k) => {
      const r = o.r;
      return '<div class="sum-card r' + r.rarity + '" style="animation-delay:' + (k * 70) + 'ms">' +
        (r.isNew ? '<i class="sum-new">НОВЫЙ</i>' : '') +
        '<img src="' + r.item.image + '" alt="">' +
        '<div class="istar">' + stars(r.rarity, 10) + '</div>' +
        '<div class="sum-name">' + esc(r.item.name) + '</div></div>';
    }).join('');
    const u = me();
    const canAgain = u && (u.currencies.fates >= this.n || u.currencies.fates * 160 + u.currencies.primogems >= this.n * 160);
    $('#fx-stage').innerHTML =
      '<div class="sum-wrap panel"><div class="sum-head"><h3>Результаты молитвы ×' + this.n + '</h3><span>' + esc(this.banner.name) + '</span></div>' +
      '<div class="sum-grid">' + cards + '</div>' +
      '<div class="sum-foot"><button class="btn ghost" data-action="fx-close">Закрыть</button>' +
      '<button class="btn gold" data-action="fx-again" data-n="' + this.n + '">' + (canAgain ? 'Молитва ×' + this.n + ' ещё раз' : 'Пополнить и повторить') + '</button></div></div>';
    const sk = $('.fx-skip'); if (sk) sk.style.display = 'none';
    if (this.maxR === 5) this.spawnParts(60, '#ffd98a');
  },
  close(cb) {
    this.clearTimers();
    cancelAnimationFrame(this.raf);
    AudioSys.musicStop();
    const root = $('#fx-root'), el = root.firstElementChild;
    if (el) { el.classList.add('out'); setTimeout(() => { root.innerHTML = ''; }, 260); }
    else root.innerHTML = '';
    this.active = false; this.phase = 'idle';
    this.canvas = null; this.ctx = null; this.parts = []; this.trail = [];
    renderPage();
    if (cb) setTimeout(cb, 270);
  }
};

/* ---------------- Тосты / модалки / конфетти ---------------- */
const Toast = {
  show(msg, type, actHtml) {
    const root = $('#toast-root');
    const el = document.createElement('div');
    el.className = 'toast ' + (type || 'info');
    el.innerHTML = '<span style="flex:1">' + msg + '</span>' + (actHtml || '') + '<button class="toast-x" data-action="toast-close" aria-label="Закрыть">✕</button>';
    root.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, actHtml ? 6500 : 3600);
    while (root.children.length > 4) root.firstChild.remove();
  },
  undo(msg, docs) {
    S.ui.undo = docs;
    this.show(esc(msg), 'warn', '<button class="toast-act" data-action="undo-restore">Отменить</button>');
    setTimeout(() => { S.ui.undo = null; }, 6600);
  }
};
const Modal = {
  open(html, wide) {
    const root = $('#modal-root');
    root.innerHTML = '<div class="scrim" data-action="modal-close"></div><div class="modal parch' + (wide ? ' wide' : '') + '" role="dialog" aria-modal="true">' +
      '<i class="orn o-tl"></i><i class="orn o-tr"></i><i class="orn o-bl"></i><i class="orn o-br"></i>' + html + '</div>';
    root.classList.add('on');
  },
  refresh(html) {
    const m = $('.modal'), body = $('.modal-body');
    const sc = body ? body.scrollTop : 0;
    if (m) {
      m.innerHTML = '<i class="orn o-tl"></i><i class="orn o-tr"></i><i class="orn o-bl"></i><i class="orn o-br"></i>' + html;
      const nb = $('.modal-body'); if (nb) nb.scrollTop = sc;
    } else this.open(html);
  },
  close() { const root = $('#modal-root'); root.classList.remove('on'); root.innerHTML = ''; S.ui.confirmYes = null; },
  isOpen() { return $('#modal-root').classList.contains('on'); },
  confirm(text, onYes, yesLabel) {
    S.ui.confirmYes = onYes;
    this.open('<div class="modal-head"><div class="modal-title">Подтверждение</div><button class="modal-x" data-action="modal-close">✕</button></div>' +
      '<div class="modal-body"><p style="font-size:14.5px;line-height:1.65">' + text + '</p>' +
      '<div class="ed-actions"><button class="btn ghost" data-action="modal-close">Отмена</button>' +
      '<button class="btn danger" data-action="confirm-yes">' + (yesLabel || 'Удалить') + '</button></div></div>');
  }
};
function burstAt(x, y, col) {
  const box = document.createElement('div');
  box.className = 'confetti'; box.style.left = x + 'px'; box.style.top = y + 'px';
  let h = '';
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * 6.28, d = 46 + Math.random() * 74;
    h += '<span class="cft" style="color:' + (col || '#F0C24A') + ';--dx:' + (Math.cos(a) * d).toFixed(0) + 'px;--dy:' + (Math.sin(a) * d - 30).toFixed(0) + 'px;--rot:' + ((Math.random() - 0.5) * 300).toFixed(0) + 'deg">✦</span>';
  }
  box.innerHTML = h;
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 950);
}

/* ---------------- Рендер: шапка ---------------- */
function setHdrVar() {
  const h = $('#hdr');
  document.documentElement.style.setProperty('--hdr-h', (h ? h.offsetHeight : 0) + 'px');
}
function renderHeader() {
  const u = me(); if (!u || !$('#hdr')) return;
  const giftReady = u.gift.last !== dateKey(new Date());
  const w = u.currencies;
  const prev = S.prevWallet || {};
  const pulse = k => prev[k] !== undefined && prev[k] !== w[k] ? ' pulse' : '';
  const modeBadge = S.mode === 'cloud'
    ? '<span class="mode-badge cloud" title="Данные синхронизируются через Firebase Firestore в реальном времени"><i></i>Облако Firestore</span>'
    : '<span class="mode-badge local" title="Firebase не настроен или недоступен. Данные хранятся в localStorage этого браузера."><i></i>Локальный режим</span>';
  $('#hdr').innerHTML =
    '<div class="hdr-in">' +
    '<div class="hdr-left"><span class="logo"><span class="lg-star">✦</span><span class="lt">Симулятор молитв</span></span>' + modeBadge + '</div>' +
    '<nav class="hdr-nav">' +
    navBtn('wish', 'Молитвы') + navBtn('gift', 'Подарок', giftReady) + navBtn('profile', 'Профиль') +
    (isAdmin() ? navBtn('admin', 'Админ') : '') +
    '</nav>' +
    '<div class="hdr-right">' +
    '<div class="wallet">' +
    '<span class="wchip' + pulse('primogems') + '" title="Примогемы">' + ICO.primo + '<span>' + fmt(w.primogems) + '<span class="wl">Примогемы</span></span></span>' +
    '<span class="wchip' + pulse('crystals') + '" title="Кристаллы истока">' + ICO.crystal + '<span>' + fmt(w.crystals) + '<span class="wl">Кристаллы</span></span></span>' +
    '<span class="wchip' + pulse('fates') + '" title="Судьбоносные встречи">' + ICO.fate + '<span>' + fmt(w.fates) + '<span class="wl">Встречи</span></span></span>' +
    '</div>' +
    '<button class="btn gold sm" data-action="donate">+ Пополнить</button>' +
    '<button class="btn ghost sound-btn' + (AudioSys.on ? '' : ' off') + '" data-action="sound" aria-pressed="' + AudioSys.on + '">' + (AudioSys.on ? ICO.sndOn : ICO.sndOff) + '<span class="st">Звук: ' + (AudioSys.on ? 'вкл' : 'выкл') + '</span></button>' +
    '<button class="user-chip" data-action="user-menu"><img src="' + u.avatar + '" alt=""><span>' + esc(u.login) + '</span>▾</button>' +
    '</div></div>';
  S.prevWallet = { primogems: w.primogems, crystals: w.crystals, fates: w.fates };
  setHdrVar();
}
function navBtn(page, label, dot) {
  return '<button class="nav-btn' + (S.ui.page === page ? ' active' : '') + '" data-action="nav" data-page="' + page + '">' + label + (dot ? '<span class="dot"></span>' : '') + '</button>';
}
const footerHTML = () =>
  '<footer class="foot"><div class="foot-els">' + ['pyro', 'hydro', 'electro', 'anemo', 'dendro', 'cryo', 'geo'].map(e => elIcon(e, 15)).join('') + '</div>' +
  'Фан-проект. Не связан с HoYoverse. Права на оригинальные материалы принадлежат их правообладателям.<br>' +
  '<span class="mode-badge ' + (S.mode === 'cloud' ? 'cloud' : 'local') + '"><i></i>' + (S.mode === 'cloud' ? 'Облако Firestore' : 'Локальный режим') + '</span></footer>';

/* ---------------- Рендер: вход ---------------- */
function renderShell() {
  const app = $('#app');
  if (!me()) {
    const reg = S.ui.authMode === 'register';
    app.innerHTML =
      '<div class="login-wrap"><div class="login-card parch"><i class="orn o-tl"></i><i class="orn o-tr"></i><i class="orn o-bl"></i><i class="orn o-br"></i>' +
      '<span class="login-logo">✦</span><h1>Симулятор молитв</h1><div class="login-sub">' + (reg ? 'Создайте аккаунт путешественника' : 'Тейват ждёт ваших желаний') + '</div>' +
      '<div class="login-els">' + ['pyro', 'hydro', 'electro', 'anemo', 'dendro', 'cryo', 'geo'].map(e => elIcon(e, 22)).join('') + '</div>' +
      '<form class="auth-form" id="' + (reg ? 'reg-form' : 'login-form') + '">' +
      '<div class="field"><label for="au-login">Логин</label><input id="au-login" autocomplete="username" maxlength="16" placeholder="Например, traveler"></div>' +
      '<div class="field"><label for="au-pass">Пароль</label><input id="au-pass" type="password" autocomplete="' + (reg ? 'new-password' : 'current-password') + '" placeholder="••••••"></div>' +
      (reg ? '<div class="field"><label for="au-pass2">Повторите пароль</label><input id="au-pass2" type="password" autocomplete="new-password" placeholder="••••••"></div>' : '') +
      '<div class="err" id="auth-err"></div>' +
      '<button class="btn gold" type="submit" style="width:100%">' + (reg ? 'Создать аккаунт' : 'Войти') + '</button>' +
      '</form>' +
      '<div class="auth-switch">' + (reg ? 'Уже есть аккаунт? <button data-action="auth-toggle">Войти</button>' : 'Впервые в Тейвате? <button data-action="auth-toggle">Создать аккаунт</button>') + '</div>' +
      '<div class="login-ver">Фан-проект v1.0 • демо-аккаунт: traveler / 1234</div>' +
      '</div></div>' + footerHTML();
  } else {
    if (S.ui.page === 'admin' && !isAdmin()) S.ui.page = 'wish';
    app.innerHTML = '<header id="hdr"></header><main id="page"></main>' + footerHTML();
    renderHeader();
    renderPage();
  }
  setHdrVar();
}

/* ---------------- Рендер: страницы ---------------- */
let IO = null;
function renderPage() {
  const page = $('#page'); if (!page) return;
  // не перерисовываем форму, если пользователь печатает
  const ae = document.activeElement;
  if (ae && page.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) && S.ui.page === 'admin') {
    refreshAdminList(); return;
  }
  const p = S.ui.page;
  if (p === 'wish') page.innerHTML = wishHTML();
  else if (p === 'gift') page.innerHTML = giftHTML();
  else if (p === 'profile') page.innerHTML = profileHTML();
  else if (p === 'admin' && isAdmin()) { page.innerHTML = adminHTML(); refreshAdminList(); }
  else page.innerHTML = wishHTML();
  if (IO) IO.disconnect();
  IO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); IO.unobserve(e.target); } }), { threshold: 0.12 });
  $$('.io-reveal').forEach(el => IO.observe(el));
}

/* ---- Молитвы ---- */
function fchip(it, big) {
  return '<div class="fchip' + (big ? ' f5' : '') + '" title="' + esc(it.name) + '">' +
    '<img src="' + it.image + '" alt="">' +
    '<div><div class="fchip-name">' + esc(it.name) + '</div>' +
    '<div class="fchip-stars">' + stars(it.rarity, big ? 11 : 9) + '</div>' +
    '<div class="fchip-meta">' + elIcon(it.element, 12) + esc((EL[it.element] || EL.none).n) + '</div></div></div>';
}
function wishHTML() {
  const u = me(), banners = activeBanners(), b = currentBanner();
  if (!b) {
    return '<div class="wish-wrap"><div class="wish-empty panel"><h2>Нет активных баннеров</h2><p style="color:var(--ink-dim)">Администратор отключил все баннеры. Загляните позже.</p>' +
      (isAdmin() ? '<button class="btn gold" data-action="nav" data-page="admin">Открыть админ-панель</button>' : '') + '</div></div>';
  }
  const tabs = banners.map(x =>
    '<button class="btab' + (x.id === b.id ? ' active' : '') + '" data-action="sel-banner" data-id="' + x.id + '">' +
    elIcon(x.type === 'weapon' ? 'electro' : x.type === 'standard' ? 'anemo' : 'pyro', 17) +
    '<span>' + esc(x.name) + '<span class="bt-type">' + BTYPE[x.type] + '</span></span></button>').join('');
  const expired = b.endsAt && b.endsAt < Date.now();
  const C = Gacha.cfg(b.type), p = u.pity[b.type];
  const left5 = C.hard - p.c5;
  const f5 = (b.featured5 || []).map(byId).filter(Boolean);
  const f4 = (b.featured4 || []).map(byId).filter(Boolean);
  let featRow;
  if (b.type === 'standard') {
    const pool = S.data.items.filter(i => i.std).slice(0, 5);
    featRow = '<div class="feat-label">Стандартный пул — персонажи и оружия</div><div class="feat-row">' + pool.map(i => fchip(i, i.rarity === 5)).join('') + '</div>';
  } else {
    featRow = '<div class="feat-label">Повышенный шанс выпадения</div><div class="feat-row">' +
      f5.map(i => fchip(i, true)).join('') + f4.map(i => fchip(i, false)).join('') + '</div>';
  }
  let badges = '';
  if (b.type === 'character') {
    badges = p.g5
      ? '<span class="badge gold">✦ Гарант: следующий 5★ — ивентовый</span>'
      : '<span class="badge">50/50 на ивентового 5★</span>';
    if (p.g4) badges += '<span class="badge violet">Следующий 4★ — rate-up</span>';
  } else if (b.type === 'weapon') {
    badges = '<span class="badge gold">75% на featured-оружие</span>' +
      '<span class="badge' + (p.points >= 2 ? ' gold' : '') + '">Очки судьбы: ' + p.points + '/2</span>';
    if (p.g4) badges += '<span class="badge violet">Следующий 4★ — rate-up</span>';
  } else {
    badges = '<span class="badge">Смешанный пул без rate-up</span>';
  }
  const total = u.currencies.fates + Math.floor(u.currencies.primogems / 160);
  const dis = FX.active || expired;
  let infoExtra = '';
  if (b.type === 'weapon') {
    const target = p.target ? byId(p.target) : null;
    infoExtra =
      '<div class="info-card panel io-reveal"><h3>✦ Божественное предначертание</h3>' +
      '<p>Выберите цель. За каждый нецелевой 5★ вы получаете +1 очко судьбы. При 2 очках следующий 5★ — гарантированно выбранный. Смена цели сбрасывает очки.</p>' +
      '<div class="path-cards">' + f5.map(w =>
        '<button class="path-card' + (p.target === w.id ? ' sel' : '') + '" data-action="path-select" data-id="' + w.id + '">' +
        '<img src="' + w.image + '" alt=""><span><span class="pc-name">' + esc(w.name) + '</span><br><span class="pc-st">' + (p.target === w.id ? '✓ Цель выбрана' : 'Выбрать целью') + '</span></span></button>').join('') + '</div>' +
      '<div class="info-stats"><span class="pips"><span class="pip' + (p.points >= 1 ? ' on' : '') + '"></span><span class="pip' + (p.points >= 2 ? ' on' : '') + '"></span></span>' +
      (p.points >= 2 && target ? '<span class="badge gold">Следующий 5★ — «' + esc(target.name) + '»!</span>' : '<span class="badge">Очки судьбы: ' + p.points + ' / 2</span>') +
      '</div></div>';
  }
  return '<div class="wish-wrap">' +
    '<div class="banner-tabs">' + tabs + '</div>' +
    '<section class="stage panel">' +
    '<div class="stage-art"><img src="' + b.image + '" alt="' + esc(b.name) + '"><div class="stage-scrim"></div>' +
    '<div class="stage-top"><div><div class="stage-type">' + BTYPE[b.type] + '</div><h2 class="stage-name">' + esc(b.name) + '</h2></div>' +
    '<span class="timer-chip">⏳ <span id="banner-timer">' + (expired ? 'Завершён' : fmtLeft(b.endsAt - Date.now())) + '</span></span></div>' +
    (expired ? '<div class="stage-exp">Молитвы завершены</div>' : '') +
    '</div>' +
    '<div class="stage-dash">' +
    '<div class="feat-group">' + featRow + '</div>' +
    '<div class="pull-group">' +
    '<div class="pity-line">До 5★ осталось: <b>' + left5 + '</b> <span style="font-size:12px;color:var(--pink-ink2)">(пити ' + p.c5 + '/' + C.hard + ')</span></div>' +
    '<div class="pity-badges">' + badges + '</div>' +
    '<div class="pull-btns">' +
    '<button class="btn ghost" data-action="history-open">История</button>' +
    '<button class="btn pull" data-action="pull" data-n="1"' + (dis ? ' disabled' : '') + '>Молитва ×1 <span class="cost">' + ICO.fate + '1</span></button>' +
    '<button class="btn gold pull" data-action="pull" data-n="10"' + (dis ? ' disabled' : '') + '>Молитва ×10 <span class="cost">' + ICO.fate + '10</span></button>' +
    '</div>' +
    '<div class="fund-hint">Доступно молитв: ' + fmt(total) + ' • Недостаточно встреч? <button data-action="donate">Пополнить →</button></div>' +
    '</div></div></section>' +
    '<section class="banner-info">' +
    '<div class="info-card panel io-reveal"><h3>' + elIcon(b.type === 'weapon' ? 'electro' : b.type === 'standard' ? 'anemo' : 'pyro', 18) + ' Сведения о молитве</h3>' +
    '<p>' + (b.type === 'character'
      ? 'Базовый шанс 5★ — 0,6%, жёсткий гарант на 90-й молитве, софт-пити с 74-й (+6 п.п. за крутку). Первый 5★ — 50/50 на ивентового; при проигрыше следующий гарантированно ивентовый. 4★ — 5,1%, не реже раза в 10 круток, 50% на rate-up из трёх featured.'
      : b.type === 'weapon'
        ? 'Базовый шанс 5★ — 0,7%, гарант на 80-й молитве, софт-пити с 63-й. 75% шанс featured-оружия. «Божественное предначертание» гарантирует выбранную цель при 2 очках судьбы.'
        : 'Стандартная молитва: 5★ — 0,6%, гарант 90, софт-пити с 74-й. Смесь стандартных персонажей и оружия. Пити общее для всех стандартных баннеров.') + '</p>' +
    '<div class="info-stats"><span class="badge info">Пити хранится по типу баннера</span><span class="badge">5★ сбрасывает счётчик 4★</span>' +
    '<button class="btn ghost sm" data-action="rates-open">Шансы и правила</button></div></div>' +
    (infoExtra || '<div class="info-card panel io-reveal"><h3>✦ Совет путешественнику</h3><p>Копите 10 встреч для молитвы ×10 — так быстрее строится пити. Кристаллы истока обмениваются на примогемы 1:1, а примогемы — на встречи по 160. Ежедневный подарок приносит额外的 встречи!</p><div class="info-stats"><button class="btn ghost sm" data-action="nav" data-page="gift">К ежедневному подарку</button><button class="btn ghost sm" data-action="donate">Обмен валют</button></div></div>') +
    '</section></div>';
}

/* ---- Подарок ---- */
function giftHTML() {
  const u = me(), today = dateKey(new Date());
  const claimed = u.gift.last === today;
  const cont = u.gift.last === yesterdayKey();
  const nextStreak = claimed ? u.gift.streak : (cont ? u.gift.streak + 1 : 1);
  const dayIdx = ((Math.max(1, nextStreak) - 1) % 7);
  const cards = GIFT_REWARDS.map((rw, i) => {
    let cls = '', st = '';
    if (i < dayIdx || (claimed && i === dayIdx)) { cls = 'done'; st = '✓ Получено'; }
    else if (i === dayIdx && !claimed) { cls = 'today'; st = 'Сегодня'; }
    else { cls = 'locked'; st = '🔒 День ' + (i + 1); }
    return '<div class="gcard parch ' + cls + (i === 6 ? ' big' : '') + '" data-day="' + i + '">' +
      '<div class="gday">День ' + (i + 1) + '</div>' +
      '<div class="gicon">' + (rw.t === 'primo' ? ICO.primo.replace(/17/g, '44') : ICO.fate.replace(/17/g, '44')) + '</div>' +
      '<div class="gamount">' + fmt(rw.n) + '</div>' +
      '<div style="font-size:11px;color:var(--pink-ink2)">' + (rw.t === 'primo' ? 'примогемов' : 'встреч') + '</div>' +
      '<div class="gstate">' + st + '</div></div>';
  }).join('');
  return '<div class="gift-wrap">' +
    '<div class="gift-head parch"><i class="orn o-tl"></i><i class="orn o-tr"></i><i class="orn o-bl"></i><i class="orn o-br"></i>' +
    '<div><h2>Ежедневный подарок</h2><div class="gh-sub">Заходите каждый день — серия усиливает награды. Пропуск дня сбрасывает серию. Обновление в 00:00 по вашему времени.</div></div>' +
    '<span class="streak-chip">🔥 Серия входов: ' + u.gift.streak + ' дн.</span></div>' +
    '<div class="gift-grid">' + cards + '</div>' +
    '<div class="gift-claim-row panel">' +
    '<button class="btn gold pull" data-action="gift-claim"' + (claimed ? ' disabled' : '') + '>' + (claimed ? 'Уже получено сегодня' : 'Забрать подарок дня ' + (dayIdx + 1)) + '</button>' +
    '<span class="gift-timer">До обновления: <b id="gift-timer">' + fmtLeft(msToMidnight()) + '</b></span></div>' +
    '<div class="gift-note">Неделя ' + (Math.floor((Math.max(1, nextStreak) - 1) / 7) + 1) + ' пути • Награда дня ' + (dayIdx + 1) + ': ' + fmt(GIFT_REWARDS[dayIdx].n) + (GIFT_REWARDS[dayIdx].t === 'primo' ? ' примогемов' : ' судьбоносных встреч') + '</div>' +
    '</div>';
}

/* ---- Профиль ---- */
function donutSVG(st) {
  const total = st.total || 0, C = 2 * Math.PI * 54;
  const segs = [[st.r5, '#F0C24A'], [st.r4, '#B07CE8'], [st.r3, '#59A9E8']];
  let off = 0, circles = '';
  if (!total) circles = '<circle cx="85" cy="85" r="54" fill="none" stroke="rgba(124,132,168,.3)" stroke-width="16"/>';
  else for (const [n, col] of segs) {
    if (!n) continue;
    const len = n / total * C;
    circles += '<circle cx="85" cy="85" r="54" fill="none" stroke="' + col + '" stroke-width="16" stroke-dasharray="' + len.toFixed(1) + ' ' + (C - len).toFixed(1) + '" stroke-dashoffset="' + (-off).toFixed(1) + '" style="transition:stroke-dashoffset .8s ease"/>';
    off += len;
  }
  return '<div class="donut-wrap"><svg width="170" height="170" viewBox="0 0 170 170">' + circles + '</svg><div class="donut-c"><b>' + fmt(total) + '</b><span>молитв</span></div></div>';
}
function histRows(list) {
  return list.map(p =>
    '<div class="hrow r' + p.rarity + '">' +
    '<span class="h-date">' + fmtDate(p.ts) + '</span>' +
    '<span class="h-item r' + p.rarity + 't">' + stars(p.rarity, 10) + ' ' + esc(p.itemName) + (p.isNew ? ' <span class="badge gold" style="font-size:9px;padding:1px 7px">NEW</span>' : '') + '</span>' +
    '<span class="h-banner">' + esc(p.bannerName) + '</span>' +
    '<span class="h-pity">' + (p.rarity === 5 ? 'пити ' + p.pity : '—') + '</span></div>').join('');
}
function profileHTML() {
  const u = me(), st = u.stats;
  const pulls = myPulls();
  const filtered = S.ui.profRar === 'all' ? pulls : pulls.filter(p => p.rarity === +S.ui.profRar);
  const shown = filtered.slice(0, S.ui.profLimit);
  const luck = st.total >= 10 ? Math.round(st.r5 / st.total / 0.016 * 100) + '%' : '—';
  const avgP = st.r5 ? (st.pitySum / st.r5).toFixed(1) : '—';
  const pct = n => st.total ? (n / st.total * 100).toFixed(1) + '%' : '0%';
  const inv = Object.entries(u.inventory).map(([id, n]) => ({ it: byId(id), n })).filter(x => x.n > 0);
  const invF = inv.filter(x => x.it && (S.ui.invKind === 'all' || x.it.kind === S.ui.invKind) && (S.ui.invRar === 'all' || x.it.rarity === +S.ui.invRar))
    .sort((a, b) => b.it.rarity - a.it.rarity || b.n - a.n);
  const txns = S.data.transactions.filter(t => t.uid === u.id).sort((a, b) => b.ts - a.ts);
  const pc = u.pity.character, pw = u.pity.weapon, ps = u.pity.standard;
  return '<div class="prof-wrap">' +
    '<div class="prof-head parch io-reveal"><i class="orn o-tl"></i><i class="orn o-tr"></i><i class="orn o-bl"></i><i class="orn o-br"></i>' +
    '<div class="avatar-box"><img class="avatar-img" src="' + u.avatar + '" alt="Аватар">' +
    '<button class="avatar-btn" data-action="avatar-pick" title="Сменить аватар (файл с устройства)">✎</button>' +
    '<input type="file" id="avatar-file" accept="image/*" data-change="avatar-file" hidden></div>' +
    '<div class="prof-id"><h2>' + esc(u.login) + (u.role === 'admin' ? ' <span class="badge gold">Администратор</span>' : ' <span class="badge">Путешественник</span>') + '</h2>' +
    '<div class="pi-meta">Дата регистрации: ' + fmtDay(u.createdAt) + '<br>Всего молитв: ' + fmt(st.total) + ' • Предметов в инвентаре: ' + fmt(inv.reduce((s, x) => s + x.n, 0)) + '</div></div>' +
    '<div class="spent-block"><div class="sb-l">Потрачено на донат</div><div class="sb-v">' + fmt(u.spent) + ' ₽</div></div></div>' +
    '<div class="stat-grid io-reveal">' +
    scard(fmt(st.total), 'Всего молитв', '') +
    scard(fmt(st.r5), '5★ получено', pct(st.r5), 'r5') +
    scard(fmt(st.r4), '4★ получено', pct(st.r4), 'r4') +
    scard(fmt(st.r3), '3★ получено', pct(st.r3), 'r3') +
    scard(avgP, 'Средний пити 5★', 'молитв до золота') +
    scard(luck, 'Удача', '100% = средний шанс', st.total >= 10 && st.r5 / st.total > 0.016 ? 'r5' : '') +
    '</div>' +
    '<div class="chart-panel panel io-reveal"><div><h3>Распределение редкостей</h3>' + donutSVG(st) + '</div>' +
    '<div class="legend">' +
    lrow('#F0C24A', '5★ легендарные', st.r5, pct(st.r5)) +
    lrow('#B07CE8', '4★ эпические', st.r4, pct(st.r4)) +
    lrow('#59A9E8', '3★ редкие', st.r3, pct(st.r3)) +
    '</div>' +
    '<div class="guar-grid">' +
    '<div class="guar-card"><div class="gc-t">Ивент персонажа</div><div class="gc-r">Пити ' + pc.c5 + '/90 • ' + (pc.g5 ? '<span class="badge gold">гарант ивента</span>' : '<span class="badge">50/50</span>') + (pc.g4 ? '<span class="badge violet">4★ rate-up</span>' : '') + '</div></div>' +
    '<div class="guar-card"><div class="gc-t">Оружейный</div><div class="gc-r">Пити ' + pw.c5 + '/80 • <span class="badge' + (pw.points >= 2 ? ' gold' : '') + '">очки ' + pw.points + '/2</span>' + (pw.target && byId(pw.target) ? '<span class="badge">цель: ' + esc(byId(pw.target).name) + '</span>' : '') + '</div></div>' +
    '<div class="guar-card"><div class="gc-t">Стандартный</div><div class="gc-r">Пити ' + ps.c5 + '/90 • 4★ через ' + (10 - ps.c4) + '</div></div>' +
    '</div></div>' +
    '<div class="inv-panel panel io-reveal"><h3>Инвентарь предметов</h3>' +
    '<div class="inv-tools">' +
    ['all', 'character', 'weapon'].map(k => '<button class="chip-btn' + (S.ui.invKind === k ? ' active' : '') + '" data-action="inv-kind" data-k="' + k + '">' + (k === 'all' ? 'Все' : k === 'weapon' ? 'Оружие' : 'Персонажи') + '</button>').join('') +
    '<span style="width:8px"></span>' +
    ['all', '5', '4', '3'].map(r => '<button class="chip-btn' + (S.ui.invRar === r ? ' active' : '') + '" data-action="inv-rar" data-r="' + r + '">' + (r === 'all' ? 'Любая ★' : r + '★') + '</button>').join('') +
    '</div>' +
    '<div class="inv-grid" id="inv-grid">' + (invF.length ? invF.map(x =>
      '<div class="icard r' + x.it.rarity + '"><span class="icount">×' + fmt(x.n) + '</span><span class="iel">' + elIcon(x.it.element, 13) + '</span>' +
      '<img src="' + x.it.image + '" alt=""><div class="istar">' + stars(x.it.rarity, 9) + '</div><div class="iname">' + esc(x.it.name) + '</div></div>').join('')
      : '<div class="empty-note" style="grid-column:1/-1">Пока пусто по этим фильтрам.<button class="btn gold sm" data-action="nav" data-page="wish">Сделать молитву</button></div>') + '</div></div>' +
    '<div class="hist-panel panel io-reveal"><h3>История круток</h3>' +
    '<div class="inv-tools">' + ['all', '5', '4', '3'].map(r => '<button class="chip-btn' + (S.ui.profRar === r ? ' active' : '') + '" data-action="prof-rar" data-r="' + r + '">' + (r === 'all' ? 'Все' : r + '★') + '</button>').join('') + '</div>' +
    '<div id="prof-hist">' + (shown.length ? histRows(shown) : '<div class="empty-note">История пуста — сделайте первую молитву!</div>') +
    (filtered.length > S.ui.profLimit ? '<div class="more-row"><button class="btn ghost sm" data-action="prof-more">Показать ещё (' + (filtered.length - S.ui.profLimit) + ')</button></div>' : '') + '</div></div>' +
    '<div class="purch-panel panel io-reveal"><h3>История покупок</h3>' +
    (txns.length ? '<div class="purch-list">' + txns.map(t =>
      '<div class="prow">' + ICO.crystal + '<span>+' + fmt(t.crystals) + ' кристаллов' + (t.first ? ' <span class="badge gold">×2 бонус</span>' : '') + '<span class="sub" style="display:block;font-size:11px;color:var(--ink-mute)">' + fmtDate(t.ts) + '</span></span><span class="pp">' + fmt(t.price) + ' ₽</span></div>').join('') + '</div>'
      : '<div class="empty-note">Покупок ещё не было. Донат в этом симуляторе бесплатный и мгновенный 😉<button class="btn gold sm" data-action="donate">Открыть пополнение</button></div>') +
    '</div></div>';
}
function scard(v, l, sub, cls) {
  return '<div class="scard panel"><div class="sval ' + (cls || '') + '">' + v + '</div><div class="slabel">' + l + '</div>' + (sub ? '<div class="ssub">' + sub + '</div>' : '') + '</div>';
}
function lrow(col, label, n, pct) {
  return '<div class="lrow"><span class="ldot" style="background:' + col + '"></span>' + label + ' — <b>' + fmt(n) + '</b><span class="lpct">' + pct + '</span></div>';
}

/* ---- Админ ---- */
function adminHTML() {
  const t = S.ui.adminTab;
  let body = '';
  if (t === 'users') {
    body = '<div class="toolbar">' +
      '<input class="search-inp" placeholder="Поиск по логину…" value="' + esc(S.ui.userQ) + '" data-input="user-q">' +
      '<select class="sel" data-change="user-sort">' +
      [['date', 'Сначала новые'], ['spent', 'По тратам ↓'], ['pulls', 'По круткам ↓'], ['login', 'По логину А-Я']].map(o => '<option value="' + o[0] + '"' + (S.ui.userSort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') +
      '</select>' +
      '<button class="btn ghost" data-action="txn-open">Журнал транзакций</button></div>' +
      '<div id="admin-list"></div>';
  } else if (t === 'banners') {
    body = '<div class="toolbar"><button class="btn gold" data-action="bn-new">+ Новый баннер</button>' +
      '<span class="hint" style="color:var(--ink-mute);font-size:12.5px">Новый баннер мгновенно появляется во вкладках у всех игроков</span></div>' +
      '<div id="admin-list" class="bn-list"></div>';
  } else {
    body = '<div class="toolbar"><button class="btn gold" data-action="item-new">+ Новый предмет</button>' +
      '<select class="sel" data-change="item-filter">' +
      [['all', 'Все редкости'], ['5', '5★'], ['4', '4★'], ['3', '3★']].map(o => '<option value="' + o[0] + '"' + (S.ui.itemFilter === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></div>' +
      '<div id="admin-list" class="items-grid"></div>';
  }
  return '<div class="admin-wrap">' +
    '<div class="admin-head parch"><i class="orn o-tl"></i><i class="orn o-tr"></i><i class="orn o-bl"></i><i class="orn o-br"></i>' +
    '<div><h2>Админ-панель</h2><div style="font-size:12.5px;color:var(--pink-ink2)">Данные ' + (S.mode === 'cloud' ? 'из облака — видны пользователи со всех устройств' : 'локальные (подключите firebaseConfig для облака)') + '</div></div>' +
    '<div class="admin-tabs">' +
    [['users', 'Пользователи'], ['banners', 'Баннеры'], ['items', 'Предметы']].map(o =>
      '<button class="atab' + (t === o[0] ? ' active' : '') + '" data-action="admin-tab" data-tab="' + o[0] + '">' + o[1] + '</button>').join('') +
    '</div></div>' + body + '</div>';
}
function refreshAdminList() {
  const box = $('#admin-list'); if (!box) return;
  const t = S.ui.adminTab;
  if (t === 'users') {
    let us = S.data.users.map(normUser);
    const q = S.ui.userQ.trim().toLowerCase();
    if (q) us = us.filter(u => u.login.toLowerCase().includes(q));
    const sort = S.ui.userSort;
    us.sort((a, b) => sort === 'spent' ? b.spent - a.spent : sort === 'pulls' ? b.stats.total - a.stats.total : sort === 'login' ? a.login.localeCompare(b.login, 'ru') : b.createdAt - a.createdAt);
    box.innerHTML = '<div class="tbl">' +
      '<div class="tr head" style="grid-template-columns:1.2fr 1fr 1.1fr .8fr .7fr auto"><span>Логин</span><span>Пароль</span><span>Регистрация</span><span>Потрачено</span><span>Крутки</span><span></span></div>' +
      (us.length ? us.map(u =>
        '<div class="tr" style="grid-template-columns:1.2fr 1fr 1.1fr .8fr .7fr auto">' +
        '<span class="td" data-l="Логин"><b>' + esc(u.login) + '</b>' + (u.role === 'admin' ? ' <span class="badge gold" style="font-size:9px">ADMIN</span>' : '') + '</span>' +
        '<span class="td" data-l="Пароль" style="font-family:monospace">' + esc(u.password) + '</span>' +
        '<span class="td" data-l="Регистрация">' + fmtDate(u.createdAt) + '</span>' +
        '<span class="td" data-l="Потрачено" style="color:var(--r5);font-weight:700">' + fmt(u.spent) + ' ₽</span>' +
        '<span class="td" data-l="Крутки">' + fmt(u.stats.total) + '</span>' +
        '<span class="td" data-l=""><button class="btn ghost sm" data-action="user-open" data-id="' + u.id + '">Открыть</button></span></div>').join('')
        : '<div class="empty-note">Никого не найдено</div>') + '</div>';
  } else if (t === 'banners') {
    const bs = S.data.banners.slice().sort((a, b) => (a.order || 0) - (b.order || 0));
    box.innerHTML = bs.length ? bs.map(b =>
      '<div class="bncard panel"><img class="bnthumb" src="' + b.image + '" alt="">' +
      '<div class="bnmeta"><div class="bnname">' + esc(b.name) + '</div>' +
      '<div class="bnsub">' + BTYPE[b.type] + ' • до ' + fmtDate(b.endsAt) + (b.endsAt < Date.now() ? ' <span class="badge warn">истёк</span>' : '') + '<br>' +
      '5★: ' + ((b.featured5 || []).map(id => byId(id) ? esc(byId(id).name) : '—').join(', ') || 'пул стандартный') +
      (b.featured4 && b.featured4.length ? ' • 4★ rate-up: ' + b.featured4.map(id => byId(id) ? esc(byId(id).name) : '—').join(', ') : '') + '</div></div>' +
      '<div class="bnacts"><label class="switch"><input type="checkbox" data-change="bn-active" data-id="' + b.id + '"' + (b.active !== false ? ' checked' : '') + '><span class="sw"></span>' + (b.active !== false ? 'Включён' : 'Выключен') + '</label>' +
      '<button class="btn ghost sm" data-action="bn-edit" data-id="' + b.id + '">Изменить</button>' +
      '<button class="btn danger sm" data-action="bn-del" data-id="' + b.id + '">Удалить</button></div></div>').join('')
      : '<div class="empty-note">Баннеров нет — создайте первый</div>';
  } else {
    let its = S.data.items.slice().sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name, 'ru'));
    if (S.ui.itemFilter !== 'all') its = its.filter(i => i.rarity === +S.ui.itemFilter);
    box.innerHTML = its.length ? its.map(i =>
      '<div class="itcard panel"><img src="' + i.image + '" alt="">' +
      '<div class="itname">' + esc(i.name) + '</div>' +
      '<div>' + stars(i.rarity, 11) + '</div>' +
      '<div class="itsub">' + elIcon(i.element, 13) + kindName(i.kind) + (i.weaponType ? ' • ' + WT[i.weaponType] : '') + (i.std ? ' • <span class="badge ok" style="font-size:9px;padding:1px 7px">станд. пул</span>' : '') + '</div>' +
      '<div class="itacts"><button class="btn ghost sm" data-action="item-edit" data-id="' + i.id + '">Изменить</button>' +
      '<button class="btn danger sm" data-action="item-del" data-id="' + i.id + '">✕</button></div></div>').join('')
      : '<div class="empty-note" style="grid-column:1/-1">Предметов нет</div>';
  }
}

/* ---------------- Модалки ---------------- */
function openDonate() {
  const u = me(); if (!u) return;
  S.ui.ex.c2p = clamp(S.ui.ex.c2p || Math.min(100, u.currencies.crystals), 0, u.currencies.crystals);
  S.ui.ex.p2f = clamp(S.ui.ex.p2f || 1, 0, Math.floor(u.currencies.primogems / 160));
  Modal.open(donateHTML(), true);
}
function donateHTML() {
  const u = me(), tab = S.ui.donTab;
  let body;
  if (tab === 'packs') {
    body = '<div class="packs-grid">' + PACKS.map(p => {
      const used = !!u.firstPurchases[p.id];
      return '<button class="pack' + (used ? ' used' : '') + '" data-action="buy-pack" data-id="' + p.id + '">' +
        '<span class="pack-badge">' + (used ? 'Бонус ×2 использован' : '×2 бонус при первой покупке') + '</span>' +
        '<span class="pack-amount">' + ICO.crystal.replace(/17/g, '26') + fmt(p.base) + '</span>' +
        (p.bonus ? '<span class="pack-bonus">+' + fmt(p.bonus) + ' бонусом</span>' : '<span class="pack-bonus" style="opacity:.55">без бонуса</span>') +
        '<span style="font-size:11px;color:var(--pink-ink2)">' + (used ? 'итого ' + fmt(p.base + p.bonus) : 'первая: ' + fmt(p.base * 2 + p.bonus)) + '</span>' +
        '<span class="pack-price">' + fmt(p.price) + ' ₽</span></button>';
    }).join('') + '</div>' +
    '<div class="don-note">Это фан-симулятор: реальной оплаты нет. Клик по паку мгновенно начисляет кристаллы и записывает «покупку» в журнал (виден администратору).</div>';
  } else {
    const e = S.ui.ex;
    body = '<div class="ex-grid">' +
      '<div class="ex-card"><div class="ex-t">' + ICO.crystal + ' Кристаллы истока → ' + ICO.primo + ' Примогемы <span class="badge gold">1 : 1</span></div>' +
      '<div class="ex-av">Доступно кристаллов: ' + fmt(u.currencies.crystals) + '</div>' +
      '<div class="stepper"><button class="step-btn" data-action="ex-step" data-ex="c2p" data-d="-1">−</button>' +
      '<input class="inp ex-inp" type="number" min="0" max="' + u.currencies.crystals + '" value="' + e.c2p + '" data-input="ex-c2p">' +
      '<button class="step-btn" data-action="ex-step" data-ex="c2p" data-d="1">+</button>' +
      '<button class="btn ghost sm" data-action="ex-step" data-ex="c2p" data-d="max">Макс</button>' +
      '<button class="btn gold" data-action="ex-do" data-ex="c2p">Обменять</button></div>' +
      '<div class="ex-sum" id="c2p-sum">Вы получите: <b>' + fmt(e.c2p) + '</b> примогемов</div></div>' +
      '<div class="ex-card"><div class="ex-t">' + ICO.primo + ' Примогемы → ' + ICO.fate + ' Судьбоносные встречи <span class="badge gold">160 : 1</span></div>' +
      '<div class="ex-av">Доступно примогемов: ' + fmt(u.currencies.primogems) + ' (хватит на ' + fmt(Math.floor(u.currencies.primogems / 160)) + ' встреч)</div>' +
      '<div class="stepper"><button class="step-btn" data-action="ex-step" data-ex="p2f" data-d="-1">−</button>' +
      '<input class="inp ex-inp" type="number" min="0" max="' + Math.floor(u.currencies.primogems / 160) + '" value="' + e.p2f + '" data-input="ex-p2f">' +
      '<button class="step-btn" data-action="ex-step" data-ex="p2f" data-d="1">+</button>' +
      '<button class="btn ghost sm" data-action="ex-step" data-ex="p2f" data-d="max">Макс</button>' +
      '<button class="btn gold" data-action="ex-do" data-ex="p2f">Обменять</button></div>' +
      '<div class="ex-sum" id="p2f-sum">Стоимость: <b>' + fmt(e.p2f * 160) + '</b> примогемов → ' + fmt(e.p2f) + ' встреч</div></div>' +
      '</div>';
  }
  return '<div class="modal-head"><div class="modal-title">Пополнение кристаллов</div><button class="modal-x" data-action="modal-close">✕</button></div>' +
    '<div class="modal-body"><div class="don-tabs">' +
    '<button class="dtab' + (tab === 'packs' ? ' active' : '') + '" data-action="don-tab" data-tab="packs">Паки кристаллов</button>' +
    '<button class="dtab' + (tab === 'exchange' ? ' active' : '') + '" data-action="don-tab" data-tab="exchange">Обмен валют</button>' +
    '</div>' + body + '</div>';
}
function openHistory() {
  const b = currentBanner();
  S.ui.histType = b ? b.type : 'character';
  S.ui.histLimit = 20;
  Modal.open(historyHTML(), true);
}
function historyHTML() {
  const all = myPulls().filter(p => p.btype === S.ui.histType);
  const shown = all.slice(0, S.ui.histLimit);
  return '<div class="modal-head"><div class="modal-title">История молитв</div><button class="modal-x" data-action="modal-close">✕</button></div>' +
    '<div class="modal-body"><div class="hist-tabs">' +
    [['character', 'Ивент персонажа'], ['weapon', 'Оружейный'], ['standard', 'Стандартный']].map(o =>
      '<button class="dtab' + (S.ui.histType === o[0] ? ' active' : '') + '" style="flex:none;padding:0 18px" data-action="hist-tab" data-tab="' + o[0] + '">' + o[1] + '</button>').join('') + '</div>' +
    (shown.length ? histRows(shown) : '<div class="empty-note" style="color:var(--pink-ink2)">По этому типу баннера молитв ещё не было</div>') +
    (all.length > S.ui.histLimit ? '<div class="more-row"><button class="btn ghost sm" data-action="hist-more">Показать ещё (' + (all.length - S.ui.histLimit) + ')</button></div>' : '') +
    '<div class="hint" style="margin-top:10px">Всего записей: ' + all.length + ' • пити переносится между баннерами одного типа</div></div>';
}
function ratesHTML() {
  const b = currentBanner(), t = b ? b.type : 'character';
  const rows = t === 'weapon'
    ? [['5★ оружие', '0,7% (с софт-пити ~1,85%)'], ['Гарант 5★', '80 молитв, софт-пити с 63-й (+7 п.п.)'], ['Featured 5★', '75%; предначертание: 2 очка → гарант цели'], ['4★', '5,1%, гарант каждые 10, 75% rate-up'], ['3★', '94,3%, пул оружия']]
    : t === 'standard'
      ? [['5★', '0,6%, гарант 90, софт-пити с 74-й (+6 п.п.)'], ['Пул 5★', 'стандартные персонажи + оружия'], ['4★', '5,1%, гарант каждые 10'], ['3★', '94,3%, пул оружия']]
      : [['5★ персонаж', '0,6% (с софт-пити ~1,6%)'], ['Гарант 5★', '90 молитв, софт-пити с 74-й (+6 п.п.)'], ['50/50', 'первый 5★ — 50% ивентовый; проигрыш → следующий гарант'], ['4★', '5,1%, гарант каждые 10, 50% rate-up из трёх'], ['3★', '94,3%, пул оружия']];
  return '<div class="modal-head"><div class="modal-title">Шансы и правила — ' + BTYPE[t] + '</div><button class="modal-x" data-action="modal-close">✕</button></div>' +
    '<div class="modal-body"><div class="rates-tbl">' + rows.map(r => '<div class="rr"><b>' + r[0] + '</b><span style="text-align:right">' + r[1] + '</span></div>').join('') + '</div>' +
    '<p class="hint">5★ сбрасывает счётчик гаранта 4★. Пити и гаранты хранятся отдельно по каждому типу баннера и переносятся между баннерами одного типа. Вся история записывается в базу.</p></div>';
}
function openUserDetail(id) {
  S.ui.udUid = id; S.ui.udTab = 'inv'; S.ui.udLimit = 20;
  Modal.open(userDetailHTML(), true);
}
function userDetailHTML() {
  const u = normUser(S.data.users.find(x => x.id === S.ui.udUid));
  if (!u) return '<div class="modal-head"><div class="modal-title">Пользователь</div><button class="modal-x" data-action="modal-close">✕</button></div><div class="modal-body">Пользователь не найден</div>';
  const t = S.ui.udTab;
  let body = '';
  if (t === 'inv') {
    const inv = Object.entries(u.inventory).map(([id, n]) => ({ it: byId(id), n })).filter(x => x.n > 0).sort((a, b) => (b.it ? b.it.rarity : 0) - (a.it ? a.it.rarity : 0));
    body = inv.length ? '<div class="inv-grid">' + inv.map(x => x.it
      ? '<div class="icard r' + x.it.rarity + '"><span class="icount">×' + fmt(x.n) + '</span><img src="' + x.it.image + '" alt=""><div class="istar">' + stars(x.it.rarity, 9) + '</div><div class="iname">' + esc(x.it.name) + '</div></div>'
      : '<div class="icard r3"><span class="icount">×' + fmt(x.n) + '</span><div class="empty-note" style="padding:30px 8px">(удалён)</div></div>').join('') + '</div>'
      : '<div class="empty-note" style="color:var(--pink-ink2)">Инвентарь пуст</div>';
  } else if (t === 'pulls') {
    const ps = S.data.pulls.filter(p => p.uid === u.id).sort((a, b) => b.ts - a.ts);
    body = (ps.length ? histRows(ps.slice(0, S.ui.udLimit)) : '<div class="empty-note" style="color:var(--pink-ink2)">Круток нет</div>') +
      (ps.length > S.ui.udLimit ? '<div class="more-row"><button class="btn ghost sm" data-action="ud-more">Показать ещё</button></div>' : '');
  } else {
    const ts = S.data.transactions.filter(x => x.uid === u.id).sort((a, b) => b.ts - a.ts);
    body = ts.length ? ts.map(x => '<div class="rr" style="display:flex;justify-content:space-between;gap:10px;padding:9px 13px;border-radius:10px;background:rgba(59,50,34,.06);font-size:13.5px;margin-bottom:5px"><span>+' + fmt(x.crystals) + ' крист.' + (x.first ? ' <span class="badge gold">×2</span>' : '') + '<span style="display:block;font-size:11px;color:var(--pink-ink2)">' + fmtDate(x.ts) + '</span></span><b>' + fmt(x.price) + ' ₽</b></div>').join('')
      : '<div class="empty-note" style="color:var(--pink-ink2)">Покупок нет</div>';
  }
  return '<div class="modal-head"><div class="modal-title">Пользователь: ' + esc(u.login) + '</div><button class="modal-x" data-action="modal-close">✕</button></div>' +
    '<div class="modal-body"><div class="ud-head"><img src="' + u.avatar + '" alt="">' +
    '<div><b>' + esc(u.login) + '</b> / пароль: <code>' + esc(u.password) + '</code><div style="font-size:12px;color:var(--pink-ink2)">Регистрация: ' + fmtDay(u.createdAt) + ' • Круток: ' + fmt(u.stats.total) + ' • 5★: ' + u.stats.r5 + '</div></div>' +
    '<div class="txn-total" style="margin:0 0 0 auto;padding:9px 18px">Потрачено: ' + fmt(u.spent) + ' ₽</div></div>' +
    '<div class="ud-tabs">' + [['inv', 'Инвентарь'], ['pulls', 'История круток'], ['buys', 'Покупки']].map(o =>
      '<button class="dtab' + (t === o[0] ? ' active' : '') + '" style="flex:none;padding:0 18px" data-action="ud-tab" data-tab="' + o[0] + '">' + o[1] + '</button>').join('') + '</div>' + body + '</div>';
}
function txnHTML() {
  const ts = S.data.transactions.slice().sort((a, b) => b.ts - a.ts);
  const total = ts.reduce((s, t) => s + t.price, 0);
  return '<div class="modal-head"><div class="modal-title">Журнал транзакций</div><button class="modal-x" data-action="modal-close">✕</button></div>' +
    '<div class="modal-body"><div class="txn-total">Всего «выручка» симулятора: ' + fmt(total) + ' ₽ • покупок: ' + ts.length + '</div>' +
    (ts.length ? ts.map(t => '<div class="rr" style="display:flex;justify-content:space-between;gap:10px;padding:9px 13px;border-radius:10px;background:rgba(59,50,34,.06);font-size:13.5px;margin-bottom:5px;flex-wrap:wrap"><span><b>' + esc(t.login || t.uid) + '</b> • +' + fmt(t.crystals) + ' крист.' + (t.first ? ' <span class="badge gold">×2 первая</span>' : '') + '<span style="display:block;font-size:11px;color:var(--pink-ink2)">' + fmtDate(t.ts) + '</span></span><b>' + fmt(t.price) + ' ₽</b></div>').join('')
      : '<div class="empty-note" style="color:var(--pink-ink2)">Транзакций пока нет</div>') + '</div>';
}

/* ---- Редакторы баннера / предмета ---- */
function defFeatured(type) {
  const its = S.data.items;
  if (type === 'character') {
    const f5 = its.find(i => i.rarity === 5 && i.kind === 'character');
    const f4 = its.filter(i => i.rarity === 4).sort((a, b) => (b.kind === 'character') - (a.kind === 'character')).slice(0, 3);
    return { featured5: f5 ? [f5.id] : [], featured4: f4.map(i => i.id) };
  }
  if (type === 'weapon') {
    const f5 = its.filter(i => i.rarity === 5 && i.kind === 'weapon').slice(0, 2);
    const f4 = its.filter(i => i.rarity === 4).sort((a, b) => (b.kind === 'weapon') - (a.kind === 'weapon')).slice(0, 3);
    return { featured5: f5.map(i => i.id), featured4: f4.map(i => i.id) };
  }
  return { featured5: [], featured4: [] };
}
function openEditor(kind, id) {
  let o;
  if (kind === 'banner') {
    const ex = id ? S.data.banners.find(b => b.id === id) : null;
    o = ex ? jclone(ex) : Object.assign({
      id: 'bn' + uid(), name: 'Новый баннер', type: 'character',
      image: ART.banner('character', 'Новый баннер'), endsAt: Date.now() + 20 * 86400000,
      active: true, order: Math.max(0, ...S.data.banners.map(b => b.order || 0)) + 1
    }, defFeatured('character'));
    S.ui.edit = { kind, o, customImg: !!ex, isNew: !ex };
  } else {
    const ex = id ? byId(id) : null;
    o = ex ? jclone(ex) : { id: 'it' + uid(), name: 'Новый предмет', rarity: 4, kind: 'character', element: 'pyro', weaponType: 'sword', std: true };
    if (!ex) o.image = ART.item(o);
    S.ui.edit = { kind, o, customImg: !!ex, isNew: !ex };
  }
  Modal.open(editorHTML(), true);
}
function opts(list, sel) {
  return list.map(i => '<option value="' + i.id + '"' + (i.id === sel ? ' selected' : '') + '>' + esc(i.name) + ' (' + i.rarity + '★ ' + kindName(i.kind).toLowerCase() + ')</option>').join('');
}
/* ================= РЕДАКТОРЫ / ОБРАБОТЧИКИ / ЗАПУСК ================= */
function editorHTML() {
  const E = S.ui.edit; if (!E) return '';
  const o = E.o;
  const head = '<div class="modal-head"><div class="modal-title">' +
    (E.kind === 'banner' ? (E.isNew ? 'Новый баннер' : 'Баннер: ' + esc(o.name)) : (E.isNew ? 'Новый предмет' : 'Предмет: ' + esc(o.name))) +
    '</div><button class="modal-x" data-action="modal-close">✕</button></div>';
  let body = '';
  if (E.kind === 'banner') {
    const r5c = S.data.items.filter(i => i.rarity === 5 && i.kind === 'character');
    const r5w = S.data.items.filter(i => i.rarity === 5 && i.kind === 'weapon');
    const r4 = S.data.items.filter(i => i.rarity === 4);
    let feat = '';
    if (o.type === 'character') {
      feat = '<div class="field" style="margin-top:12px"><label>Featured 5★ персонаж</label><select data-change="ed-f5a">' + opts(r5c, (o.featured5 || [])[0]) + '</select></div>';
    } else if (o.type === 'weapon') {
      feat = '<div class="mrow" style="margin-top:12px"><div class="field"><label>Featured 5★ оружие №1</label><select data-change="ed-f5a">' + opts(r5w, (o.featured5 || [])[0]) + '</select></div>' +
        '<div class="field"><label>Featured 5★ оружие №2</label><select data-change="ed-f5b">' + opts(r5w, (o.featured5 || [])[1]) + '</select></div></div>';
    }
    const f4 = o.featured4 || [];
    const f4sel = o.type !== 'standard'
      ? '<h4>Три 4★ rate-up</h4><div class="mrow">' + ['ed-f4a', 'ed-f4b', 'ed-f4c'].map((k, i) =>
        '<div class="field"><label>№' + (i + 1) + '</label><select data-change="' + k + '">' + opts(r4, f4[i]) + '</select></div>').join('') + '</div>'
      : '';
    body =
      '<div class="mrow"><div class="field"><label>Название</label><input value="' + esc(o.name) + '" maxlength="40" data-input="ed-name"></div>' +
      '<div class="field"><label>Тип баннера</label><select data-change="ed-type">' +
      [['character', 'Ивент персонажа'], ['weapon', 'Оружейный'], ['standard', 'Стандартный']].map(x =>
        '<option value="' + x[0] + '"' + (o.type === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></div></div>' +
      '<div class="field" style="margin-top:12px"><label>Окончание (таймер)</label><input type="datetime-local" value="' + toLocalInput(o.endsAt) + '" data-input="ed-ends"></div>' +
      '<div class="ed-file"><button class="btn ghost sm" data-action="bn-quick" data-d="7">+7 дней</button>' +
      '<button class="btn ghost sm" data-action="bn-quick" data-d="20">+20 дней</button>' +
      '<label class="checkline"><input type="checkbox" data-change="ed-active"' + (o.active !== false ? ' checked' : '') + '> Баннер включён</label></div>' +
      feat + f4sel +
      '<h4>Картинка баннера</h4><div class="hint">Только файл с устройства (сжатие до 1600px, ≤700 КБ). Без файла — сгенерированный арт.</div>' +
      '<div class="ed-file"><label class="btn ghost sm" style="cursor:pointer">📁 Загрузить файл<input type="file" accept="image/*" data-change="ed-img" hidden></label>' +
      '<button class="btn ghost sm" data-action="ed-regen">Сгенерировать арт</button></div>' +
      '<img class="ed-preview" id="ed-preview" src="' + o.image + '" alt="">';
  } else {
    body =
      '<div class="mrow"><div class="field"><label>Название</label><input value="' + esc(o.name) + '" maxlength="40" data-input="ed-name"></div>' +
      '<div class="field"><label>Редкость</label><select data-change="ed-rarity">' + [3, 4, 5].map(r =>
        '<option value="' + r + '"' + (o.rarity === r ? ' selected' : '') + '>' + r + '★</option>').join('') + '</select></div></div>' +
      '<div class="mrow" style="margin-top:12px"><div class="field"><label>Тип</label><select data-change="ed-kind">' +
      '<option value="character"' + (o.kind === 'character' ? ' selected' : '') + '>Персонаж</option>' +
      '<option value="weapon"' + (o.kind === 'weapon' ? ' selected' : '') + '>Оружие</option></select></div>' +
      '<div class="field"><label>Элемент</label><select data-change="ed-el">' + Object.keys(EL).map(k =>
        '<option value="' + k + '"' + (o.element === k ? ' selected' : '') + '>' + EL[k].n + '</option>').join('') + '</select></div></div>' +
      (o.kind === 'weapon' ? '<div class="field" style="margin-top:12px"><label>Тип оружия</label><select data-change="ed-wt">' +
        Object.keys(WT).map(k => '<option value="' + k + '"' + (o.weaponType === k ? ' selected' : '') + '>' + WT[k] + '</option>').join('') + '</select></div>' : '') +
      '<label class="checkline" style="margin-top:8px"><input type="checkbox" data-change="ed-std"' + (o.std ? ' checked' : '') +
      '> В стандартном пуле (стандартный баннер, проигрыш 50/50 / 75%)</label>' +
      '<h4>Картинка предмета</h4><div class="hint">Файл с устройства, сжатие до 600px, ≤700 КБ.</div>' +
      '<div class="ed-file"><label class="btn ghost sm" style="cursor:pointer">📁 Загрузить файл<input type="file" accept="image/*" data-change="ed-img" hidden></label>' +
      '<button class="btn ghost sm" data-action="ed-regen">Сгенерировать арт</button></div>' +
      '<img class="ed-preview" id="ed-preview" src="' + o.image + '" alt="" style="max-width:220px">';
  }
  return head + '<div class="modal-body">' + body +
    '<div class="ed-err" id="ed-err"></div><div class="ed-actions">' +
    '<button class="btn ghost" data-action="modal-close">Отмена</button>' +
    '<button class="btn gold" data-action="ed-save">Сохранить</button></div></div>';
}
function edF4(i, v) { const E = S.ui.edit; if (!E) return; E.o.featured4 = E.o.featured4 || []; E.o.featured4[i] = v; }

/* ---------------- Обработчики input / change ---------------- */
const InputH = {
  'user-q'(el) { S.ui.userQ = el.value; refreshAdminList(); },
  'ed-name'(el) { if (S.ui.edit) S.ui.edit.o.name = el.value; },
  'ed-ends'(el) { if (S.ui.edit) { const t = new Date(el.value).getTime(); if (!isNaN(t)) S.ui.edit.o.endsAt = t; } },
  'ex-c2p'(el) {
    const u = me(); S.ui.ex.c2p = clamp(Math.floor(+el.value || 0), 0, u ? u.currencies.crystals : 0);
    const s = $('#c2p-sum'); if (s) s.innerHTML = 'Вы получите: <b>' + fmt(S.ui.ex.c2p) + '</b> примогемов';
  },
  'ex-p2f'(el) {
    const u = me(); S.ui.ex.p2f = clamp(Math.floor(+el.value || 0), 0, u ? Math.floor(u.currencies.primogems / 160) : 0);
    const s = $('#p2f-sum'); if (s) s.innerHTML = 'Стоимость: <b>' + fmt(S.ui.ex.p2f * 160) + '</b> примогемов → ' + fmt(S.ui.ex.p2f) + ' встреч';
  }
};
const ChangeH = {
  'user-sort'(el) { S.ui.userSort = el.value; refreshAdminList(); },
  'item-filter'(el) { S.ui.itemFilter = el.value; refreshAdminList(); },
  'bn-active'(el) {
    const b = S.data.banners.find(x => x.id === el.dataset.id); if (!b) return;
    b.active = el.checked; DB.upsert('banners', b);
    Toast.show(el.checked ? 'Баннер включён — виден всем' : 'Баннер выключен', 'info');
  },
  'ed-type'(el) { const E = S.ui.edit; if (!E) return; E.o.type = el.value; Object.assign(E.o, defFeatured(el.value)); if (!E.customImg) E.o.image = ART.banner(el.value, E.o.name); Modal.refresh(editorHTML()); },
  'ed-rarity'(el) { const E = S.ui.edit; if (!E) return; E.o.rarity = +el.value; if (!E.customImg) E.o.image = ART.item(E.o); Modal.refresh(editorHTML()); },
  'ed-kind'(el) { const E = S.ui.edit; if (!E) return; E.o.kind = el.value; if (el.value === 'weapon' && !E.o.weaponType) E.o.weaponType = 'sword'; if (!E.customImg) E.o.image = ART.item(E.o); Modal.refresh(editorHTML()); },
  'ed-el'(el) { const E = S.ui.edit; if (!E) return; E.o.element = el.value; if (!E.customImg) E.o.image = ART.item(E.o); Modal.refresh(editorHTML()); },
  'ed-wt'(el) { const E = S.ui.edit; if (!E) return; E.o.weaponType = el.value; if (!E.customImg) E.o.image = ART.item(E.o); Modal.refresh(editorHTML()); },
  'ed-std'(el) { if (S.ui.edit) S.ui.edit.o.std = el.checked; },
  'ed-active'(el) { if (S.ui.edit) S.ui.edit.o.active = el.checked; },
  'ed-f5a'(el) { const E = S.ui.edit; if (!E) return; E.o.featured5 = E.o.featured5 || []; E.o.featured5[0] = el.value; },
  'ed-f5b'(el) { const E = S.ui.edit; if (!E) return; E.o.featured5 = E.o.featured5 || []; E.o.featured5[1] = el.value; },
  'ed-f4a'(el) { edF4(0, el.value); }, 'ed-f4b'(el) { edF4(1, el.value); }, 'ed-f4c'(el) { edF4(2, el.value); },
  'ed-img'(el) {
    const E = S.ui.edit; if (!E || !el.files || !el.files[0]) return;
    const tok = E;
    fileToDataURL(el.files[0], E.kind === 'banner' ? 1600 : 600, 700)
      .then(url => {
        if (S.ui.edit !== tok) return;
        tok.o.image = url; tok.customImg = true;
        const p = $('#ed-preview'); if (p) p.src = url;
        Toast.show('Изображение загружено и сжато (' + Math.round(url.length / 1024) + ' КБ)', 'ok');
      })
      .catch(m => Toast.show(esc(m), 'err'));
    el.value = '';
  },
  'avatar-file'(el) {
    const u = me(); if (!u || !el.files || !el.files[0]) return;
    fileToDataURL(el.files[0], 300, 200)
      .then(url => { u.avatar = url; DB.upsert('users', u); Toast.show('Аватар обновлён', 'ok'); })
      .catch(m => Toast.show(esc(m), 'err'));
    el.value = '';
  }
};

/* ---------------- Действия (делегирование кликов) ---------------- */
function closeUserMenu() { const m = $('#umenu'); if (m) m.remove(); }
const Actions = {
  'nav'(t) { S.ui.page = t.dataset.page; renderHeader(); renderPage(); window.scrollTo({ top: 0, behavior: 'smooth' }); },
  'auth-toggle'() { S.ui.authMode = S.ui.authMode === 'login' ? 'register' : 'login'; renderShell(); },
  'sound'() { AudioSys.ensure(); AudioSys.setOn(!AudioSys.on); },
  'user-menu'(t) {
    if ($('#umenu')) { closeUserMenu(); return; }
    const r = t.getBoundingClientRect();
    const d = document.createElement('div');
    d.id = 'umenu'; d.className = 'umenu parch';
    d.style.top = (r.bottom + 6) + 'px';
    d.style.right = Math.max(8, innerWidth - r.right) + 'px';
    d.innerHTML = '<button data-action="menu-profile">👤 Профиль</button><button data-action="logout">🚪 Выйти</button>';
    document.body.appendChild(d);
  },
  'menu-profile'() { closeUserMenu(); S.ui.page = 'profile'; renderHeader(); renderPage(); },
  'logout'() { closeUserMenu(); S.session = null; localStorage.removeItem('gs_session'); S.ui.page = 'wish'; renderShell(); Toast.show('Вы вышли из аккаунта', 'info'); },
  'sel-banner'(t) { S.ui.bannerId = t.dataset.id; renderPage(); },
  'pull'(t) { doPulls(parseInt(t.dataset.n, 10) || 1); },
  'history-open'() { openHistory(); },
  'hist-tab'(t) { S.ui.histType = t.dataset.tab; S.ui.histLimit = 20; Modal.refresh(historyHTML()); },
  'hist-more'() { S.ui.histLimit += 20; Modal.refresh(historyHTML()); },
  'rates-open'() { Modal.open(ratesHTML()); },
  'donate'() { openDonate(); },
  'don-tab'(t) { S.ui.donTab = t.dataset.tab; Modal.refresh(donateHTML()); },
  'buy-pack'(t, e) {
    const u = me(), p = PACKS.find(x => x.id === t.dataset.id); if (!u || !p) return;
    const first = !u.firstPurchases[p.id];
    const amount = first ? p.base * 2 + p.bonus : p.base + p.bonus;
    u.currencies.crystals += amount; u.spent += p.price;
    if (first) u.firstPurchases[p.id] = true;
    DB.upsert('users', u);
    DB.addMany('transactions', [{ id: 't' + uid(), uid: u.id, login: u.login, packId: p.id, crystals: amount, price: p.price, first, ts: Date.now() }]);
    AudioSys.coin(); burstAt(e.clientX || innerWidth / 2, e.clientY || 120, '#ff9ad5');
    Toast.show('+' + fmt(amount) + ' кристаллов' + (first ? ' (×2 бонус!)' : '') + ' • чек ' + fmt(p.price) + ' ₽', 'gold');
    Modal.refresh(donateHTML());
  },
  'ex-step'(t) {
    const u = me(); if (!u) return;
    const ex = t.dataset.ex, d = t.dataset.d;
    const max = ex === 'c2p' ? u.currencies.crystals : Math.floor(u.currencies.primogems / 160);
    let v = S.ui.ex[ex] || 0;
    v = d === 'max' ? max : v + (parseInt(d, 10) || 0);
    S.ui.ex[ex] = clamp(Math.floor(v), 0, max);
    Modal.refresh(donateHTML());
  },
  'ex-do'(t) {
    const u = me(); if (!u) return;
    const ex = t.dataset.ex;
    const max = ex === 'c2p' ? u.currencies.crystals : Math.floor(u.currencies.primogems / 160);
    const n = clamp(Math.floor(S.ui.ex[ex] || 0), 0, max);
    if (n < 1) { Toast.show('Укажите количество больше нуля', 'warn'); return; }
    if (ex === 'c2p') { u.currencies.crystals -= n; u.currencies.primogems += n; Toast.show('Обмен: +' + fmt(n) + ' примогемов', 'ok'); }
    else { u.currencies.primogems -= n * 160; u.currencies.fates += n; Toast.show('Обмен: +' + fmt(n) + ' судьбоносных встреч', 'ok'); }
    DB.upsert('users', u); AudioSys.coin();
    S.ui.ex[ex] = 0;
    Modal.refresh(donateHTML());
  },
  'gift-claim'(t, e) {
    const u = me(); if (!u) return;
    const today = dateKey(new Date());
    if (u.gift.last === today) { Toast.show('Подарок уже получен — приходите после 00:00', 'warn'); return; }
    u.gift.streak = u.gift.last === yesterdayKey() ? u.gift.streak + 1 : 1;
    u.gift.last = today;
    const day = (u.gift.streak - 1) % 7, rw = GIFT_REWARDS[day];
    if (rw.t === 'primo') u.currencies.primogems += rw.n; else u.currencies.fates += rw.n;
    DB.upsert('users', u);
    DB.addMany('gifts', [{ id: 'g' + uid(), uid: u.id, day: day + 1, streak: u.gift.streak, reward: rw, ts: Date.now() }]);
    AudioSys.gift(); burstAt(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2, '#F0C24A');
    Toast.show('День ' + (day + 1) + ': +' + fmt(rw.n) + (rw.t === 'primo' ? ' примогемов' : ' встреч') + ' 🔥 серия ' + u.gift.streak + ' дн.', 'gold');
    renderPage(); renderHeader();
  },
  'modal-close'() { Modal.close(); },
  'confirm-yes'() { const f = S.ui.confirmYes; Modal.close(); if (f) f(); },
  'admin-tab'(t) { S.ui.adminTab = t.dataset.tab; renderPage(); },
  'user-open'(t) { openUserDetail(t.dataset.id); },
  'ud-tab'(t) { S.ui.udTab = t.dataset.tab; S.ui.udLimit = 20; Modal.refresh(userDetailHTML()); },
  'ud-more'() { S.ui.udLimit += 20; Modal.refresh(userDetailHTML()); },
  'txn-open'() { Modal.open(txnHTML(), true); },
  'bn-new'() { openEditor('banner'); },
  'bn-edit'(t) { openEditor('banner', t.dataset.id); },
  'bn-del'(t) {
    const b = S.data.banners.find(x => x.id === t.dataset.id); if (!b) return;
    Modal.confirm('Удалить баннер «' + esc(b.name) + '»? Пити игроков сохранится.', () => {
      DB.remove('banners', b.id);
      Toast.undo('Баннер удалён', [{ col: 'banners', doc: b }]);
    });
  },
  'bn-quick'(t) { const E = S.ui.edit; if (!E) return; E.o.endsAt = Date.now() + (parseInt(t.dataset.d, 10) || 7) * 86400000; Modal.refresh(editorHTML()); },
  'item-new'() { openEditor('item'); },
  'item-edit'(t) { openEditor('item', t.dataset.id); },
  'item-del'(t) {
    const it = byId(t.dataset.id); if (!it) return;
    if (S.data.items.filter(i => i.rarity === it.rarity).length <= 1) {
      Toast.show('Нельзя удалить последний предмет ' + it.rarity + '★ — пул опустеет', 'warn'); return;
    }
    Modal.confirm('Удалить предмет «' + esc(it.name) + '»? Он будет убран из featured-списков баннеров.', () => {
      const affected = S.data.banners.filter(b => (b.featured5 || []).includes(it.id) || (b.featured4 || []).includes(it.id));
      const undoDocs = [{ col: 'items', doc: it }].concat(affected.map(b => ({ col: 'banners', doc: jclone(b) })));
      affected.forEach(b => {
        b.featured5 = (b.featured5 || []).filter(x => x !== it.id);
        b.featured4 = (b.featured4 || []).filter(x => x !== it.id);
        DB.upsert('banners', b);
      });
      S.data.users.forEach(u => {
        normUser(u);
        if (u.pity.weapon.target === it.id) { u.pity.weapon.target = null; u.pity.weapon.points = 0; DB.upsert('users', u); }
      });
      DB.remove('items', it.id);
      Toast.undo('Предмет удалён', undoDocs);
    });
  },
  'ed-save'() {
    const E = S.ui.edit; if (!E) return;
    const o = E.o;
    const err = m => { const el = $('#ed-err'); if (el) el.textContent = m; };
    if (!o.name || o.name.trim().length < 2) { err('Название: минимум 2 символа'); return; }
    o.name = o.name.trim();
    if (E.kind === 'banner') {
      if (!o.endsAt || isNaN(o.endsAt)) { err('Укажите дату окончания'); return; }
      if (o.type === 'character') {
        if (!(o.featured5 || [])[0]) { err('Выберите featured 5★ персонажа'); return; }
        o.featured5 = [o.featured5[0]];
      } else if (o.type === 'weapon') {
        const f = o.featured5 || [];
        if (!f[0] || !f[1] || f[0] === f[1]) { err('Выберите два разных featured 5★ оружия'); return; }
        o.featured5 = [f[0], f[1]];
      } else { o.featured5 = []; o.featured4 = []; }
      if (o.type !== 'standard') {
        const f = o.featured4 || [];
        if (f.length < 3 || !f[0] || !f[1] || !f[2] || new Set(f).size !== 3) { err('Выберите три разных 4★ rate-up предмета'); return; }
        o.featured4 = [f[0], f[1], f[2]];
      }
      if (E.isNew && !E.customImg) o.image = ART.banner(o.type, o.name);
      DB.upsert('banners', o);
      Toast.show('Баннер сохранён — изменения видны всем игрокам', 'ok');
    } else {
      if (o.kind === 'weapon' && !o.weaponType) o.weaponType = 'sword';
      if (o.kind === 'character') o.weaponType = null;
      if (!E.customImg) o.image = ART.item(o);
      DB.upsert('items', o);
      Toast.show('Предмет сохранён', 'ok');
    }
    S.ui.edit = null; Modal.close();
  },
  'ed-regen'() {
    const E = S.ui.edit; if (!E) return;
    E.customImg = false;
    E.o.image = E.kind === 'banner' ? ART.banner(E.o.type, E.o.name) : ART.item(E.o);
    Modal.refresh(editorHTML());
  },
  'path-select'(t) {
    const u = me(), b = currentBanner(); if (!u || !b || b.type !== 'weapon') return;
    const id = t.dataset.id, p = u.pity.weapon, it = byId(id); if (!it) return;
    if (p.target === id) { Toast.show('Эта цель уже выбрана', 'info'); return; }
    const apply = () => { p.target = id; p.points = 0; DB.upsert('users', u); Toast.show('Цель предначертания: «' + esc(it.name) + '»', 'gold'); renderPage(); };
    if (p.target && p.points > 0) Modal.confirm('Сменить цель? Очки судьбы (' + p.points + '/2) будут сброшены.', apply, 'Сменить цель');
    else apply();
  },
  'prof-more'() { S.ui.profLimit += 12; renderPage(); },
  'prof-rar'(t) { S.ui.profRar = t.dataset.r; S.ui.profLimit = 12; renderPage(); },
  'inv-kind'(t) { S.ui.invKind = t.dataset.k; renderPage(); },
  'inv-rar'(t) { S.ui.invRar = t.dataset.r; renderPage(); },
  'undo-restore'() {
    const docs = S.ui.undo; if (!docs) return;
    S.ui.undo = null;
    docs.forEach(d => DB.upsert(d.col, d.doc));
    Toast.show('Удаление отменено', 'ok');
  },
  'fx-skip'() { FX.skip(); },
  'fx-next'() { FX.next(); },
  'fx-close'() { FX.close(); },
  'fx-again'(t) { const n = parseInt(t.dataset.n, 10) || 10; FX.close(() => doPulls(n)); },
  'avatar-pick'() { const i = $('#avatar-file'); if (i) i.click(); },
  'toast-close'(t) { const el = t.closest('.toast'); if (el) { el.classList.add('out'); setTimeout(() => el.remove(), 300); } }
};

/* ---------------- Авторизация ---------------- */
function authErr(m) { const el = $('#auth-err'); if (el) el.textContent = m; }
function doLogin() {
  const l = ($('#au-login').value || '').trim(), p = $('#au-pass').value || '';
  if (!l || !p) { authErr('Введите логин и пароль'); return; }
  const u = S.data.users.find(x => x.login.toLowerCase() === l.toLowerCase());
  if (!u || u.password !== p) { authErr('Неверный логин или пароль'); return; }
  S.session = u.id; localStorage.setItem('gs_session', u.id);
  S.ui.page = 'wish'; S.ui.bannerId = null;
  renderShell(); AudioSys.gift();
  Toast.show('Добро пожаловать, ' + esc(u.login) + '!', 'ok');
}
function doRegister() {
  const l = ($('#au-login').value || '').trim(), p = $('#au-pass').value || '', p2 = $('#au-pass2').value || '';
  if (!/^[A-Za-zА-Яа-яЁё0-9_]{3,16}$/.test(l)) { authErr('Логин: 3–16 символов (буквы, цифры, _)'); return; }
  if (S.data.users.some(x => x.login.toLowerCase() === l.toLowerCase())) { authErr('Такой логин уже занят'); return; }
  if (p.length < 4) { authErr('Пароль: минимум 4 символа'); return; }
  if (p !== p2) { authErr('Пароли не совпадают'); return; }
  const u = freshUser(l, p, 'user');
  DB.upsert('users', u);
  S.session = u.id; localStorage.setItem('gs_session', u.id);
  S.ui.page = 'wish';
  renderShell(); AudioSys.gift();
  Toast.show('Аккаунт создан! Стартовый подарок: 16 000 примогемов, 10 встреч и 4★ персонаж', 'gold');
}

/* ---------------- Глобальные слушатели ---------------- */
function bindGlobal() {
  document.addEventListener('click', e => {
    if (!e.target.closest('#umenu') && !e.target.closest('[data-action="user-menu"]')) closeUserMenu();
    const t = e.target.closest('[data-action]');
    if (!t) return;
    const fn = Actions[t.dataset.action];
    if (fn) { if (t.dataset.action !== 'sound') AudioSys.click(); fn(t, e); }
  });
  document.addEventListener('input', e => { const k = e.target.dataset.input; if (k && InputH[k]) InputH[k](e.target); });
  document.addEventListener('change', e => { const k = e.target.dataset.change; if (k && ChangeH[k]) ChangeH[k](e.target); });
  document.addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.id === 'login-form') doLogin();
    else if (e.target.id === 'reg-form') doRegister();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if ($('#umenu')) closeUserMenu();
      else if (FX.active) { FX.phase === 'summary' ? FX.close() : FX.skip(); }
      else if (Modal.isOpen()) Modal.close();
    }
    if ((e.key === 'Enter' || e.key === ' ') && FX.active && FX.phase === 'reveal' && !e.target.closest('button')) { e.preventDefault(); FX.next(); }
  });
  document.addEventListener('pointerdown', () => AudioSys.ensure(), { once: true }); // autoplay-политика: звук после первого действия
  window.addEventListener('resize', () => { BG.size(); if (FX.active) { FX.size(); FX.sky = FX.makeSky(); } setHdrVar(); });
  if (matchMedia('(hover:hover)').matches) { // лёгкий параллакс арта на десктопе
    document.addEventListener('pointermove', e => {
      const st = e.target.closest('.stage-art'); if (!st) return;
      const img = st.querySelector('img'); if (!img) return;
      const r = st.getBoundingClientRect();
      const dx = ((e.clientX - r.left) / r.width - 0.5) * -8, dy = ((e.clientY - r.top) / r.height - 0.5) * -6;
      img.style.transform = 'scale(1.06) translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
    });
    document.addEventListener('pointerover', e => {
      if (!e.target.closest('.stage-art')) $$('.stage-art img').forEach(i => i.style.transform = '');
    });
  }
}

/* ---------------- Тик таймеров (1 с) ---------------- */
function startTick() {
  setInterval(() => {
    const now = Date.now();
    const bt = $('#banner-timer');
    if (bt) {
      const b = currentBanner();
      if (b) {
        const left = b.endsAt - now;
        bt.textContent = left > 0 ? fmtLeft(left) : 'Завершён';
        if (left <= 0 && !S.ui.expSet.has(b.id)) { S.ui.expSet.add(b.id); renderPage(); }
        if (left > 0) S.ui.expSet.delete(b.id);
      }
    }
    const gt = $('#gift-timer'); if (gt) gt.textContent = fmtLeft(msToMidnight());
    const dk = dateKey(new Date());
    if (dk !== S.lastDay) {
      S.lastDay = dk;
      if (me()) {
        renderHeader();
        if (S.ui.page === 'gift') renderPage();
        Toast.show('Новый день! Ежедневный подарок снова доступен', 'gold');
      }
    }
  }, 1000);
}

/* ---------------- Загрузочный экран ---------------- */
const TIPS = [
  'Гарант 5★ выпадает не позднее 90-й молитвы…',
  'Софт-пити с 74-й крутки: шанс растёт на 6 п.п. за крутку…',
  'Проиграли 50/50? Следующий 5★ — точно ивентовый!',
  'Примогемы обмениваются на встречи по 160 в окне пополнения.',
  'Пропуск дня сбрасывает серию ежедневных подарков.',
  'Очки судьбы: 2 очка → гарантированное выбранное оружие.'
];
function renderLoadingEls() {
  const box = $('#load-elements'); if (!box) return;
  box.innerHTML = ['pyro', 'hydro', 'electro', 'anemo', 'dendro', 'cryo', 'geo']
    .map(e => '<span class="le" style="color:' + EL[e].c + '">' + elIcon(e, 30) + '</span>').join('');
}
const Loading = {
  p: 0, ready: false, tipTimer: 0,
  run(readyPromise) {
    readyPromise.then(() => { Loading.ready = true; });
    const t0 = performance.now();
    const els = $$('#load-elements .le');
    let ti = 0;
    Loading.tipTimer = setInterval(() => {
      ti = (ti + 1) % TIPS.length;
      const el = $('#load-tip');
      if (el) { el.style.opacity = 0; setTimeout(() => { el.textContent = TIPS[ti]; el.style.opacity = 1; }, 280); }
    }, 1600);
    const step = () => {
      const gate = performance.now() - t0 > 2400 && Loading.ready;
      const target = gate ? 100 : 88;
      Loading.p = Math.min(target, Loading.p + (target - Loading.p) * 0.028 + 0.06);
      const f = $('#load-fill'), pc = $('#load-pct');
      if (f) f.style.width = Loading.p + '%';
      if (pc) pc.textContent = Math.floor(Loading.p);
      els.forEach((el, i) => { if (Loading.p > (i + 1) * 12.5) el.classList.add('lit'); });
      if (gate && Loading.p > 99.2) { Loading.finish(); return; }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },
  finish() {
    clearInterval(Loading.tipTimer);
    const f = $('#load-fill'), pc = $('#load-pct');
    if (f) f.style.width = '100%'; if (pc) pc.textContent = '100';
    $$('#load-elements .le').forEach(el => el.classList.add('lit'));
    setTimeout(() => {
      const l = $('#loading'); if (!l) return;
      l.classList.add('open'); // вспышка + «открытие двери»
      setTimeout(() => l.remove(), 1000);
    }, 280);
  }
};

/* ---------------- Данные и запуск ---------------- */
let _firstResolve = null;
const firstData = new Promise(r => { _firstResolve = r; });
function onData(d, mode) {
  S.data = d; S.mode = mode;
  if (S.session && !S.data.users.some(u => u.id === S.session)) {
    S.session = null; localStorage.removeItem('gs_session');
  }
  const logged = !!me(), hasHdr = !!$('#hdr');
  if (!S.booted) { S.booted = true; if (_firstResolve) _firstResolve(); renderShell(); }
  else if (logged !== hasHdr) renderShell();
  else if (logged) { renderHeader(); renderPage(); }
  // экран входа не перерисовываем на каждом emit — чтобы не сбивать ввод
}
async function boot() {
  DB.onwarn = m => Toast.show(esc(m), 'warn');
  renderLoadingEls();
  bindGlobal();
  BG.start();
  startTick();
  DB.subscribe(onData);
  const ready = (async () => {
    await DB.init();
    await firstData;
    if (!S.data.items.length) {
      const backup = DB.getLocalBackup();
      if (DB.getMode() === 'cloud' && backup && backup.items && backup.items.length) DB.importAll(backup); // миграция local → cloud
      else seedDefaults();
    }
    if (!S.data.users.some(u => u.id === 'admin')) {
      const a = freshUser('admin', '725567', 'admin');
      a.currencies = { primogems: 64000, crystals: 8080, fates: 40 };
      DB.upsert('users', a);
    }
  })().catch(e => console.warn('Инициализация:', e));
  Loading.run(ready);
}
boot();