// The World Today — Thursday, December 3, 2026.
// A program that draws the day's world news as a newspaper front page and
// writes it to /output/entry.png (1024x1024 PNG, standard library only).
// No network, no randomness, no clock: two runs write identical bytes.
//
// The picture is rendered pixel by pixel into an RGB buffer: a masthead, a
// lead story on the tanker mine strike in the Strait of Hormuz, a drawn
// illustration of the burning tanker, three columns of secondary stories
// (Kyiv, Israel, Nepal/India) and an "Also today" strip. All text is set
// with a small bitmap face defined in this file.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const W = 1024;
const H = 1024;

// ---- palette: newsprint, ink, one red accent, a restrained sea scene ----
const PAPER: [number, number, number] = [246, 241, 227];
const INK: [number, number, number] = [20, 18, 16];
const RED: [number, number, number] = [161, 27, 27];
const SKY: [number, number, number] = [214, 228, 238];
const SEA: [number, number, number] = [46, 90, 116];
const SEA_DARK: [number, number, number] = [32, 66, 88];
const SUN: [number, number, number] = [242, 208, 107];
const HULL: [number, number, number] = [28, 28, 34];
const CONTAINER_RED: [number, number, number] = [176, 62, 44];
const CONTAINER_BLUE: [number, number, number] = [52, 96, 140];
const CONTAINER_OCHRE: [number, number, number] = [198, 148, 52];
const FIRE: [number, number, number] = [232, 106, 28];
const FIRE_CORE: [number, number, number] = [245, 184, 29];
const SMOKE: [number, number, number] = [96, 96, 96];
const WHITE: [number, number, number] = [255, 255, 255];

type RGB = [number, number, number];
const buf = new Uint8Array(W * H * 3);

function px(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0];
  buf[i + 1] = c[1];
  buf[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) px(xx, yy, c);
}

function hline(x: number, y: number, w: number, c: RGB, thick = 1): void {
  fillRect(x, y, w, thick, c);
}

function vline(x: number, y: number, h: number, c: RGB, thick = 1): void {
  fillRect(x, y, thick, h, c);
}

function frame(x: number, y: number, w: number, h: number, c: RGB, thick = 2): void {
  fillRect(x, y, w, thick, c);
  fillRect(x, y + h - thick, w, thick, c);
  fillRect(x, y, thick, h, c);
  fillRect(x + w - thick, y, thick, h, c);
}

function line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    px(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r * r) px(x, y, c);
    }
  }
}

function spike(cx: number, cy: number, len: number, ang: number, c: RGB): void {
  const x1 = Math.round(cx + len * Math.cos(ang));
  const y1 = Math.round(cy + len * Math.sin(ang));
  line(cx, cy, x1, y1, c);
  line(cx + 1, cy, x1 + 1, y1, c);
}

// ---- a 5x7 bitmap face, drawn from scratch for this page ----
// Each glyph is 7 rows; each row is a 5-bit number, bit 4 = leftmost pixel.
const FONT: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 27, 17],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  '0': [14, 17, 19, 21, 25, 17, 14],
  '1': [4, 12, 4, 4, 4, 4, 14],
  '2': [14, 17, 1, 6, 8, 16, 31],
  '3': [31, 2, 4, 2, 1, 17, 14],
  '4': [2, 6, 10, 18, 31, 2, 2],
  '5': [31, 16, 30, 1, 1, 17, 14],
  '6': [14, 16, 30, 17, 17, 17, 14],
  '7': [31, 1, 2, 4, 8, 8, 8],
  '8': [14, 17, 17, 14, 17, 17, 14],
  '9': [14, 17, 17, 15, 1, 1, 14],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '.': [0, 0, 0, 0, 0, 12, 12],
  ',': [0, 0, 0, 0, 12, 4, 8],
  ':': [0, 12, 12, 0, 12, 12, 0],
  ';': [0, 12, 12, 0, 12, 4, 8],
  '-': [0, 0, 0, 14, 0, 0, 0],
  "'": [4, 4, 8, 0, 0, 0, 0],
  '(': [2, 4, 8, 8, 8, 4, 2],
  ')': [8, 4, 2, 2, 2, 4, 8],
  '&': [12, 18, 20, 8, 21, 18, 13],
  '%': [25, 26, 2, 4, 8, 11, 19],
  $: [4, 15, 20, 14, 5, 30, 4],
  '!': [4, 4, 4, 4, 4, 0, 4],
  '?': [14, 17, 1, 2, 4, 0, 4],
  '/': [1, 2, 2, 4, 8, 8, 16],
  '"': [10, 10, 10, 0, 0, 0, 0],
  '•': [0, 0, 12, 12, 12, 0, 0],
  '°': [12, 18, 18, 12, 0, 0, 0],
  '+': [0, 4, 4, 31, 4, 4, 0],
  '=': [0, 0, 31, 0, 31, 0, 0],
  '#': [10, 10, 31, 10, 31, 10, 10],
};

const ADV = 6; // glyph advance in font units (5 pixels + 1 gap)

function textWidth(s: string, scale: number): number {
  return s.length * ADV * scale - scale;
}

