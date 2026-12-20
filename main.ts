// Wordless comedy: the world's worst guard dog proudly boosts a raccoon
// snack thief. Hand-rolled supersampled rasterizer + PNG encoder,
// Node standard library only. No text anywhere in the picture.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = 1024, SS = 2, N = OUT * SS;
type RGB = [number, number, number];
const buf = new Uint8Array(N * N * 3);

const INK: RGB = [74, 44, 32], WALL: RGB = [255, 232, 196], WALL2: RGB = [255, 219, 168];
const FLOOR: RGB = [201, 123, 74], FLOOR2: RGB = [182, 104, 60];
const TEAL: RGB = [38, 140, 132], TEAL_D: RGB = [27, 105, 100], COUNTER: RGB = [255, 243, 222];
const DOG: RGB = [242, 176, 78], DOG_D: RGB = [217, 143, 54], CREAM: RGB = [255, 240, 214];
const BROWN: RGB = [146, 90, 48], PINK: RGB = [244, 130, 140], NAVY: RGB = [38, 70, 83];
const GOLD: RGB = [255, 201, 60], GRAY: RGB = [141, 153, 174], GRAY_D: RGB = [94, 106, 128];
const GRAY_L: RGB = [205, 213, 226], MASK: RGB = [52, 58, 74];
const COOKIE: RGB = [222, 168, 96], COOKIE_D: RGB = [190, 132, 66], CHOC: RGB = [96, 58, 36];
const SACK: RGB = [176, 137, 104], SACK_D: RGB = [143, 107, 78];
const GLASS: RGB = [186, 228, 238], RED: RGB = [231, 93, 84], WHITE: RGB = [255, 255, 255];

function paint(x: number, y: number, c: RGB, a = 1) {
  if (x < 0 || y < 0 || x >= N || y >= N) return;
  const i = (y * N + x) * 3;
  buf[i] += (c[0] - buf[i]) * a;
  buf[i + 1] += (c[1] - buf[i + 1]) * a;
  buf[i + 2] += (c[2] - buf[i + 2]) * a;
}
// Fill every supersampled pixel whose centre (in 1024-space) passes `inside`,
// scanning only the given bounding box.
function fill(x0: number, y0: number, x1: number, y1: number,
              c: RGB, inside: (x: number, y: number) => boolean, a = 1) {
  const sx0 = Math.max(0, Math.floor(x0 * SS)), sx1 = Math.min(N - 1, Math.ceil(x1 * SS));
  const sy0 = Math.max(0, Math.floor(y0 * SS)), sy1 = Math.min(N - 1, Math.ceil(y1 * SS));
  for (let sy = sy0; sy <= sy1; sy++) {
    const y = (sy + 0.5) / SS;
    for (let sx = sx0; sx <= sx1; sx++)
      if (inside((sx + 0.5) / SS, y)) paint(sx, sy, c, a);
  }
}
const inEll = (x0: number, y0: number, x1: number, y1: number) => (x: number, y: number) => {
  const rx = (x1 - x0) / 2, ry = (y1 - y0) / 2;
  const dx = (x - x0 - rx) / rx, dy = (y - y0 - ry) / ry;
  return dx * dx + dy * dy <= 1;
};
function ell(x0: number, y0: number, x1: number, y1: number, c: RGB,
             outline: RGB | null = INK, w = 6, a = 1) {
  if (outline) fill(x0, y0, x1, y1, outline, inEll(x0, y0, x1, y1), a);
  const d = outline ? w : 0;
  fill(x0 + d, y0 + d, x1 - d, y1 - d, c, inEll(x0 + d, y0 + d, x1 - d, y1 - d), a);
}
const inRRect = (x0: number, y0: number, x1: number, y1: number, r: number) =>
  (x: number, y: number) => {
    const qx = Math.max(x0 + r - x, 0, x - (x1 - r));
    const qy = Math.max(y0 + r - y, 0, y - (y1 - r));
    return x >= x0 && x <= x1 && y >= y0 && y <= y1 && qx * qx + qy * qy <= r * r;
  };
