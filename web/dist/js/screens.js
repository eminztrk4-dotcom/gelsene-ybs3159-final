import { NEXUS_IMAGE } from "./event-art.js";

const INK = "#19191d";
const SOFT = "#6f6b72";
const ORANGE = "#ff6b35";
const PALE = "#fff3ee";
const FIELD = "#f4f3f7";

const iconPaths = {
  search: '<circle cx="10.7" cy="10.7" r="6.7"/><path d="m16 16 5 5"/>',
  filter: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>',
  bell: '<path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
  ticket: '<path d="M4 7a2 2 0 0 0 0 4v2a2 2 0 0 0 0 4h16v-4a2 2 0 0 1 0-4V5H4z"/><path d="M13 7v2M13 13v2"/>',
  fork: '<path d="M6 3v7M10 3v7M6 7h4M8 10v11M16 3v7a3 3 0 0 0 3 3h0V3M19 13v8"/>',
  tag: '<path d="M20 13 12 21 3 12V4h8z"/><circle cx="8" cy="8" r="1.2"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.2a4 4 0 0 1 0 7.6"/>',
  taxi: '<path d="m5 11 2-5h10l2 5"/><path d="M3 11h18v8h-2v-2H5v2H3z"/><circle cx="7" cy="14" r="1"/><circle cx="17" cy="14" r="1"/><path d="M9 6V4h6v2"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  heart: '<path d="M20.8 8.7c0 5.1-8.8 11-8.8 11s-8.8-5.9-8.8-11a4.7 4.7 0 0 1 8.8-2.2 4.7 4.7 0 0 1 8.8 2.2Z"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  message: '<path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.6 8.6 0 0 1-3.8-.9L4 20l1.2-3.5A7.1 7.1 0 0 1 4 12c0-4.4 3.6-8 8-8s8 3.1 8 7.5Z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  mic: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 1.3-3.5 1.8 1.8 0 0 1 1.2-3.2H18a3 3 0 0 0 3-3c0-4.6-4-8.3-9-8.3Z"/><circle cx="7.5" cy="11" r=".9"/><circle cx="10" cy="7.5" r=".9"/><circle cx="15" cy="8" r=".9"/>',
  ball: '<circle cx="12" cy="12" r="9"/><path d="m7 5 4 4-1 6-5 2M17 5l-4 4 1 6 5 2M11 9h2M10 15h4"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
  dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.2" cy="9" r="1.4"/><path d="m21 15-5-5L5 20"/>',
  camera: '<path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v10H2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="3.5"/>',
  pencil: '<path d="m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4.2 1.8c-1.1.9-1.7 1.3-1.7 2.7M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  logout: '<path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  star: '<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'
};

function ic(name, x, y, size, color, fill) {
  const s = size / 24;
  return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" fill="' + (fill || 'none') + '" stroke="' + (color || INK) + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (iconPaths[name] || iconPaths.dots) + '</g>';
}

function tx(x, y, value, size, fill, weight, anchor, extra) {
  return '<text x="' + x + '" y="' + y + '" fill="' + (fill || INK) + '" font-family="DM Sans, Arial, sans-serif" font-size="' + (size || 12) + '" font-weight="' + (weight || 500) + '" text-anchor="' + (anchor || 'start') + '" ' + (extra || '') + '>' + value + '</text>';
}

function rt(x, y, w, h, r, fill, extra) {
  return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + fill + '" ' + (extra || '') + '/>';
}

function line(x1, y1, x2, y2, color, width) {
  return '<path d="M' + x1 + ' ' + y1 + 'H' + x2 + (y1 === y2 ? '' : ' M' + x1 + ' ' + y1 + 'V' + y2) + '" fill="none" stroke="' + (color || '#ece9ed') + '" stroke-width="' + (width || 1) + '"/>';
}

function statusBar() {
  return '<g><text x="49" y="50" fill="' + INK + '" font-family="system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif" font-size="14" font-weight="700" font-variant-numeric="tabular-nums" letter-spacing="-.2">9:41</text><g transform="translate(-34 30)">' +
    '<path d="M378 12.8a10.5 10.5 0 0 1 14.5 0M381.2 16a6 6 0 0 1 8.2 0M384.5 19.2a1.8 1.8 0 0 1 2.4 0" fill="none" stroke="' + INK + '" stroke-width="1.85" stroke-linecap="round"/>' +
    '<rect x="402" y="9.5" width="20" height="10.5" rx="3" fill="none" stroke="' + INK + '" stroke-width="1.75"/><rect x="404.5" y="12" width="13" height="5.5" rx="1.5" fill="' + INK + '"/><path d="M424 12.7v4.1" stroke="' + INK + '" stroke-width="2.1" stroke-linecap="round"/>' +
    '</g></g>';
}

