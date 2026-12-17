// Deny Everything: The Cat on the Keyboard.
//
// One 1024x1024 frame, drawn pixel by pixel in pure Node (own PNG
// encoder over node:zlib, no assets, no fonts, no randomness): a big
// orange tabby caught sitting on the keyboard, one paw still planted
// on the keys, the other raised in a "wasn't me" wave, wide innocent
// eyes looking anywhere but at you, and the gibberish it just typed
// glowing on the monitor behind it.  Composition is a close-up so the
// face, the paw and the screen read at thumbnail size.

import * as fs from 'node:fs';
import * as path from 'node:path';
import { deflateSync } from 'node:zlib';

const SIZE = 1024;
type Colour = readonly [number, number, number];
const canvas = new Uint8Array(SIZE * SIZE * 3);

const C = {
  wallTop: [23, 63, 74] as Colour,
  wallBottom: [13, 38, 48] as Colour,
  glow: [46, 110, 108] as Colour,
  desk: [122, 82, 52] as Colour,
  deskDark: [96, 62, 38] as Colour,
  ink: [38, 30, 26] as Colour,
  bezel: [30, 34, 42] as Colour,
  screen: [191, 239, 224] as Colour,
  screenDim: [158, 219, 198] as Colour,
  gibberish: [18, 74, 72] as Colour,
  cat: [242, 166, 90] as Colour,
  catDeep: [219, 128, 58] as Colour,
  catStripe: [196, 102, 42] as Colour,
  cream: [255, 240, 214] as Colour,
  pink: [244, 143, 160] as Colour,
  pinkDeep: [222, 102, 128] as Colour,
  white: [255, 255, 255] as Colour,
  eyeGreen: [64, 160, 110] as Colour,
  blush: [248, 170, 150] as Colour,
  board: [44, 48, 60] as Colour,
  boardEdge: [30, 33, 44] as Colour,
  key: [238, 234, 222] as Colour,
  keyShade: [206, 200, 184] as Colour,
  keyRed: [226, 72, 72] as Colour,
  keyTeal: [86, 184, 172] as Colour,
  sweat: [140, 216, 248] as Colour,
  spark: [255, 214, 92] as Colour,
};

function plot(x: number, y: number, colour: Colour): void {
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
  const o = (y * SIZE + x) * 3;
  canvas[o] = colour[0];
  canvas[o + 1] = colour[1];
  canvas[o + 2] = colour[2];
}

function blend(x: number, y: number, colour: Colour, alpha: number): void {
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
  const o = (y * SIZE + x) * 3;
  canvas[o] = Math.round(canvas[o] * (1 - alpha) + colour[0] * alpha);
  canvas[o + 1] = Math.round(canvas[o + 1] * (1 - alpha) + colour[1] * alpha);
  canvas[o + 2] = Math.round(canvas[o + 2] * (1 - alpha) + colour[2] * alpha);
}

function ellipse(cx: number, cy: number, rx: number, ry: number, colour: Colour): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) plot(x, y, colour);
    }
  }
}

function ellipseOutline(
  cx: number, cy: number, rx: number, ry: number, width: number, colour: Colour,
  from = 0, to = Math.PI * 2,
): void {
  const steps = Math.max(64, Math.floor((rx + ry) * 3));
  for (let i = 0; i <= steps; i++) {
    const t = from + ((to - from) * i) / steps;
    const x = cx + Math.cos(t) * rx;
    const y = cy + Math.sin(t) * ry;
    ellipse(x, y, width / 2, width / 2, colour);
  }
}

function roundRect(x: number, y: number, w: number, h: number, r: number, colour: Colour): void {
  for (let py = Math.floor(y); py < y + h; py++) {
    for (let px = Math.floor(x); px < x + w; px++) {
      const qx = Math.max(x + r - px, 0, px - (x + w - r - 1));
      const qy = Math.max(y + r - py, 0, py - (y + h - r - 1));
      if (qx * qx + qy * qy <= r * r) plot(px, py, colour);
    }
  }
}