function rrect(x0: number, y0: number, x1: number, y1: number, r: number, c: RGB,
               outline: RGB | null = INK, w = 6, a = 1) {
  if (outline) fill(x0, y0, x1, y1, outline, inRRect(x0, y0, x1, y1, r), a);
  const d = outline ? w : 0;
  fill(x0 + d, y0 + d, x1 - d, y1 - d, c,
       inRRect(x0 + d, y0 + d, x1 - d, y1 - d, Math.max(0, r - d)), a);
}
function rect(x0: number, y0: number, x1: number, y1: number, c: RGB, a = 1) {
  fill(x0, y0, x1, y1, c, () => true, a);
}
type Pt = [number, number];
function poly(pts: Pt[], c: RGB, outline: RGB | null = INK, w = 6, a = 1) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  fill(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), c, (x, y) => {
    let hit = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  }, a);
  if (outline) line([...pts, pts[0]], outline, w, a);
}
function segDist(x: number, y: number, a: Pt, b: Pt) {
  const vx = b[0] - a[0], vy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(x - a[0] - t * vx, y - a[1] - t * vy);
}
function line(pts: Pt[], c: RGB, w = 8, a = 1) {
  const r = w / 2;
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  fill(Math.min(...xs) - r, Math.min(...ys) - r, Math.max(...xs) + r, Math.max(...ys) + r, c,
       (x, y) => pts.some((p, i) => i > 0 && segDist(x, y, pts[i - 1], p) <= r), a);
}
// Elliptical arc, angles in degrees, 0 = east, clockwise (screen coords).
function arc(x0: number, y0: number, x1: number, y1: number,
             a0: number, a1: number, c: RGB, w = 8) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2;
  fill(x0 - w, y0 - w, x1 + w, y1 + w, c, (x, y) => {
    const dx = (x - cx) / rx, dy = (y - cy) / ry, d = Math.hypot(dx, dy);
    if (Math.abs(d - 1) * Math.min(rx, ry) > w / 2) return false;
    let ang = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (ang < 0) ang += 360;
    const lo = ((a0 % 360) + 360) % 360, hi = ((a1 % 360) + 360) % 360;
    return lo <= hi ? ang >= lo && ang <= hi : ang >= lo || ang <= hi;
  });
}
function pie(x0: number, y0: number, x1: number, y1: number,
             a0: number, a1: number, c: RGB, outline: RGB | null = INK, w = 6) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2;
  const inside = (x: number, y: number) => {
    const dx = (x - cx) / rx, dy = (y - cy) / ry;
    if (dx * dx + dy * dy > 1) return false;
    let ang = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (ang < 0) ang += 360;
    return ang >= a0 && ang <= a1;
  };
  fill(x0, y0, x1, y1, c, inside);
  if (outline) {
    arc(x0, y0, x1, y1, a0, a1, outline, w);
    const p = (deg: number): Pt => [cx + rx * Math.cos(deg * Math.PI / 180),
                                    cy + ry * Math.sin(deg * Math.PI / 180)];
    line([p(a0), [cx, cy], p(a1)], outline, w);
  }
}
function cookie(cx: number, cy: number, r: number, rot = 0) {
  ell(cx - r, cy - r, cx + r, cy + r, COOKIE, INK, 5);
  const chips: Pt[] = [[-0.45, -0.3], [0.25, -0.5], [0.5, 0.25],
                       [-0.2, 0.45], [0.05, 0.05], [-0.55, 0.2]];
  const a = rot * Math.PI / 180, cr = Math.max(3, r * 0.16);
  for (const [dx, dy] of chips) {
    const x = cx + (dx * Math.cos(a) - dy * Math.sin(a)) * r;
    const y = cy + (dx * Math.sin(a) + dy * Math.cos(a)) * r;
    ell(x - cr, y - cr, x + cr, y + cr, CHOC, null);
  }
}
function heart(cx: number, cy: number, r: number, c: RGB = RED) {
  ell(cx - r, cy - r * 0.75, cx, cy + r * 0.25, c, null);
  ell(cx, cy - r * 0.75, cx + r, cy + r * 0.25, c, null);
  poly([[cx - r * 0.92, cy - r * 0.05], [cx + r * 0.92, cy - r * 0.05],
        [cx, cy + r * 1.15]], c, null);
}
function star(cx: number, cy: number, r: number, c: RGB = GOLD) {
  const pts: Pt[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
    pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
  }
  poly(pts, c, INK, 4);
}
// Rotated rounded-rect (the tipped cookie jar) around a centre.
function rotRRect(cx: number, cy: number, hw: number, hh: number, r: number,
                  deg: number, c: RGB, outline: RGB | null, w: number, a = 1) {
  const th = deg * Math.PI / 180, cos = Math.cos(th), sin = Math.sin(th);
  const ext = Math.hypot(hw, hh);
  const local = (x: number, y: number): Pt => {
    const dx = x - cx, dy = y - cy;
    return [dx * cos + dy * sin, -dx * sin + dy * cos];
  };
  const shape = (inset: number) => (x: number, y: number) => {
    const [lx, ly] = local(x, y);
    return inRRect(-hw + inset, -hh + inset, hw - inset, hh - inset,
                   Math.max(0, r - inset))(lx, ly);
  };
  if (outline) fill(cx - ext, cy - ext, cx + ext, cy + ext, outline, shape(0), a);
  fill(cx - ext, cy - ext, cx + ext, cy + ext, c, shape(outline ? w : 0), a);
}
const rotPt = (cx: number, cy: number, lx: number, ly: number, deg: number): Pt => {
  const th = deg * Math.PI / 180;
  return [cx + lx * Math.cos(th) - ly * Math.sin(th),
          cy + lx * Math.sin(th) + ly * Math.cos(th)];
};

