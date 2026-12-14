// Editorial cartoon, drawn pixel by pixel with no dependencies:
// a golden retriever sitting proudly in an exploded sofa cushion,
// denying everything. Writes entry.png (1024x1024) to the output dir.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const S = 1024;
const px = new Uint8Array(S * S * 4);

type Col = [number, number, number];
const CREAM: Col = [250, 243, 226];
const INK: Col = [43, 36, 32];
const TEAL: Col = [47, 111, 115];
const TEAL_D: Col = [35, 86, 90];
const TEAL_L: Col = [74, 140, 144];
const GOLD: Col = [232, 169, 78];
const GOLD_D: Col = [198, 132, 52];
const GOLD_L: Col = [247, 203, 125];
const FLUFF: Col = [255, 252, 244];
const FLUFF_S: Col = [232, 222, 200];
const PINK: Col = [238, 138, 150];

function set(x: number, y: number, c: Col) {
  if (x < 0 || y < 0 || x >= S || y >= S) return;
  const i = (y * S + x) * 4;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: Col) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) set(x, y, c);
    }
}
function outlinedEllipse(cx: number, cy: number, rx: number, ry: number, c: Col, w = 7) {
  ellipse(cx, cy, rx + w, ry + w, INK);
  ellipse(cx, cy, rx, ry, c);
}
function rrect(x: number, y: number, w: number, h: number, r: number, c: Col) {
  for (let j = y; j < y + h; j++)
    for (let i = x; i < x + w; i++) {
      const dx = Math.max(x + r - i, i - (x + w - r - 1), 0);
      const dy = Math.max(y + r - j, j - (y + h - r - 1), 0);
      if (dx * dx + dy * dy <= r * r) set(i, j, c);
    }
}
function outlinedRrect(x: number, y: number, w: number, h: number, r: number, c: Col, ow = 7) {
  rrect(x - ow, y - ow, w + ow * 2, h + ow * 2, r + ow, INK);
  rrect(x, y, w, h, r, c);
}
function poly(pts: [number, number][], c: Col) {
  const ys = pts.map(p => p[1]);
  for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y))
        xs.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2)
      for (let x = Math.ceil(xs[k]); x <= xs[k + 1]; x++) set(x, y, c);
  }
}
function seg(x1: number, y1: number, x2: number, y2: number, w: number, c: Col) {
  const minX = Math.floor(Math.min(x1, x2) - w), maxX = Math.ceil(Math.max(x1, x2) + w);
  const minY = Math.floor(Math.min(y1, y2) - w), maxY = Math.ceil(Math.max(y1, y2) + w);
  const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy;
  for (let y = minY; y <= maxY; y++)
    for (let x = minX; x <= maxX; x++) {
      const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / len2));
      if (Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy)) <= w) set(x, y, c);
    }
}
function fluffBall(cx: number, cy: number, r: number) {
  // a bumpy cloud of three lobes, not an egg: stuffing, not bubbles
  const lobes: [number, number, number][] = [
    [cx - r * 0.55, cy + r * 0.18, r * 0.62],
    [cx + r * 0.55, cy + r * 0.18, r * 0.62],
    [cx, cy - r * 0.28, r * 0.72],
    [cx, cy + r * 0.3, r * 0.66],
  ];
  for (const [x, y, lr] of lobes) ellipse(x, y, lr + 5, lr * 0.86 + 5, INK);
  for (const [x, y, lr] of lobes) ellipse(x, y, lr, lr * 0.86, FLUFF);
  ellipse(cx - r * 0.28, cy + r * 0.38, r * 0.5, r * 0.3, FLUFF_S);
  ellipse(cx - r * 0.2, cy - r * 0.34, r * 0.44, r * 0.3, FLUFF);
}

/* ---- scene ---- */
for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) set(x, y, CREAM);
ellipse(512, 880, 470, 105, [238, 214, 180]);            // rug
ellipse(512, 880, 470, 105, [238, 214, 180]);
seg(70, 880, 954, 880, 3, [214, 186, 148]);

// sofa back + cushions
outlinedRrect(150, 300, 724, 330, 70, TEAL);
outlinedRrect(185, 335, 205, 250, 46, TEAL_L, 6);
outlinedRrect(634, 335, 205, 250, 46, TEAL_L, 6);
outlinedRrect(415, 335, 194, 250, 46, TEAL_D, 6);        // doomed middle cushion
// burst seam zigzag on middle cushion
{
  let x = 440, y = 380;
  for (let i = 0; i < 7; i++) {
    const nx = x + (i % 2 ? -34 : 34), ny = y + 30;
    seg(x, y, nx, ny, 6, INK); x = nx; y = ny;
  }
}
// arms + seat + legs
outlinedRrect(105, 520, 150, 300, 60, TEAL_D);
outlinedRrect(769, 520, 150, 300, 60, TEAL_D);
outlinedRrect(230, 640, 564, 130, 44, TEAL);
rrect(190, 815, 34, 70, 10, INK); rrect(800, 815, 34, 70, 10, INK);

// torn cushion flaps peeled back either side of the blast site
poly([[415, 470], [330, 420], [368, 500], [322, 540], [415, 600]], INK);
poly([[415, 478], [342, 434], [374, 502], [336, 538], [415, 590]], TEAL_D);
poly([[609, 470], [694, 420], [656, 500], [702, 540], [609, 600]], INK);
poly([[609, 478], [682, 434], [650, 502], [688, 538], [609, 590]], TEAL_D);