function drawText(s: string, x: number, y: number, scale: number, c: RGB): void {
  const up = s.toUpperCase();
  for (let ci = 0; ci < up.length; ci++) {
    const g = FONT[up[ci]!] ?? FONT[' ']!;
    const ox = x + ci * ADV * scale;
    for (let r = 0; r < 7; r++) {
      const row = g[r]!;
      for (let col = 0; col < 5; col++) {
        if ((row >> (4 - col)) & 1) fillRect(ox + col * scale, y + r * scale, scale, scale, c);
      }
    }
  }
}

function centerText(s: string, cx: number, y: number, scale: number, c: RGB): void {
  drawText(s, cx - Math.floor(textWidth(s, scale) / 2), y, scale, c);
}

// Greedy word wrap into lines no wider than maxW pixels at the given scale.
function wrap(s: string, maxW: number, scale: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const trial = cur === '' ? w : `${cur} ${w}`;
    if (textWidth(trial, scale) <= maxW) {
      cur = trial;
    } else {
      if (cur !== '') lines.push(cur);
      cur = w;
    }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}

function para(s: string, x: number, y: number, maxW: number, scale: number, c: RGB, leading: number): number {
  const lines = wrap(s, maxW, scale);
  for (let i = 0; i < lines.length; i++) drawText(lines[i]!, x, y + i * leading, scale, c);
  return y + lines.length * leading;
}