function background() {
  rect(0, 0, 1024, 1024, WALL);
  for (let x = 0; x < 1024; x += 128)
    for (const y of [40, 168, 296])
      if ((x / 128 + Math.floor(y / 128)) % 2 === 0) rect(x, y, x + 128, y + 128, WALL2);
  line([[0, 424], [1024, 424]], [232, 196, 150], 4);
  rect(0, 856, 1024, 1024, FLOOR);
  line([[0, 856], [1024, 856]], INK, 7);
  for (let x = -200; x < 1200; x += 190) line([[x, 1024], [x + 90, 856]], FLOOR2, 5);
  line([[0, 940], [1024, 940]], FLOOR2, 4);
  ell(70, 892, 720, 1006, [238, 108, 96], INK, 6);
  ell(120, 912, 670, 990, [248, 150, 120], null);
}
function counter() {
  rrect(612, 470, 1024, 880, 10, TEAL, INK, 7);
  for (const x0 of [640, 800]) {
    rrect(x0, 540, x0 + 140, 830, 14, TEAL_D, INK, 5);
    ell(x0 + 58, 560, x0 + 82, 584, GOLD, INK, 4);
  }
  rrect(566, 428, 1024, 492, 18, COUNTER, INK, 7);
  line([[580, 478], [1016, 478]], [232, 205, 168], 5);
}
function cookieJar() {
  // Jar tipped on the counter, mouth low-left pouring toward the sack.
  const cx = 770, cy = 288, deg = -128; // mouth (local top) ends low-left, pouring
  rotRRect(cx, cy, 118, 148, 44, deg, GLASS, INK, 7, 0.92);
  for (const [lx, ly, r, rot] of [[-52, 84, 50, 20], [48, 92, 54, 70],
                                  [-6, 18, 52, 130], [-56, -52, 44, 45],
                                  [52, -42, 46, 95]] as const) {
    const [x, y] = rotPt(cx, cy, lx, ly, deg);
    cookie(x, y, r, rot);
  }
  const [mx, my] = rotPt(cx, cy, 0, -152, deg);
  rotRRect(mx, my, 126, 26, 20, deg, [120, 190, 205], INK, 7);
  const [s1x, s1y] = rotPt(cx, cy, -84, -90, deg);
  const [s2x, s2y] = rotPt(cx, cy, -92, 80, deg);
  line([[s1x, s1y], [s2x, s2y]], WHITE, 15, 0.55);
  // lid spinning away above the counter
  ell(918, 196, 1010, 252, RED, INK, 6);
  ell(948, 206, 982, 232, [255, 150, 140], null);
  arc(896, 176, 1032, 272, 200, 300, INK, 5);
  arc(884, 160, 1044, 288, 205, 285, INK, 5);
}
function dogTail() {
  const tail: Pt[] = [[214, 806], [118, 812], [64, 736]];
  line(tail, INK, 62); line(tail, DOG, 48);
  ell(34, 692, 98, 772, CREAM, INK, 6);
  for (const r of [44, 70, 96]) arc(80 - r, 732 - r, 80 + r, 732 + r, 140, 225, INK, 7);
}
function dog() {
  ell(196, 770, 330, 946, DOG, INK, 7);
  ell(404, 770, 538, 946, DOG, INK, 7);
  ell(150, 902, 356, 972, CREAM, INK, 7);
  ell(392, 902, 598, 972, CREAM, INK, 7);
  for (const x of [222, 272, 464, 514]) line([[x, 922], [x, 950]], INK, 5);
  ell(182, 560, 560, 934, DOG, INK, 8);
  ell(258, 648, 492, 916, CREAM, null);
  arc(238, 540, 514, 700, 18, 162, RED, 30); // collar
  ell(252, 690, 340, 778, GOLD, INK, 6);     // chest badge, sack can't hide it
  star(296, 734, 31);
  ell(128, 402, 258, 660, BROWN, INK, 7);    // floppy ears
  ell(492, 402, 622, 660, BROWN, INK, 7);
  ell(162, 452, 228, 606, [176, 116, 64], null);
  ell(522, 452, 588, 606, [176, 116, 64], null);
  ell(176, 356, 576, 696, DOG, INK, 8);      // head
  ell(252, 516, 500, 686, CREAM, INK, 6);    // muzzle
  pie(286, 548, 466, 700, 8, 172, [120, 52, 48], INK, 6); // open grin
  rrect(312, 560, 440, 600, 12, WHITE, INK, 4);
  line([[376, 564], [376, 598]], INK, 4);
  ell(356, 618, 452, 726, PINK, INK, 6);     // tongue
  line([[404, 640], [404, 700]], [214, 96, 110], 5);
  ell(322, 500, 430, 570, [62, 42, 38], INK, 6); // nose
  ell(344, 512, 384, 534, [150, 120, 112], null);
  for (const cx of [282, 470]) {             // eyes up at the raccoon
    ell(cx - 44, 442, cx + 44, 534, WHITE, INK, 6);
    ell(cx - 20, 446, cx + 22, 490, [52, 38, 32], null);
    ell(cx - 8, 452, cx + 10, 470, WHITE, null);
  }
  arc(240, 404, 326, 452, 200, 340, INK, 9); // raised brows
  arc(428, 404, 514, 452, 200, 340, INK, 9);
  ell(206, 528, 272, 566, [248, 168, 130], null); // blush
  ell(482, 528, 548, 566, [248, 168, 130], null);
  // guard cap knocked askew, slipping over the left ear, star showing
  const ccx = 196, ccy = 392, tilt = -30;
  const capPts: Pt[] = [];
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI + (i / 24) * Math.PI;
    capPts.push(rotPt(ccx, ccy, 132 * Math.cos(a), 92 * Math.sin(a), tilt));
  }
  poly(capPts, NAVY, INK, 7);
  const [bx, by] = rotPt(ccx, ccy, 0, 12, tilt);
  rotRRect(bx, by, 142, 18, 16, tilt, [24, 48, 58], INK, 6);
  const [stx, sty] = rotPt(ccx, ccy, 0, -48, tilt);
  star(stx, sty, 26);
}
function sackAndArms() {
  for (const arm of [[[472, 756], [540, 736]],
                     [[528, 700], [640, 712], [706, 728]]] as Pt[][]) {
    line(arm, INK, 62); line(arm, DOG, 48);
  }
  poly([[496, 724], [726, 724], [770, 930], [700, 972], [520, 972],
        [452, 930]], SACK, INK, 7);
  ell(478, 688, 744, 762, SACK_D, INK, 7);            // rolled rim
  ell(510, 700, 712, 748, [96, 70, 48], null);        // dark opening
  cookie(566, 722, 34, 30);
  cookie(648, 718, 36, 80);
  line([[520, 820], [706, 820]], SACK_D, 6);
  line([[512, 884], [716, 884]], SACK_D, 6);
  rrect(556, 828, 664, 924, 16, [196, 158, 120], SACK_D, 5); // stitched patch
  cookie(610, 876, 34, 25);                                  // cookie emblem, no letters
  ell(500, 700, 584, 772, CREAM, INK, 6);             // paws gripping rim
  ell(668, 696, 752, 768, CREAM, INK, 6);
  for (const x of [530, 556, 698, 724]) line([[x, 724], [x, 752]], INK, 5);
}
function raccoon() {
  const tail: Pt[] = [[300, 330], [196, 318], [128, 248], [140, 168]];
  line(tail, INK, 76); line(tail, GRAY, 62);          // striped tail
  for (const [x, y, w] of [[232, 326, 30], [162, 282, 30], [132, 214, 30]] as const)
    line([[x - w, y + 18], [x + w, y - 18]], MASK, 26);
  ell(108, 128, 180, 200, GRAY_L, INK, 6);
  ell(296, 238, 520, 446, GRAY, INK, 7);              // body on dog's head
  ell(348, 320, 478, 440, GRAY_L, null);
  ell(288, 384, 380, 430, GRAY_D, INK, 6);            // feet on the head
  ell(442, 390, 534, 436, GRAY_D, INK, 6);
  const reach: Pt[] = [[486, 316], [612, 330], [690, 356]];
  line(reach, INK, 52); line(reach, GRAY, 40);        // arm into jar mouth
  ell(656, 322, 724, 390, GRAY_D, INK, 6);
  line([[362, 344], [392, 380]], INK, 48);
  line([[362, 344], [392, 380]], GRAY, 36);
  ell(368, 356, 424, 402, GRAY_D, INK, 5);            // paw patting a stuffed belly
  poly([[330, 196], [316, 112], [392, 150]], GRAY, INK, 6); // ears
  poly([[470, 150], [538, 104], [540, 196]], GRAY, INK, 6);
  poly([[340, 176], [336, 134], [374, 156]], PINK, null);
  poly([[488, 152], [524, 128], [522, 176]], PINK, null);
  ell(306, 128, 556, 368, GRAY, INK, 7);              // head
  ell(300, 246, 408, 352, GRAY_L, INK, 5);            // stuffed cheeks
  ell(456, 246, 564, 352, GRAY_L, INK, 5);
  ell(376, 252, 488, 356, GRAY_L, null);
  rrect(322, 196, 540, 272, 36, MASK, null);          // bandit mask
  poly([[322, 234], [282, 216], [330, 262]], MASK, null);
  poly([[540, 234], [580, 216], [532, 262]], MASK, null);
  for (const cx of [388, 476]) {                      // sly half-lidded eyes
    ell(cx - 30, 206, cx + 30, 258, WHITE, INK, 5);
    ell(cx + 2, 218, cx + 30, 248, [40, 36, 34], null);
    ell(cx + 12, 222, cx + 24, 234, WHITE, null);
    arc(cx - 34, 192, cx + 34, 240, 190, 350, GRAY, 16);
  }
  ell(412, 272, 452, 304, [52, 42, 42], INK, 4);      // nose
  arc(384, 282, 486, 356, 15, 150, INK, 8);           // smug grin
  cookie(492, 330, 20, 10);                           // crumb cookie
}
function fallingCookies() {
  for (const [cx, cy, r, rot] of [[662, 468, 40, 15], [714, 550, 44, 60],
                                  [690, 640, 42, 110], [620, 606, 36, 40],
                                  [608, 512, 34, 90]] as const)
    cookie(cx, cy, r, rot);
  for (const [x, y] of [[664, 452], [770, 470], [676, 560],
                        [760, 660], [600, 648]] as const)
    ell(x - 7, y - 7, x + 7, y + 7, COOKIE_D, null);
  arc(620, 420, 800, 600, 300, 40, INK, 6);           // motion swooshes
  arc(580, 470, 790, 680, 320, 30, INK, 6);
}
function extras() {
  heart(120, 470, 30);
  heart(84, 560, 22, [248, 150, 150]);
  heart(636, 150, 24);
  star(358, 692, 18, [255, 230, 140]);
  star(236, 664, 13, [255, 230, 140]);
}