function root(content) {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="860" height="1800" viewBox="0 0 430 900"><defs>' +
    '<linearGradient id="sunset" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f69377"/><stop offset=".46" stop-color="#ffad78"/><stop offset=".72" stop-color="#6d4a5b"/><stop offset="1" stop-color="#211e27"/></linearGradient>' +
    '<linearGradient id="darken" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#19191d" stop-opacity="0"/><stop offset=".38" stop-color="#19191d" stop-opacity=".1"/><stop offset="1" stop-color="#19191d" stop-opacity=".9"/></linearGradient>' +
    '<linearGradient id="stage" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff8c4b"/><stop offset=".55" stop-color="#a84b51"/><stop offset="1" stop-color="#292331"/></linearGradient>' +
    '<linearGradient id="cafe" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f5d4ad"/><stop offset=".45" stop-color="#947557"/><stop offset="1" stop-color="#343d2e"/></linearGradient>' +
    '<linearGradient id="food" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffe4a3"/><stop offset="1" stop-color="#b65128"/></linearGradient>' +
    '<linearGradient id="bar" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#1b1437"/><stop offset=".55" stop-color="#5d174e"/><stop offset="1" stop-color="#f04c61"/></linearGradient>' +
    '<filter id="soft"><feGaussianBlur stdDeviation="8"/></filter>' +
    '</defs><rect width="430" height="900" fill="#fff"/>' + statusBar() + '<g transform="translate(0 22) scale(1 .96)">' + content + '</g></svg>';
}

function avatar(x, y, r, kind, bg) {
  const id = 'av' + x + 'x' + y;
  const skin = kind === 'male' ? '#bb805f' : kind === 'warm' ? '#e8ae82' : '#d49370';
  const hair = kind === 'male' ? '#252326' : kind === 'warm' ? '#4d302c' : '#513229';
  const shirt = kind === 'male' ? '#43545a' : kind === 'warm' ? '#e8eee9' : '#f7f0ea';
  return '<defs><clipPath id="' + id + '"><circle cx="' + x + '" cy="' + y + '" r="' + r + '"/></clipPath></defs>' +
    '<g clip-path="url(#' + id + ')"><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + (bg || '#dfe9e9') + '"/>' +
    '<path d="M' + (x - r * .84) + ' ' + (y + r * .98) + 'q2-' + (r * .65) + ' ' + (r * .84) + '-' + (r * .7) + 'h0q' + (r * .84) + ' .08 ' + (r * .85) + ' ' + (r * .7) + 'v' + (r * .7) + 'h-' + (r * 1.7) + 'z" fill="' + shirt + '"/>' +
    '<path d="M' + (x - r * .46) + ' ' + (y - r * .4) + 'q-' + (r * .03) + '-' + (r * .58) + ' ' + (r * .47) + '-' + (r * .58) + 'q' + (r * .48) + ' 0 ' + (r * .47) + ' ' + (r * .58) + 'v' + (r * .51) + 'q-' + (r * .05) + ' ' + (r * .56) + '-' + (r * .48) + ' ' + (r * .56) + 'q-' + (r * .44) + ' 0-' + (r * .46) + '-' + (r * .55) + 'z" fill="' + hair + '"/>' +
    '<ellipse cx="' + x + '" cy="' + (y + r * .02) + '" rx="' + (r * .37) + '" ry="' + (r * .45) + '" fill="' + skin + '"/>' +
    '<path d="M' + (x - r * .4) + ' ' + (y - r * .2) + 'q' + (r * .05) + '-' + (r * .54) + ' ' + (r * .47) + '-' + (r * .51) + 'q' + (r * .42) + ' 0 ' + (r * .44) + ' ' + (r * .42) + 'q-' + (r * .23) + '-' + (r * .2) + '-' + (r * .49) + '-' + (r * .12) + 'q-' + (r * .26) + ' .02-' + (r * .42) + ' ' + (r * .21) + 'z" fill="' + hair + '"/>' +
    '<path d="M' + (x - r * .2) + ' ' + (y + r * .11) + 'h.8M' + (x + r * .1) + ' ' + (y + r * .11) + 'h.8" stroke="#47322d" stroke-width="' + Math.max(1, r * .035) + '" stroke-linecap="round"/>' +
    '<path d="M' + (x - r * .09) + ' ' + (y + r * .28) + 'q' + (r * .09) + ' ' + (r * .08) + ' ' + (r * .2) + ' 0" fill="none" stroke="#9d594e" stroke-width="' + Math.max(1, r * .04) + '" stroke-linecap="round"/></g>' +
    '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="2"/>';
}