function polygon(points: readonly (readonly [number, number])[], colour: Colour): void {
  const ys = points.map((p) => p[1]);
  const yMin = Math.floor(Math.min(...ys));
  const yMax = Math.ceil(Math.max(...ys));
  for (let y = yMin; y <= yMax; y++) {
    const nodes: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[(i + 1) % points.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
        nodes.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
      }
    }
    nodes.sort((a, b) => a - b);
    for (let i = 0; i + 1 < nodes.length; i += 2) {
      for (let x = Math.ceil(nodes[i]); x <= nodes[i + 1]; x++) plot(x, y, colour);
    }
  }
}

function thickLine(
  x1: number, y1: number, x2: number, y2: number, width: number, colour: Colour,
): void {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(2, Math.ceil(length * 2));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    ellipse(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, width / 2, width / 2, colour);
  }
}

function curve(
  points: readonly (readonly [number, number])[], width: number, colour: Colour,
): void {
  for (let i = 0; i + 1 < points.length; i++) {
    thickLine(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1], width, colour);
  }
}

// Tiny 5x7 bitmap font, just enough for keyboard-mash gibberish.
const FONT: Record<string, string[]> = {
  a: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  b: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  c: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  d: ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
  e: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  f: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  g: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  h: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  i: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  j: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  k: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  l: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  m: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  n: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  o: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  p: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  r: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  s: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  t: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  u: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  v: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  w: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  x: ['10001', '01010', '00100', '00100', '00100', '01010', '10001'],
  y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  ';': ['00100', '00100', '00000', '00000', '00100', '00100', '01000'],
  ',': ['00000', '00000', '00000', '00000', '00100', '00100', '01000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '00110', '00110'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

function text(str: string, x: number, y: number, scale: number, colour: Colour): void {
  let cx = x;
  for (const ch of str.toLowerCase()) {
    const glyph = FONT[ch] ?? FONT['?'];
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyph[row][col] === '1') {
          for (let dy = 0; dy < scale; dy++) {
            for (let dx = 0; dx < scale; dx++) plot(cx + col * scale + dx, y + row * scale + dy, colour);
          }
        }
      }
    }
    cx += 6 * scale;
  }
}

// ---------------------------------------------------------------- scene

// Wall: vertical gradient with a soft pool of screen-glow.
for (let y = 0; y < SIZE; y++) {
  const t = y / SIZE;
  const colour: Colour = [
    Math.round(C.wallTop[0] + (C.wallBottom[0] - C.wallTop[0]) * t),
    Math.round(C.wallTop[1] + (C.wallBottom[1] - C.wallTop[1]) * t),
    Math.round(C.wallTop[2] + (C.wallBottom[2] - C.wallTop[2]) * t),
  ];
  for (let x = 0; x < SIZE; x++) plot(x, y, colour);
}
for (let y = 0; y < 760; y++) {
  for (let x = 380; x < SIZE; x++) {
    const d = Math.hypot(x - 780, y - 270) / 520;
    if (d < 1) blend(x, y, C.glow, 0.35 * (1 - d));
  }
}

// Monitor, top right, glowing with the evidence.
roundRect(548, 44, 452, 442, 26, C.ink);
roundRect(556, 52, 436, 426, 22, C.bezel);
roundRect(578, 74, 392, 356, 12, C.screen);
roundRect(578, 74, 392, 54, 12, C.screenDim);
ellipse(612, 101, 13, 13, C.keyRed);
ellipse(652, 101, 13, 13, C.spark);
ellipse(692, 101, 13, 13, C.keyTeal);
text('asdfghjkl;', 614, 150, 5, C.gibberish);
text('qwertyuiop', 614, 205, 5, C.gibberish);
text('zxcvbnm,,,', 614, 260, 5, C.gibberish);
text('lkjhgfdsa;', 614, 315, 5, C.gibberish);
text(';;;;;;', 614, 372, 6, C.pinkDeep);
roundRect(806, 386, 16, 34, 3, C.gibberish); // blinking cursor block
polygon([[742, 486], [818, 486], [846, 566], [714, 566]], C.bezel);
roundRect(668, 560, 224, 26, 10, C.ink);