// --- PNG encoding (CRC32 + zlib) ---
const CRC = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(data: Uint8Array) {
  let c = -1;
  for (const b of data) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type: string, data: Uint8Array) {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  out.set(new TextEncoder().encode(type), 4);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}
function encodePNG() {
  const raw = new Uint8Array(OUT * (1 + OUT * 3));
  for (let y = 0; y < OUT; y++) {
    let o = y * (1 + OUT * 3) + 1;
    for (let x = 0; x < OUT; x++, o += 3) {
      for (let ch = 0; ch < 3; ch++) {
        let sum = 0;
        for (let dy = 0; dy < SS; dy++)
          for (let dx = 0; dx < SS; dx++)
            sum += buf[((y * SS + dy) * N + x * SS + dx) * 3 + ch];
        raw[o + ch] = Math.round(sum / (SS * SS));
      }
    }
  }
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, OUT); dv.setUint32(4, OUT);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit truecolor
  const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
                 chunk("IHDR", ihdr),
                 chunk("IDAT", deflateSync(raw, { level: 9 })),
                 chunk("IEND", new Uint8Array(0))];
  const png = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of parts) { png.set(p, o); o += p.length; }
  return png;
}

background(); counter(); cookieJar(); dogTail(); dog();
sackAndArms(); raccoon(); fallingCookies(); extras();

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), encodePNG());