function sunsetArt(x, y, w, h, suffix) {
  const id = 'sun' + suffix;
  return '<defs><clipPath id="' + id + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="16"/></clipPath></defs>' +
    '<g clip-path="url(#' + id + ')"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="url(#sunset)"/>' +
    '<circle cx="' + (x + w * .75) + '" cy="' + (y + h * .44) + '" r="' + (h * .14) + '" fill="#ffe7a9"/><path d="M' + x + ' ' + (y + h * .74) + ' 0 0" fill="none"/>' +
    '<path d="M' + x + ' ' + (y + h * .72) + 'l' + (w * .13) + '-' + (h * .12) + ' ' + (w * .1) + ' ' + (h * .08) + ' ' + (w * .17) + '-' + (h * .24) + ' ' + (w * .13) + ' ' + (h * .18) + ' ' + (w * .16) + '-' + (h * .13) + ' ' + (w * .15) + ' ' + (h * .18) + ' ' + (w * .16) + '-' + (h * .15) + ' ' + (w * .15) + ' ' + (h * .19) + 'v' + (h * .48) + 'H' + x + 'z" fill="#53404a" opacity=".72"/>' +
    '<path d="M' + x + ' ' + (y + h * .79) + 'q' + (w * .16) + '-' + (h * .28) + ' ' + (w * .25) + ' 0t' + (w * .25) + ' 0t' + (w * .24) + ' 0v' + (h * .35) + 'H' + x + 'z" fill="url(#stage)"/>' +
    '<path d="M' + (x + 12) + ' ' + (y + 12) + 'q' + (w * .25) + ' ' + (h * .17) + ' ' + (w * .54) + ' 0' + (w * .18) + ' 0' + (h * .15) + ' 8' + (w * .29) + ' 0' + (h * .15) + '-8" fill="none" stroke="#25212a" stroke-width="1.3"/>' +
    '<path d="M' + x + ' ' + (y + h * .75) + 'q' + (w * .09) + '-' + (h * .27) + ' ' + (w * .17) + ' 0t' + (w * .17) + ' 0t' + (w * .17) + ' 0t' + (w * .17) + ' 0t' + (w * .17) + ' 0v' + (h * .4) + 'H' + x + 'z" fill="#211e27"/>' +
    '<circle cx="' + (x + w * .12) + '" cy="' + (y + h * .68) + '" r="' + (h * .13) + '" fill="#17171c"/><circle cx="' + (x + w * .29) + '" cy="' + (y + h * .74) + '" r="' + (h * .17) + '" fill="#24212a"/><circle cx="' + (x + w * .52) + '" cy="' + (y + h * .73) + '" r="' + (h * .16) + '" fill="#19191d"/><circle cx="' + (x + w * .72) + '" cy="' + (y + h * .75) + '" r="' + (h * .18) + '" fill="#25212a"/><circle cx="' + (x + w * .91) + '" cy="' + (y + h * .72) + '" r="' + (h * .16) + '" fill="#19191d"/>' +
    '<rect x="' + x + '" y="' + (y + h * .48) + '" width="' + w + '" height="' + (h * .52) + '" fill="url(#darken)"/></g>';
}