// Desk.
polygon([[0, 700], [1024, 700], [1024, 1024], [0, 1024]], C.desk);
polygon([[0, 700], [1024, 700], [1024, 736], [0, 736]], C.deskDark);

// Body: a round loaf planted squarely where the keyboard lives.
ellipse(368, 782, 318, 272, C.ink);
ellipse(368, 772, 304, 260, C.cat);
ellipse(368, 842, 196, 178, C.cream); // chest bib
for (const sx of [150, 196, 540, 586]) {
  thickLine(sx, 640, sx + (sx < 368 ? -18 : 18), 720, 20, C.catStripe);
}

// Ears, one slightly folded in embarrassment.
polygon([[168, 330], [196, 96], [368, 212]], C.ink);
polygon([[186, 312], [210, 132], [344, 222]], C.cat);
polygon([[216, 286], [232, 176], [316, 232]], C.pink);
polygon([[568, 330], [540, 96], [368, 212]], C.ink);
polygon([[550, 312], [526, 132], [392, 222]], C.cat);
polygon([[520, 286], [504, 176], [420, 232]], C.pink);

// Head: the whole gag lives here.
ellipse(368, 428, 264, 238, C.ink);
ellipse(368, 418, 252, 226, C.cat);
// Forehead tabby stripes.
for (const [sx, tilt] of [[292, -14], [368, 0], [444, 14]] as const) {
  thickLine(sx, 206, sx + tilt, 282, 22, C.catStripe);
}
thickLine(140, 420, 212, 436, 18, C.catStripe);
thickLine(596, 420, 524, 436, 18, C.catStripe);
// Cream muzzle.
ellipse(368, 540, 158, 104, C.cream);
ellipse(282, 512, 88, 66, C.cream);
ellipse(454, 512, 88, 66, C.cream);
// Blush.
ellipse(196, 528, 52, 30, C.blush);
ellipse(540, 528, 52, 30, C.blush);

// Wide innocent eyes, pupils slid up and away: "who, me?"
for (const ex of [262, 474]) {
  ellipse(ex, 410, 72, 84, C.ink);
  ellipse(ex, 408, 64, 76, C.white);
  ellipse(ex + 26, 378, 34, 42, C.eyeGreen);
  ellipse(ex + 28, 376, 19, 30, C.ink);
  ellipse(ex + 18, 356, 11, 11, C.white);
  ellipse(ex + 38, 392, 6, 6, C.white);
}
// Raised, pleading brows.
curve([[196, 306], [252, 282], [322, 298]], 15, C.ink);
curve([[414, 298], [484, 282], [540, 306]], 15, C.ink);

// Tiny pink nose and a small round "o" of denial.
polygon([[340, 500], [396, 500], [368, 532]], C.pinkDeep);
ellipse(368, 592, 30, 38, C.ink);
ellipse(368, 596, 19, 27, [146, 62, 72]);
ellipse(368, 612, 13, 10, C.pink);
// Whiskers, splayed.
for (const [x1, y1, x2, y2] of [
  [250, 520, 96, 488], [252, 552, 100, 556], [258, 582, 126, 622],
  [486, 520, 640, 488], [484, 552, 636, 556], [478, 582, 610, 622],
] as const) {
  thickLine(x1, y1, x2, y2, 7, C.white);
}
// One guilty sweat drop, flying off the left ear.
polygon([[112, 238], [88, 298], [136, 298]], C.sweat);
ellipse(112, 304, 25, 25, C.sweat);
ellipse(103, 295, 7, 11, C.white);

// Raised left paw: the universal "wasn't me" wave, with motion arcs.
ellipseOutline(132, 560, 88, 88, 11, C.spark, Math.PI * 0.65, Math.PI * 1.45);
ellipseOutline(132, 560, 120, 120, 11, C.spark, Math.PI * 0.7, Math.PI * 1.4);
thickLine(204, 700, 146, 592, 92, C.ink);
thickLine(204, 700, 146, 592, 76, C.cat);
ellipse(130, 548, 66, 76, C.ink);
ellipse(130, 544, 57, 67, C.cat);
ellipse(130, 562, 30, 26, C.pink);
for (const [tx, ty] of [[88, 502], [122, 486], [158, 492], [182, 516]] as const) {
  ellipse(tx, ty, 15, 19, C.pink);
}