// ---- PNG encoding: raw scanlines, zlib deflate, CRC32, chunks ----
const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(data: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function encodePng(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(buf.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- the illustration: a tanker burning in the strait ----
function drawScene(x0: number, y0: number, x1: number, y1: number): void {
  const horizon = y0 + 78;
  fillRect(x0, y0, x1 - x0, horizon - y0, SKY); // sky
  fillRect(x0, horizon, x1 - x0, y1 - horizon, SEA); // sea
  hline(x0, horizon, x1 - x0, SEA_DARK, 2);
  // sun and clouds
  disc(886, y0 + 34, 24, SUN);
  fillRect(120, y0 + 22, 96, 12, WHITE);
  fillRect(140, y0 + 12, 56, 12, WHITE);
  fillRect(700, y0 + 52, 84, 10, WHITE);
  // gulls
  line(220, y0 + 30, 228, y0 + 24, INK);
  line(228, y0 + 24, 236, y0 + 30, INK);
  line(620, y0 + 26, 628, y0 + 20, INK);
  line(628, y0 + 20, 636, y0 + 26, INK);
  // tanker: hull, bow, containers, funnel
  const hullY = horizon + 22;
  fillRect(300, hullY, 400, 30, HULL);
  for (let i = 0; i < 30; i++) line(700 + i, hullY + 30 - i, 700 + i, hullY + 30, HULL);
  fillRect(330, hullY - 24, 60, 24, CONTAINER_RED);
  fillRect(396, hullY - 24, 60, 24, CONTAINER_BLUE);
  fillRect(462, hullY - 24, 60, 24, CONTAINER_OCHRE);
  fillRect(528, hullY - 24, 60, 24, CONTAINER_RED);
  fillRect(646, hullY - 44, 34, 44, HULL); // funnel
  fillRect(646, hullY - 44, 34, 8, WHITE);
  disc(664, hullY - 56, 9, SMOKE);
  disc(676, hullY - 70, 12, SMOKE);
  disc(692, hullY - 86, 15, SMOKE);
  // explosion above the mid-deck: a fireball with embers
  const ex = 520;
  const ey = hullY - 52;
  for (let k = 0; k < 10; k++) spike(ex, ey, 56, (k * Math.PI) / 5, FIRE);
  disc(ex, ey, 34, FIRE);
  disc(ex, ey, 21, FIRE_CORE);
  disc(ex, ey, 9, WHITE);
  disc(470, 360, 5, FIRE);
  disc(575, 365, 5, FIRE);
  disc(548, 342, 4, FIRE_CORE);
  // sea mine drifting ahead of the ship
  disc(800, horizon + 52, 10, INK);
  for (let k = 0; k < 8; k++) spike(800, horizon + 52, 18, (k * Math.PI) / 4, INK);
  disc(800, horizon + 52, 4, WHITE);
  // wave marks
  for (const [wx, wy, wl] of [
    [120, horizon + 18, 46],
    [220, horizon + 44, 60],
    [760, horizon + 24, 54],
    [860, horizon + 70, 62],
    [180, horizon + 72, 52],
  ] as const) {
    hline(wx, wy, wl, WHITE, 2);
  }
}

// ---- the page ----
function drawPage(): void {
  fillRect(0, 0, W, H, PAPER);
  const M = 36; // margin
  const X1 = W - M;

  // top strip
  drawText('NO. 337', M, 22, 2, INK);
  centerText('WORLD NEWS IN ONE PAGE', W / 2, 22, 2, INK);
  const price = 'PRICE $2.00';
  drawText(price, X1 - textWidth(price, 2), 22, 2, INK);
  hline(M, 44, X1 - M, INK, 2);
  hline(M, 49, X1 - M, INK, 1);

  // masthead
  centerText('THE WORLD TODAY', W / 2, 60, 9, INK);
  hline(M, 130, X1 - M, RED, 3);
  hline(M, 136, X1 - M, INK, 1);

  // dateline
  centerText('THURSDAY, DECEMBER 3, 2026', W / 2, 148, 2, INK);

  // kicker + lead headline
  centerText('IRAN WAR - STRAIT OF HORMUZ', W / 2, 178, 2, RED);
  centerText('TANKER HITS MINE IN', W / 2, 200, 5, INK);
  centerText('STRAIT OF HORMUZ', W / 2, 242, 5, INK);

  // deck
  const deck =
    "IRAN'S REVOLUTIONARY GUARD SAYS THE SHIP STRUCK A MINE ON AN UNAUTHORISED ROUTE OUT OF THE GULF - AS WASHINGTON WEIGHS ITS NEXT MOVE";
  para(deck, 82, 292, 860, 2, INK, 18);

  // illustration + caption
  frame(M, 332, X1 - M, 168, INK, 2);
  drawScene(M + 2, 334, X1 - 2, 498);
  para(
    "A TANKER BURNS IN THE STRAIT OF HORMUZ AFTER STRIKING A MINE, IRAN'S GUARD SAID. (ILLUSTRATION)",
    M,
    510,
    X1 - M,
    2,
    INK,
    18,
  );

  // lead story, two columns
  para(
    "THE REVOLUTIONARY GUARD'S NAVY SAID THE TANKER EXPLODED AND CAUGHT FIRE AFTER HITTING A SEA MINE WHILE TRYING TO LEAVE THE STRAIT BY WHAT TEHRAN CALLS AN UNAUTHORISED SOUTHERN ROUTE.",
    M,
    550,
    466,
    2,
    INK,
    18,
  );
  para(
    "THE GUARD SAID THE SHIP WAS LEAVING COVERTLY UNDER U.S. MILITARY AIRCRAFT. OIL PRICES JUMPED AS TRADERS WEIGHED THE RISK TO THE WATERWAY CARRYING A FIFTH OF THE WORLD'S OIL.",
    522,
    550,
    466,
    2,
    INK,
    18,
  );
  hline(M, 668, X1 - M, INK, 2);

  // three columns of secondary stories
  const cols = [
    {
      x: M,
      head: 'KYIV MALL HIT, FOUR DEAD',
      body: "A RUSSIAN STRIKE HIT A SHOPPING CENTRE IN KYIV'S OBOLON DISTRICT ON THURSDAY MORNING, KILLING AT LEAST FOUR PEOPLE, THE MAYOR SAID. BERLIN SUMMONED RUSSIA'S ENVOY AFTER ITS EMBASSY WAS DAMAGED.",
    },
    {
      x: 360,
      head: 'EISENKOT BACK ON TRACK',
      body: "ISRAEL'S PRIME MINISTER-ELECT GADI EISENKOT MOVED CLOSER TO UNSEATING BENJAMIN NETANYAHU AFTER ALLIED LAWMAKERS BROKE RANKS. DENMARK AND FRANCE SIGNED A NUCLEAR DETERRENCE PACT.",
    },
    {
      x: 684,
      head: 'NEPAL DECLARES 3,915 DEAD',
      body: "NEPAL DECLARED NEARLY 4,000 PEOPLE MISSING SINCE THE AUGUST FLOODS LEGALLY DEAD. INDIA'S UPPER HOUSE VOTED 177-65 TO EXPAND PARLIAMENT AND REDRAW ITS ELECTORAL MAP.",
    },
  ];
  for (const c of cols) {
    para(c.head, c.x, 682, 304, 3, INK, 27);
    para(c.body, c.x, 742, 304, 2, INK, 17);
  }
  hline(M, 896, X1 - M, INK, 2);

  // also today
  drawText('ALSO TODAY', M, 908, 2, RED);
  para(
    'NSA URGES POST-QUANTUM SWITCH; BITCOIN AT $52,000 - UK TO BAN RANSOM PAYMENTS. HUANG TO TESTIFY ON CHINA - EUROPA CLIPPER FLIES PAST EARTH. NOVEMBER HOTTEST ON RECORD - EPHSTEIN FILES CLEARED - BAD BUNNY TOPS WRAPPED.',
    M,
    930,
    X1 - M,
    2,
    INK,
    18,
  );
  hline(M, 990, X1 - M, INK, 1);
  centerText('THE WORLD TODAY - THURSDAY, DECEMBER 3, 2026 - ALL THE NEWS THAT FITS ON ONE PAGE', W / 2, 1000, 2, INK);
}

function main(): void {
  drawPage();
  const png = encodePng();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, 'entry.png');
  writeFileSync(outPath, png);
  if (png.length > 1048576) {
    console.error(`entry.png is ${png.length} bytes, over the 1 MiB cap`);
    process.exit(1);
  }
  console.log(`wrote ${outPath}: ${png.length} bytes, ${W}x${H} PNG`);
}

main();