// exploded fluff mound the dog sits in
const mound: [number, number, number][] = [
  [330, 665, 78], [420, 640, 92], [512, 655, 100], [605, 640, 92], [695, 665, 78],
  [375, 700, 70], [512, 705, 88], [650, 700, 70], [290, 705, 52], [735, 705, 52],
];
for (const [x, y, r] of mound) fluffBall(x, y, r);

// dog tail curving out of the fluff, feathered and unbothered
{
  const pts: [number, number, number][] = [
    [628, 668, 26], [682, 640, 25], [728, 602, 23], [762, 558, 20], [782, 516, 16],
  ];
  for (let i = 0; i + 1 < pts.length; i++)
    seg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], pts[i][2] + 7, INK);
  for (let i = 0; i + 1 < pts.length; i++)
    seg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], pts[i][2], GOLD_D);
  ellipse(786, 508, 24, 30, INK); ellipse(786, 508, 17, 23, GOLD_L);
}

// dog body: proud chest, sitting upright
outlinedEllipse(512, 560, 118, 150, GOLD, 8);
ellipse(512, 600, 74, 105, GOLD_L);                      // chest
// front legs planted in fluff
outlinedRrect(448, 620, 46, 120, 22, GOLD, 7);
outlinedRrect(530, 620, 46, 120, 22, GOLD, 7);
ellipse(471, 748, 34, 20, INK); ellipse(471, 748, 27, 14, GOLD_L);
ellipse(553, 748, 34, 20, INK); ellipse(553, 748, 27, 14, GOLD_L);
seg(462, 742, 462, 754, 3, INK); seg(544, 742, 544, 754, 3, INK);

// head
outlinedEllipse(512, 355, 128, 116, GOLD, 8);
// floppy ears
outlinedEllipse(398, 385, 42, 92, GOLD_D, 7);
outlinedEllipse(626, 385, 42, 92, GOLD_D, 7);
ellipse(398, 400, 24, 66, [178, 114, 42]);
ellipse(626, 400, 24, 66, [178, 114, 42]);
// forehead tuft, one piece of fluff worn like a hat
fluffBall(512, 238, 40);
// calm half-lidded eyes: total denial
for (const ex of [462, 562]) {
  ellipse(ex, 345, 17, 19, INK);
  ellipse(ex + 5, 338, 6, 7, FLUFF);
  seg(ex - 24, 326, ex + 24, 322, 7, GOLD_D);            // heavy lid
  seg(ex - 26, 306, ex + 22, 300, 6, INK);               // raised brow
}
// muzzle, nose, serene closed smile
outlinedEllipse(512, 425, 66, 48, GOLD_L, 6);
outlinedEllipse(512, 402, 27, 19, INK, 3);
ellipse(503, 396, 8, 5, [120, 110, 105]);
seg(512, 421, 512, 438, 5, INK);
seg(512, 438, 486, 430, 5, INK);   // serene, unbothered smile
seg(512, 438, 538, 430, 5, INK);
ellipse(512, 466, 17, 11, PINK);                          // tiny tongue tip

// flying fluff everywhere
const flying: [number, number, number][] = [
  [180, 240, 34], [300, 150, 26], [720, 170, 30], [850, 280, 38], [120, 430, 28],
  [905, 470, 30], [250, 800, 30], [790, 815, 34], [410, 105, 20], [640, 95, 22],
  [150, 640, 24], [880, 660, 26],
];
for (const [x, y, r] of flying) fluffBall(x, y, r);
// a few loose feathers of stuffing on the rug
for (const [x, y] of [[330, 860], [700, 875], [512, 905]] as [number, number][])
  fluffBall(x, y, 26);

/* ---- caption in a tiny 5x7 bitmap font ---- */
const FONT: Record<string, string[]> = {
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  D: ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};
function caption(text: string, cy: number, scale: number) {
  const w = text.length * 6 * scale - scale;
  let x = Math.floor((S - w) / 2);
  for (const ch of text) {
    const glyph = FONT[ch];
    if (glyph)
      for (let r = 0; r < 7; r++)
        for (let c = 0; c < 5; c++)
          if (glyph[r][c] === '1')
            for (let dy = 0; dy < scale; dy++)
              for (let dx = 0; dx < scale; dx++)
                set(x + c * scale + dx, cy + r * scale + dy, INK);
    x += 6 * scale;
  }
}
caption('IT WAS ALREADY LIKE THIS.', 955, 5);

/* ---- PNG encoder (zlib + CRC32, no dependencies) ---- */
const CRC_TABLE = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  out.set(new TextEncoder().encode(type), 4);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}
const raw = new Uint8Array(S * (S * 4 + 1));
for (let y = 0; y < S; y++) {
  raw[y * (S * 4 + 1)] = 0; // filter: none
  raw.set(px.subarray(y * S * 4, (y + 1) * S * 4), y * (S * 4 + 1) + 1);
}
const ihdr = new Uint8Array(13);
{
  const v = new DataView(ihdr.buffer);
  v.setUint32(0, S); v.setUint32(4, S);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
}
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', new Uint8Array(0)),
]);

const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry.png'), png);
console.log('entry.png written:', png.length, 'bytes');