function summitArt(x, y, w, h, suffix) {
  const id = 'summit' + suffix;
  return '<defs><clipPath id="' + id + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="16"/></clipPath></defs>' +
    '<g clip-path="url(#' + id + ')"><image href="' + NEXUS_IMAGE + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" preserveAspectRatio="xMidYMid slice"/><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="url(#darken)" opacity=".32"/></g>';
}

function category(x, y, label, iconName, selected) {
  const bg = selected ? ORANGE : PALE;
  const fg = selected ? '#fff' : INK;
  return '<g>' + rt(x, y, 70, 65, 16, bg) + ic(iconName, x + 23, y + 8, 24, fg) + tx(x + 35, y + 54, label, 9, selected ? '#fff' : '#63606a', 600, 'middle') + '</g>';
}

function sectionTitle(y, title, link) {
  return tx(24, y, title, 16, INK, 700) + tx(406, y, link || 'Tümünü Gör  ›', 11, ORANGE, 700, 'end');
}

function bottomNav(active) {
  const items = [
    ['home', 'Ana Sayfa', 52, 'home'],
    ['search', 'Keşfet', 132, 'search'],
    ['plus', '', 215, 'plus'],
    ['messages', 'Mesajlar', 298, 'message'],
    ['settings', 'Profil', 378, 'user']
  ];
  let out = '<path d="M0 833h430v67H0z" fill="#fff"/><path d="M0 833h430" stroke="#f0edf0"/>';
  items.forEach(function (it) {
    if (it[0] === 'plus') {
      out += '<circle cx="215" cy="856" r="24" fill="' + ORANGE + '"/>' + ic('plus', 203, 844, 24, '#fff');
      return;
    }
    const isOn = active === it[0];
    const col = isOn ? ORANGE : '#646c80';
    out += ic(it[3], it[2] - 11, 840, 22, col, isOn && it[3] === 'home' ? col : 'none');
    out += tx(it[2], 876, it[1], 9, col, isOn ? 700 : 500, 'middle');
  });
  out += '<rect x="151" y="890" width="128" height="4" rx="2" fill="#28282b"/>';
  return out;
}

function homeScreen() {
  let s = '';
  s += tx(24, 67, 'gelsene', 27, INK, 800, 'start', 'letter-spacing="-1.5"');
  s += ic('bell', 333, 47, 27, INK) + '<circle cx="355" cy="49" r="4" fill="' + ORANGE + '"/>';
  s += avatar(389, 59, 20, 'warm', '#f2e5dd');
  s += rt(24, 86, 338, 45, 23, FIELD) + ic('search', 37, 96, 22, INK) + tx(68, 114, 'Etkinlik, mekan, topluluk ara...', 11, '#797580', 500);
  s += rt(371, 86, 39, 45, 22, FIELD) + ic('filter', 379, 97, 22, INK);
  const cats = [['Etkinlik','ticket'],['Restoran','fork'],['Kampanya','tag'],['Topluluk','users'],['Taksi','taxi']];
  cats.forEach(function (c, i) { s += category(24 + i * 78, 145, c[0], c[1], i === 0); });
  s += sectionTitle(236, 'Öne Çıkan Etkinlik');
  s += summitArt(24, 251, 382, 189, 'home');
  s += rt(36, 263, 46, 48, 12, '#fff') + tx(59, 284, '11', 17, INK, 800, 'middle') + tx(59, 300, 'Mayıs', 9, INK, 600, 'middle');
  s += ic('heart', 363, 263, 25, '#fff');
  s += tx(42, 369, "Mıı'26 Nexus Summıt", 17, '#fff', 800) + ic('pin', 41, 381, 16, '#fff') + tx(63, 395, 'Bandırma 17 Eylül Üniversitesi', 9, '#fff', 500) + ic('clock', 272, 381, 16, '#fff') + tx(291, 395, '13.00', 10, '#fff', 500);
  s += rt(40, 409, 72, 23, 13, 'rgba(90,44,40,.78)') + tx(76, 425, 'Zirve', 9, '#fff', 600, 'middle') + rt(119, 409, 93, 23, 13, 'rgba(90,44,40,.78)') + tx(165, 425, 'Teknoloji', 9, '#fff', 600, 'middle');
  s += rt(289, 408, 105, 25, 13, ORANGE) + tx(341, 424, 'Detayları Gör  →', 9, '#fff', 700, 'middle');
  s += sectionTitle(473, 'Sosyalleşme ilanları');
  const cards = [
    [24,'Konser arkadaşı','arıyorum ♫','Zeynep · 2 saat önce','female'],
    [153,'Kadıköy’de kahve','ve sohbet?','Mert · 4 saat önce','male'],
    [282,'Fotoğraf turu','için ekip arıyorum','Elif · 6 saat önce','warm']
  ];
  cards.forEach(function (c, i) {
    s += rt(c[0], 490, 120, 126, 18, i === 1 ? '#f5f5f7' : '#fff3ee');
    s += avatar(c[0] + 28, 522, 22, c[4], i === 1 ? '#dce7e7' : '#eadfd8');
    s += ic('heart', c[0] + 88, 501, 19, '#647086');
    s += tx(c[0] + 12, 566, c[1], 11, INK, 700) + tx(c[0] + 12, 582, c[2], 10, INK, 600);
    s += tx(c[0] + 12, 603, c[3], 8.5, '#85818a', 500);
  });
  s += sectionTitle(648, 'Yakındaki mekanlar');
  const venues = [
    ['Münferit Coffee','4.8 (320)','200 m · Kafe','cafe'],
    ['Boca Restoran','4.6 (284)','350 m · Restoran','food'],
    ['Blind İstanbul','4.5 (981)','450 m · Bar','bar']
  ];
  venues.forEach(function (v, i) {
    const x = 24 + i * 130;
    s += rt(x, 663, 120, 154, 14, '#fff', 'stroke="#eee9e6"');
    if (v[3] === 'cafe') s += '<g><rect x="' + x + '" y="663" width="120" height="77" rx="14" fill="url(#cafe)"/><path d="M' + (x+12) + ' 671v61m31-61v61m31-61v61m31-61v61" stroke="#f4e5cc" stroke-width="5"/><path d="M' + x + ' 699h120" stroke="#563f33" stroke-width="4"/><circle cx="' + (x+93) + '" cy="692" r="14" fill="#52614a"/><path d="M' + (x+91) + ' 708v22m-10-8h20" stroke="#e9d1a9" stroke-width="4"/></g>';
    if (v[3] === 'food') s += '<g><rect x="' + x + '" y="663" width="120" height="77" rx="14" fill="url(#food)"/><ellipse cx="' + (x+61) + '" cy="703" rx="48" ry="29" fill="#fff4dc"/><ellipse cx="' + (x+61) + '" cy="701" rx="39" ry="22" fill="#a83e22"/><path d="M' + (x+31) + ' 700q15-23 28-3t30-4M' + (x+40) + ' 708q15-13 32 1" fill="none" stroke="#f4bd62" stroke-width="7" stroke-linecap="round"/><circle cx="' + (x+69) + '" cy="695" r="5" fill="#587643"/><circle cx="' + (x+48) + '" cy="706" r="4" fill="#73904b"/></g>';
    if (v[3] === 'bar') s += '<g><rect x="' + x + '" y="663" width="120" height="77" rx="14" fill="url(#bar)"/><path d="M' + (x+19) + ' 663v77m81-77v77M' + (x+39) + ' 663v77m40-77v77" stroke="#ff3e78" stroke-width="3" opacity=".75"/><path d="M' + (x+17) + ' 664h5m75 0h5" stroke="#fff" stroke-width="8" filter="url(#soft)"/><circle cx="' + (x+61) + '" cy="705" r="7" fill="#16141f"/><path d="M' + (x+61) + ' 712v21m-12 5 12-21 12 21" fill="none" stroke="#121119" stroke-width="6"/></g>';
    s += ic('heart', x + 91, 671, 20, '#fff');
    s += tx(x + 10, 758, v[0], 10, INK, 700);
    s += ic('star', x + 10, 764, 12, '#f4b61d', '#f4b61d') + tx(x + 29, 778, v[1], 9, '#646271', 600);
    s += tx(x + 10, 800, v[2], 9, '#85818a', 500);
  });
  s += bottomNav('home');
  return root(s);
}

function searchScreen() {
  let s = '';
  s += ic('chevron', 22, 48, 24, INK) + tx(215, 68, 'Ara', 22, INK, 800, 'middle');
  s += rt(24, 83, 338, 48, 23, FIELD) + ic('search', 38, 96, 22, INK) + tx(69, 113, 'Etkinlik, mekan, topluluk ara...', 11, '#797580', 500) + rt(371, 83, 39, 48, 22, FIELD) + ic('filter', 379, 96, 22, INK);
  const filters = [['Tümü',true],['Etkinlik',false],['Restoran',false],['Kampanya',false],['Topluluk',false]];
  filters.forEach(function (p, i) {
    const x = 24 + i * 78;
    s += rt(x, 148, 72, 35, 18, p[1] ? ORANGE : FIELD) + tx(x + 36, 170, p[0], 10, p[1] ? '#fff' : '#63606a', p[1] ? 700 : 500, 'middle');
  });
  s += tx(24, 220, 'Popüler Aramalar', 16, INK, 700) + tx(406, 220, 'Tümünü Gör  ›', 11, ORANGE, 700, 'end');
  const terms = [['Konser',24,235],['Kahve',129,235],['Söyleşi',234,235],['Atölye',339,235],['Sergi',24,278],['Kampanya',129,278],['Bar',234,278],['Topluluk',339,278]];
  terms.forEach(function (t) { s += rt(t[1], t[2], 92, 34, 18, FIELD) + ic('search', t[1] + 8, t[2] + 7, 18, '#606674') + tx(t[1] + 32, t[2] + 22, t[0], 9, '#606674', 600); });
  s += tx(24, 353, 'Kategorilere Göre Keşfet', 16, INK, 700);
  const grid = [['Etkinlikler','ticket'],['Restoranlar','fork'],['Kampanyalar','tag'],['Topluluklar','users'],['Mekanlar','pin'],['Taksi','taxi']];
  grid.forEach(function (g, i) {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 24 + col * 130, y = 371 + row * 95;
    s += rt(x, y, 120, 83, 14, PALE) + ic(g[1], x + 49, y + 12, 25, i === 0 ? ORANGE : INK) + tx(x + 60, y + 66, g[0], 10, INK, 600, 'middle');
  });
  s += tx(24, 584, 'Yakınındaki Etkinlikler', 15, INK, 700) + tx(406, 584, 'Tümünü Gör  ›', 11, ORANGE, 700, 'end');
  const ev = [
    [24,"Mıı'26 Nexus Summıt",'Bandırma 17 Eylül Üniversitesi','11','Zirve','Teknoloji','Mayıs'],
    [225,'Alternatif Sahne','Kadıköy, İstanbul','25','Konser','Alternatif']
  ];
  ev.forEach(function (e, i) {
    const x = e[0];
    s += rt(x, 599, 188, 219, 15, '#fff', 'stroke="#eee9e6"');
    if (i === 0) s += summitArt(x, 599, 188, 96, 'search');
    else s += '<g><rect x="' + x + '" y="599" width="188" height="96" rx="15" fill="#28344b"/><path d="M' + x + ' 655q30-60 60 0t60 0t68-5v45H' + x + 'z" fill="#181d29"/><circle cx="' + (x+136) + '" cy="620" r="14" fill="#e6e9ee"/><path d="M' + (x+38) + ' 624v42m30-55v55m30-48v49" stroke="#bcc6d2" stroke-width="2" opacity=".7"/><path d="M' + x + ' 599h188v96H' + x + 'z" fill="url(#darken)"/></g>';
    s += rt(x + 9, 607, 42, 43, 11, '#fff') + tx(x + 30, 625, e[3], 16, INK, 800, 'middle') + tx(x + 30, 641, e[6] || 'May', 7, INK, 600, 'middle') + ic('heart', x + 153, 607, 22, '#fff');
    s += tx(x + 11, 722, e[1], 12, INK, 700) + ic('pin', x + 9, 733, 15, '#747d91') + tx(x + 29, 747, e[2], i === 0 ? 8 : 10, '#7a7e8b', 500);
    s += rt(x + 10, 765, 61, 25, 13, '#ffe7df') + tx(x + 40, 782, e[4], 9, '#6d3930', 600, 'middle') + rt(x + 78, 765, 91, 25, 13, '#ffe7df') + tx(x + 123, 782, e[5], 9, '#6d3930', 600, 'middle');
  });
  s += bottomNav('search');
  return root(s);
}

function createScreen() {
  let s = '';
  s += ic('chevron', 22, 48, 24, INK) + tx(215, 68, 'Etkinlik Ekle', 20, INK, 800, 'middle');
  s += rt(24, 83, 382, 106, 16, PALE, 'stroke="#f0cab8" stroke-dasharray="4 4"') + ic('image', 51, 112, 27, ORANGE) + '<circle cx="77" cy="137" r="8" fill="' + ORANGE + '"/>' + ic('plus', 70, 130, 14, '#fff');
  s += tx(92, 125, 'Etkinlik görseli ekle', 13, INK, 700) + tx(92, 146, 'JPG, PNG (Maks. 5 MB)', 10, '#85818a', 500);
  s += '<rect x="275" y="101" width="84" height="62" rx="9" fill="#f5b28c" transform="rotate(-12 275 101)"/><path d="M280 139q24-39 50-1 17-30 34-5v23h-83z" fill="#524357" transform="rotate(-12 280 139)"/><circle cx="320" cy="116" r="8" fill="#ffe2ad"/>';
  function field(label, y, hint, h) {
    s += tx(24, y, label, 12, INK, 700);
    s += rt(24, y + 11, 382, h || 43, 13, FIELD) + tx(39, y + 38, hint, 11, '#96929d', 500);
  }
  field('Etkinlik başlığı *', 205, 'Örn. Rooftop Sunset Party');
  s += tx(24, 286, 'Açıklama *', 12, INK, 700) + rt(24, 297, 382, 62, 14, FIELD) + tx(39, 322, 'Etkinlik hakkında detaylı bilgi yazın...', 10, '#96929d', 500) + tx(390, 350, '0/500', 9, '#88838b', 500, 'end');
  s += tx(24, 387, 'Kategori *', 12, INK, 700) + tx(406, 387, 'Tümünü Gör  ›', 10, ORANGE, 700, 'end');
  const types = [['Konser','music'],['Söyleşi','mic'],['Atölye','palette'],['Spor','ball'],['Gezi','map'],['Diğer','dots']];
  types.forEach(function (t, i) {
    const x = 24 + i * 65;
    s += rt(x, 398, 59, 61, 13, i === 0 ? ORANGE : PALE) + ic(t[1], x + 18, 405, 22, i === 0 ? '#fff' : INK) + tx(x + 29, 448, t[0], 9, i === 0 ? '#fff' : INK, 500, 'middle');
  });
  s += tx(24, 488, 'Tarih ve saat *', 12, INK, 700);
  s += rt(24, 499, 185, 37, 13, FIELD) + ic('calendar', 37, 507, 20, INK) + tx(66, 524, 'Tarih seçin', 10, '#96929d', 500) + ic('chevron', 181, 507, 18, INK);
  s += rt(221, 499, 185, 37, 13, FIELD) + ic('clock', 234, 507, 20, INK) + tx(263, 524, 'Saat seçin', 10, '#96929d', 500) + ic('chevron', 378, 507, 18, INK);
  s += tx(24, 565, 'Konum *', 12, INK, 700) + rt(24, 576, 330, 37, 13, FIELD) + ic('pin', 37, 584, 20, INK) + tx(66, 601, 'Etkinlik konumunu seçin', 10, '#96929d', 500) + rt(364, 576, 42, 37, 14, PALE) + ic('pin', 374, 584, 21, ORANGE);
  s += tx(24, 638, 'Düzenleyen topluluk / organizasyon', 12, INK, 700) + rt(24, 649, 382, 37, 13, FIELD) + ic('users', 37, 657, 20, INK) + tx(67, 674, 'Topluluk veya organizasyon seçin', 10, '#96929d', 500) + ic('chevron', 378, 657, 18, INK);
  s += tx(24, 711, 'Ek Bilgiler', 12, INK, 700) + tx(96, 711, '(Opsiyonel)', 10, '#8c8790', 500);
  const extras = [['+ Katılım limiti',24,92],['+ Ücret bilgisi',121,88],['+ Yaş sınırı',214,73],['+ Etiketler',292,83]];
  extras.forEach(function (p) { s += rt(p[1], 721, p[2], 25, 13, PALE) + tx(p[1] + p[2]/2, 738, p[0], 9, ORANGE, 600, 'middle'); });
  s += rt(24, 758, 382, 42, 14, ORANGE) + tx(215, 785, 'Etkinliği Yayınla', 12, '#fff', 700, 'middle');
  s += bottomNav('create');
  return root(s);
}

function messagesScreen() {
  let s = '';
  s += tx(24, 73, 'Mesajlar', 27, INK, 800, 'start', 'letter-spacing="-1.3"') + '<circle cx="394" cy="61" r="17" fill="none" stroke="' + INK + '" stroke-width="1.8"/>' + ic('plus', 382, 49, 24, INK);
  s += rt(24, 91, 382, 46, 23, FIELD) + ic('search', 37, 102, 22, INK) + tx(68, 121, 'Kişi veya sohbet ara...', 11, '#85818a', 500);
  const tabs = [['Tümü',true],['Okunmamış',false],['Etkinlik',false],['Topluluk',false]];
  tabs.forEach(function (t, i) { const x = 24 + i * 96; s += rt(x, 151, 88, 35, 18, t[1] ? ORANGE : FIELD) + tx(x + 44, 173, t[0], 9, t[1] ? '#fff' : '#686570', t[1] ? 700 : 500, 'middle'); });
  const rows = [
    ['Zeynep Demir','Bugün konsere gidiyor musun?','12:24','2','female'],
    ['Mert Kaya','Kadıköy’deki kafeye gelebilirim.','11:46','1','male'],
    ['Rooftop Party Ekibi','Elif: Saat 20.00’da buluşuyoruz! 🎉','10:32','3','group'],
    ['Elif Yılmaz','Tamamdır, görüşürüz 😊','Dün','','warm'],
    ['Üniversite Fotoğraf Topluluğu','Yeni etkinlik duyuruldu! 📸','Dün','','community'],
    ['Ahmet Arslan','Teşekkür ederim, süper olur.','Sal','','male'],
    ['Bandırma Etkinlikleri','Bu hafta sonu 3 yeni etkinlik eklendi.','Sal','','team'],
    ['Ceren Şahin','Fotoğraf turuna katılıyor musun?','Pzt','','female'],
    ['Oyun Grubu','Mert: Bu akşam buluşalım mı?','Pzt','','group']
  ];
  rows.forEach(function (r, i) {
    const y = 207 + i * 71;
    if (y > 823) return;
    if (r[4] === 'group') {
      s += '<circle cx="64" cy="' + (y+25) + '" r="23" fill="#f0e7e2"/>' + ic('users', 47, y + 8, 34, INK);
    } else if (r[4] === 'community') {
      s += '<circle cx="64" cy="' + (y+25) + '" r="23" fill="#f3f3f7"/>' + ic('users', 47, y + 8, 34, INK);
    } else if (r[4] === 'team') {
      s += '<circle cx="64" cy="' + (y+25) + '" r="23" fill="' + ORANGE + '"/>' + ic('users', 47, y + 8, 34, '#fff');
    } else {
      s += avatar(64, y + 25, 23, r[4], r[4] === 'male' ? '#dce7e7' : '#eadfd8');
    }
    if (i < 4) s += '<circle cx="82" cy="' + (y+44) + '" r="5" fill="' + ORANGE + '"/>';
    s += tx(105, y + 20, r[0], 13, INK, 700) + tx(105, y + 43, r[1], 10, '#77737d', 500) + tx(403, y + 18, r[2], 9, '#7c7882', 500, 'end');
    if (r[3]) s += '<circle cx="390" cy="' + (y+40) + '" r="11" fill="' + ORANGE + '"/>' + tx(390, y + 44, r[3], 10, '#fff', 700, 'middle');
    s += '<path d="M105 ' + (y+61) + 'H406" stroke="#eeeaf0"/>';
  });
  s += bottomNav('messages');
  return root(s);
}

function settingRow(y, name, iconName) {
  return rt(24, y, 382, 47, 13, FIELD) + ic(iconName, 38, y + 11, 24, INK) + tx(77, y + 29, name, 12, INK, 600) + ic('chevron', 375, y + 12, 20, INK);
}

function settingsScreen() {
  let s = '';
  s += ic('chevron', 22, 47, 24, INK) + tx(215, 69, 'Ayarlar', 22, INK, 800, 'middle');
  s += rt(24, 86, 382, 172, 18, '#f7f6f9') + avatar(215, 156, 49, 'warm', '#e6e5e9') + '<circle cx="252" cy="190" r="17" fill="' + ORANGE + '"/>' + ic('camera', 241, 179, 22, '#fff');
  s += tx(215, 225, 'Zeynep Demir', 18, INK, 800, 'middle') + tx(215, 245, '@zeynepdemir', 11, '#85818a', 500, 'middle');
  s += settingRow(276, 'Hesap Bilgileri', 'user');
  s += settingRow(331, 'Profil Düzenle', 'pencil');
  s += settingRow(386, 'İlgi Alanları', 'heart');
  s += settingRow(441, 'Konum Tercihleri', 'pin');
  s += settingRow(507, 'Bildirimler', 'bell');
  s += settingRow(562, 'Gizlilik ve Güvenlik', 'lock');
  s += settingRow(617, 'Dil', 'globe');
  s += settingRow(683, 'Yardım ve Destek', 'help');
  s += settingRow(738, 'Hakkında', 'info');
  s += rt(24, 790, 382, 40, 20, '#fff7f5', 'stroke="#ee6d70"') + ic('logout', 126, 798, 23, '#e35151') + tx(215, 816, 'Çıkış Yap', 14, '#e35151', 700, 'middle');
  s += bottomNav('settings');
  return root(s);
}

export const screenFactories = {
  home: homeScreen,
  search: searchScreen,
  create: createScreen,
  messages: messagesScreen,
  settings: settingsScreen
};