// Keyboard in the foreground, cat sitting on it.
polygon([[96, 748], [928, 748], [1006, 1016], [18, 1016]], C.ink);
polygon([[106, 758], [918, 758], [990, 1004], [34, 1004]], C.board);
const keyRows: readonly (readonly [number, number, number])[] = [
  // y, key height, inset at this depth
  [782, 44, 128],
  [840, 48, 112],
  [902, 52, 94],
];
for (const [ky, kh, inset] of keyRows) {
  const cols = 11;
  const span = 1024 - inset * 2;
  const kw = span / cols;
  for (let i = 0; i < cols; i++) {
    const kx = inset + i * kw + 5;
    roundRect(kx, ky + 5, kw - 10, kh, 9, C.keyShade);
    roundRect(kx, ky, kw - 10, kh, 9, C.key);
    ellipse(kx + (kw - 10) / 2, ky + kh / 2, 6, 6, C.boardEdge);
  }
}
// Bottom row: wide space bar the cat is also, technically, pressing.
roundRect(120, 966, 150, 40, 10, C.keyShade);
roundRect(120, 961, 150, 40, 10, C.keyTeal);
roundRect(292, 966, 440, 40, 10, C.keyShade);
roundRect(292, 961, 440, 40, 10, C.key);
roundRect(754, 966, 150, 40, 10, C.keyShade);
roundRect(754, 961, 150, 40, 10, C.key);
// The one red key, peeking out from under the paw, held down.
roundRect(548, 845, 66, 48, 9, C.pinkDeep);
roundRect(548, 852, 66, 48, 9, C.keyRed);

// Tail flicking up beside the right edge of the board.
curve([[918, 1010], [962, 940], [968, 862]], 52, C.ink);
curve([[918, 1010], [962, 940], [968, 862]], 40, C.cat);
thickLine(946, 946, 982, 930, 14, C.catStripe);
ellipse(968, 856, 26, 26, C.cream);

// Right foreleg reaching down, paw planted flat on the keys.
thickLine(520, 700, 656, 824, 104, C.ink);
thickLine(520, 700, 656, 824, 88, C.cat);
thickLine(560, 730, 596, 786, 18, C.catStripe);
ellipse(688, 862, 112, 74, C.ink);
ellipse(688, 854, 102, 66, C.cat);
ellipse(688, 884, 58, 34, C.cream);
// Toes splayed over the keys, pink pads showing.
for (const [tx, ty] of [[606, 838], [656, 820], [712, 818], [764, 834]] as const) {
  ellipse(tx, ty, 30, 34, C.ink);
  ellipse(tx, ty - 3, 24, 28, C.cat);
  ellipse(tx, ty + 8, 13, 11, C.pink);
}
// Little impact sparks where the paw meets the board.
for (const [sx, sy, ex, ey] of [
  [578, 906, 540, 934], [802, 902, 840, 928], [816, 816, 854, 792],
] as const) {
  thickLine(sx, sy, ex, ey, 10, C.spark);
}

// ------------------------------------------------------------------ PNG

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function encodePng(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(SIZE, 0);
  ihdr.writeUInt32BE(SIZE, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  const raw = Buffer.alloc(SIZE * (1 + SIZE * 3));
  for (let y = 0; y < SIZE; y++) {
    raw[y * (1 + SIZE * 3)] = 0; // filter: none
    Buffer.from(canvas.buffer, y * SIZE * 3, SIZE * 3).copy(
      raw, y * (1 + SIZE * 3) + 1,
    );
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const png = encodePng();
const dest = process.env.OUTPUT_DIR ?? '/output';
fs.mkdirSync(dest, { recursive: true });
fs.writeFileSync(path.join(dest, 'entry.png'), png);
console.log(`wrote entry.png ${SIZE}x${SIZE} ${png.length} bytes`);
