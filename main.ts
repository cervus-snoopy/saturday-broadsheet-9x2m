// "Saturday Broadsheet" — news-image-20261128 full-day edition
// One image summing up Saturday 28 November 2026 in world news.
// Pure Node 22, zero dependencies, zero network, fully deterministic.
// Renders a 1024x1024 broadsheet PNG with a hand-built 5x7 bitmap font,
// a schematic world dot-map, a UTC timeline, 12 illustrated leads and
// 28 one-line stories. Paths resolve from this file's location only.
// Usage: node main.ts (or node --experimental-strip-types main.ts);
// writes entry.png into MAKEFUN_OUTPUT_DIR or ./output.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || path.join(HERE, 'output');
const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- palette
const INK = [17, 17, 17];
const PAPER = [251, 247, 239];
const RED = [185, 28, 28];
const BLUE = [29, 78, 216];
const TEAL = [15, 118, 110];
const GOLD = [180, 83, 9];
const GREY = [107, 107, 107];
const LIGHT = [232, 226, 214];
const WHITE = [255, 255, 255];
const MAPDOT = [100, 116, 139];

// ---------------------------------------------------------------- framebuffer
const fb = new Uint8Array(W * H * 3);
function fillRect(x, y, w, h, c) {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(W, Math.ceil(x + w));
  const y1 = Math.min(H, Math.ceil(y + h));
  for (let yy = y0; yy < y1; yy++) {
    let o = (yy * W + x0) * 3;
    for (let xx = x0; xx < x1; xx++) {
      fb[o] = c[0]; fb[o + 1] = c[1]; fb[o + 2] = c[2];
      o += 3;
    }
  }
}
function setPx(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const o = (y * W + x) * 3;
  fb[o] = c[0]; fb[o + 1] = c[1]; fb[o + 2] = c[2];
}
function line(x0, y0, x1, y1, c, w = 1) {
  // Bresenham, thickness via a small square brush.
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0; let y = y0;
  const half = Math.floor(w / 2);
  for (;;) {
    fillRect(x - half, y - half, w, w, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
}
function circle(cx, cy, r, c, filled = true) {
  const r2 = r * r;
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = x * x + y * y;
      if (filled ? d <= r2 : d <= r2 && d > (r - 1) * (r - 1)) setPx(cx + x, cy + y, c);
    }
  }
}
function hline(x, y, w, c, h = 1) { fillRect(x, y, w, h, c); }
function vline(x, y, h, c, w = 1) { fillRect(x, y, w, h, c); }

// ---------------------------------------------------------------- 5x7 font
// Classic 5x7 bitmap glyphs, '#' = ink. Only uppercase + digits + punctuation;
// the text helpers uppercase everything first, so lowercase never reaches here.
const FONT = {
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '"': ['.#.#.', '.#.#.', '.#.#.', '.....', '.....', '.....', '.....'],
  '#': ['.#.#.', '.#.#.', '#####', '.#.#.', '#####', '.#.#.', '.#.#.'],
  '$': ['..#..', '.####', '#.#..', '.###.', '..#.#', '####.', '..#..'],
  '%': ['##..#', '##.#.', '....#', '...#.', '..#..', '.#.#.', '#..##'],
  '&': ['.##..', '#..#.', '#.#..', '.#...', '#.#.#', '#..#.', '.##.#'],
  "'": ['..#..', '..#..', '.#...', '.....', '.....', '.....', '.....'],
  '(': ['...#.', '..#..', '.#...', '.#...', '.#...', '..#..', '...#.'],
  ')': ['.#...', '..#..', '...#.', '...#.', '...#.', '..#..', '.#...'],
  '*': ['.....', '..#..', '#.#.#', '.###.', '#.#.#', '..#..', '.....'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  ',': ['.....', '.....', '.....', '.....', '..#..', '..#..', '.#...'],
  '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  '/': ['....#', '...#.', '...#.', '..#..', '.#...', '.#...', '#....'],
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '###..'],
  '2': ['.###.', '#...#', '....#', '...##', '..#..', '.#...', '#####'],
  '3': ['#####', '...#.', '..#..', '...#.', '....#', '#...#', '.###.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['..##.', '.#...', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
  ':': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.....'],
  ';': ['.....', '.##..', '.##..', '.....', '.##..', '..#..', '.#...'],
  '<': ['...#.', '..#..', '.#...', '#....', '.#...', '..#..', '...#.'],
  '=': ['.....', '.....', '#####', '.....', '#####', '.....', '.....'],
  '>': ['.#...', '..#..', '...#.', '....#', '...#.', '..#..', '.#...'],
  '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
  '@': ['.###.', '#...#', '#.###', '#.#.#', '#.##.', '#....', '.###.'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '[': ['.###.', '.#...', '.#...', '.#...', '.#...', '.#...', '.###.'],
  '\\': ['#....', '.#...', '.#...', '..#..', '...#.', '...#.', '....#'],
  ']': ['.###.', '...#.', '...#.', '...#.', '...#.', '...#.', '.###.'],
  '^': ['..#..', '.#.#.', '#...#', '.....', '.....', '.....', '.....'],
  _: ['.....', '.....', '.....', '.....', '.....', '.....', '#####'],
  '`': ['..#..', '..#..', '.#...', '.....', '.....', '.....', '.....'],
  '{': ['...#.', '..#..', '..#..', '.###.', '..#..', '..#..', '...#.'],
  '|': ['..#..', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  '}': ['.#...', '..#..', '..#..', '###..', '..#..', '..#..', '.#...'],
  '~': ['.....', '.....', '.#..#', '#.##.', '.....', '.....', '.....'],
};
const BLANK = FONT[' '];

function drawChar(x, y, ch, c, s = 1) {
  const g = FONT[ch] || BLANK;
  for (let r = 0; r < 7; r++) {
    const row = g[r];
    for (let col = 0; col < 5; col++) {
      if (row[col] === '#') fillRect(x + col * s, y + r * s, s, s, c);
    }
  }
}
function textWidth(str, s = 1) {
  return str.length * 6 * s - s;
}
function drawText(x, y, str, c, s = 1) {
  const up = String(str).toUpperCase();
  for (let i = 0; i < up.length; i++) drawChar(x + i * 6 * s, y, up[i], c, s);
  return x + textWidth(up, s);
}
function drawTextCenter(cx, y, str, c, s = 1) {
  const w = textWidth(String(str).toUpperCase(), s);
  drawText(cx - Math.floor(w / 2), y, str, c, s);
  return w;
}
function wrapText(str, maxChars) {
  const words = String(str).split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (!cur) { cur = w; continue; }
    if (cur.length + 1 + w.length <= maxChars) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------- PNG encode
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const out = Buffer.alloc(8 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}
function encodePNG() {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(fb.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- data
// [number, headline, sub-line, region, field, scene-key]
const LEADS = [
  [1, 'KUNAR SCHOOL BLAST', 'KILLS 10', 'EXPLOSIVES DEPOT BESIDE SCHOOL IN ASADABAD; 110 HURT', 'S.ASIA', 'DISASTER', 'blast'],
  [2, 'RUSSIA SAYS IT DOWNED', '1,246 DRONES', 'RECORD CLAIM, UNVERIFIED; KYIV SAYS 162 LAUNCHED', 'EUROPE', 'CONFLICT', 'drone'],
  [3, 'KMT HOLDS TAIPEI', 'IN LOCAL VOTE', 'CHIANG WAN-AN RE-ELECTED; CHINA SENT 33 WARPLANES', 'E.ASIA', 'POLITICS', 'ballot'],
  [4, 'LABOR OUT AFTER', '12 YEARS', 'COALITION LANDSLIDE IN VICTORIA; WILSON FIRST WOMAN', 'OCEANIA', 'POLITICS', 'parliament'],
  [5, 'HOUTHI MISSILE AT', 'RIYADH SHOT DOWN', 'THIRD WEAPON TYPE IN 72 HOURS; SANAA STRIKES WOUND 15', 'MID.EAST', 'CONFLICT', 'missile'],
  [6, 'WEDDING STRIKE KILLS', 'ABOUT 20', 'AIRSTRIKE IN MYANMAR; CHILDREN AMONG DEAD', 'SE ASIA', 'CONFLICT', 'village'],
  [7, 'GERMANY PASSES', 'EUR 556BN BUDGET', '317-260; EUR 210.4BN NEW BORROWING; EUR 12BN UKRAINE', 'EUROPE', 'ECONOMY', 'budget'],
  [8, 'WALL ST REBOUNDS;', 'GOLD SOARS', 'S&P +1.6%, NASDAQ +2.3%; GOLD 3668.50 +3.8%', 'GLOBAL', 'MARKETS', 'markets'],
  [9, 'BITCOIN SLIPS TO', '59,222', 'DOWN 3.7%; 228M LIQUIDATED IN AN HOUR; FEAR AT 10', 'GLOBAL', 'MARKETS', 'crypto'],
  [10, 'MACKENZIE GUILTY OF', '123 MORE DEATHS', 'SHAKAHOLA CULT: 29 FOLLOWERS ALSO CONVICTED', 'AFRICA', 'JUSTICE', 'court'],
  [11, 'SPAIN VOTES SUNDAY;', 'RIGHT LEADS', 'POLLS PUT PP AHEAD; PP + VOX COULD WIN MAJORITY', 'EUROPE', 'POLITICS', 'vote'],
  [12, 'ALCARAZ SENDS SPAIN', 'TO FINAL', 'SPAIN 2-0 BRITAIN; JODAR 6-2 7-5, ALCARAZ 6-2 6-1', 'EUROPE', 'SPORT', 'tennis'],
];
// [number, headline, region]
const LIST = [
  [13, 'MSF: 2 STAFF KILLED IN GAZA STRIKE', 'MID.EAST'],
  [14, 'ZELENSKYY: TRUMP-PUTIN TIES "STRANGE"', 'EUROPE'],
  [15, 'EU SUMMIT ENDS WITH NO BUDGET DEAL', 'EUROPE'],
  [16, 'FALKLANDS: TRIBUNAL REJECTS ARGENTINA BID', 'LATAM'],
  [17, 'NETANYAHU OFFERS EISENKOT ROTATION', 'MID.EAST'],
  [18, 'HAMAS: LEADER\'S SON SURVIVED STRIKE', 'MID.EAST'],
  [19, 'US AIR FORCE CLOUD ONE HACKED', 'N.AMERICA'],
  [20, 'N. KOREA BLAMED FOR 6.3BN CRYPTO THEFT', 'E.ASIA'],
  [21, 'OPENAI COUNTERSUES APPLE', 'N.AMERICA'],
  [22, 'PERU HELICOPTER CRASH KILLS 8', 'LATAM'],
  [23, 'EL NINO FLOODS KILL 34 IN ECUADOR', 'LATAM'],
  [24, '14 DEAD AS MIGRANT BOAT REACHES CANARIES', 'EUROPE'],
  [25, 'CANADA COURT UPHOLDS QUEBEC SYMBOLS BAN', 'N.AMERICA'],
  [26, 'LULA NAMES TRABUCO FINANCE MINISTER', 'LATAM'],
  [27, 'MECCA PACT TALKS OPEN IN ISLAMABAD', 'S.ASIA'],
  [28, 'UN: HUNGER TO DEEPEN IN 16 COUNTRIES', 'GLOBAL'],
  [29, 'BAYERN DRAW AS KIMMICH SEES RED', 'EUROPE'],
  [30, 'ENGLAND 37-12 NEW ZEALAND, RECORD WIN', 'EUROPE'],
  [31, 'GUKESH, SINDAROV DRAW GAME 4, 2-2', 'GLOBAL'],
  [32, 'USWNT BEAT EL SALVADOR 8-0, BOOK WORLD CUP', 'N.AMERICA'],
  [33, 'INDIA BEAT CHINA 3-1, KEEP HOCKEY TITLE', 'S.ASIA'],
  [34, 'RUSSIA EXTENDS JET FUEL EXPORT BAN', 'EUROPE'],
  [35, 'NATO JETS SCRAMBLE AS DRONE ENTERS LATVIA', 'EUROPE'],
  [36, 'BRANDS SHIFT 254M ORDERS TO INDIA', 'S.ASIA'],
  [37, 'UGANDA PULLS OUT OF LUBERO, DRC', 'AFRICA'],
  [38, 'THAILAND URGES MYANMAR ON ARSENIC RIVERS', 'SE ASIA'],
  [39, '"MUSHROOM KILLER" APPEALS TO TOP COURT', 'OCEANIA'],
  [40, 'CHINA VOWS MARKET SUPPORT, STOCKS JUMP', 'E.ASIA'],
];
// [UTC hour, label, source] — every time verified from a named source.
const TIMELINE = [
  [5.03, '05:02 MARKETS RALLY', 'GOLD 3668.50'],
  [8.00, '08:00 TAIWAN POLLS CLOSE', '4 PM TAIPEI'],
  [11.00, '11:00 DAVIS CUP SF', 'BOLOGNA'],
  [13.00, '13:00 BITCOIN 59,222', 'CRYPTO SNAPSHOT'],
  [14.00, '14:00 CHESS GAME 4', 'GENEVA'],
  [17.10, '17:06 BAYERN DRAW', 'KIMMICH SENT OFF'],
  [18.15, '18:09 MARKET BRIEF', 'BTC 59,356'],
];
const MARKETS = 'S&P 7297.49 +1.6% | NASDAQ 24129.50 +2.3% | VIX 23.81 -11.2% | GOLD 3668.50 +3.8% | SILVER 43.70 +9.1% | BRENT 90.84 -4.0% | BTC 59222 -3.7% | FEAR & GREED 10';

// ---------------------------------------------------------------- icons
// Small pictograms, drawn in a 44x44 box at (x, y), accent colour c.
function iconBlast(x, y, c) {
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    line(x + 22 + Math.round(Math.cos(a) * 8), y + 22 + Math.round(Math.sin(a) * 8),
      x + 22 + Math.round(Math.cos(a) * 20), y + 22 + Math.round(Math.sin(a) * 20), c, 2);
  }
  circle(x + 22, y + 22, 7, c);
  circle(x + 10, y + 34, 4, GREY);
  circle(x + 34, y + 34, 4, GREY);
}
function iconDrone(x, y, c) {
  fillRect(x + 18, y + 18, 9, 9, c);
  line(x + 6, y + 6, x + 18, y + 18, c, 2);
  line(x + 38, y + 6, x + 27, y + 18, c, 2);
  line(x + 6, y + 38, x + 18, y + 27, c, 2);
  line(x + 38, y + 38, x + 27, y + 27, c, 2);
  for (const [rx, ry] of [[6, 6], [38, 6], [6, 38], [38, 38]]) circle(x + rx, y + ry, 4, c);
}
function iconBallot(x, y, c) {
  fillRect(x + 12, y + 24, 21, 16, c);
  fillRect(x + 17, y + 27, 11, 3, WHITE);
  line(x + 15, y + 6, x + 24, y + 16, c, 2);
  line(x + 29, y + 6, x + 24, y + 16, c, 2);
  fillRect(x + 22, y + 6, 4, 12, c);
}
function iconParliament(x, y, c) {
  line(x + 6, y + 18, x + 22, y + 8, c, 2);
  line(x + 38, y + 18, x + 22, y + 8, c, 2);
  hline(x + 6, y + 18, 33, c, 2);
  for (const cx of [9, 17, 25, 33]) vline(cx, y + 20, 14, c, 3);
  hline(x + 6, y + 36, 33, c, 3);
}
function iconMissile(x, y, c) {
  line(x + 8, y + 36, x + 30, y + 14, c, 3);
  line(x + 30, y + 14, x + 38, y + 10, c, 2);
  line(x + 30, y + 14, x + 34, y + 22, c, 2);
  line(x + 8, y + 36, x + 4, y + 40, GOLD, 3);
  line(x + 8, y + 36, x + 12, y + 40, GOLD, 3);
  circle(x + 38, y + 10, 3, RED);
}
function iconVillage(x, y, c) {
  fillRect(x + 6, y + 24, 14, 14, c);
  line(x + 4, y + 24, x + 13, y + 15, c, 2);
  line(x + 22, y + 24, x + 13, y + 15, c, 2);
  fillRect(x + 24, y + 28, 12, 10, c);
  line(x + 22, y + 28, x + 30, y + 20, c, 2);
  line(x + 38, y + 28, x + 30, y + 20, c, 2);
  circle(x + 30, y + 10, 3, GREY);
  circle(x + 36, y + 6, 3, GREY);
}
function iconBudget(x, y, c) {
  hline(x + 6, y + 38, 32, INK, 2);
  for (const [bx, bh] of [[8, 10], [18, 18], [28, 26]]) fillRect(bx, y + 36 - bh, 7, bh, c);
  circle(x + 36, y + 8, 6, GOLD);
}
function iconMarkets(x, y, c) {
  hline(x + 6, y + 38, 32, INK, 2);
  vline(x + 6, y + 6, 32, INK, 2);
  line(x + 8, y + 32, x + 16, y + 24, c, 2);
  line(x + 16, y + 24, x + 24, y + 26, c, 2);
  line(x + 24, y + 26, x + 34, y + 12, c, 2);
  line(x + 34, y + 12, x + 30, y + 14, c, 2);
  line(x + 34, y + 12, x + 36, y + 17, c, 2);
}
function iconCrypto(x, y, c) {
  circle(x + 20, y + 22, 14, c);
  circle(x + 20, y + 22, 10, PAPER);
  drawText(x + 15, y + 15, 'B', c, 2);
  line(x + 36, y + 34, x + 36, y + 40, RED, 2);
  line(x + 32, y + 36, x + 36, y + 40, RED, 2);
  line(x + 40, y + 36, x + 36, y + 40, RED, 2);
}
function iconCourt(x, y, c) {
  line(x + 10, y + 12, x + 28, y + 30, c, 3);
  fillRect(x + 8, y + 8, 12, 7, c);
  fillRect(x + 26, y + 26, 12, 7, c);
  hline(x + 8, y + 38, 28, c, 3);
}
function iconVote(x, y, c) {
  fillRect(x + 10, y + 22, 24, 18, c);
  fillRect(x + 15, y + 25, 14, 3, WHITE);
  line(x + 14, y + 8, x + 20, y + 16, RED, 3);
  line(x + 20, y + 16, x + 32, y + 4, RED, 3);
}
function iconTennis(x, y, c) {
  fillRect(x + 8, y + 8, 28, 28, c);
  fillRect(x + 11, y + 11, 22, 22, PAPER);
  hline(x + 11, y + 21, 22, c, 2);
  vline(x + 21, y + 11, 22, c, 2);
  circle(x + 36, y + 38, 4, GOLD);
}
const ICONS = {
  blast: iconBlast, drone: iconDrone, ballot: iconBallot,
  parliament: iconParliament, missile: iconMissile, village: iconVillage,
  budget: iconBudget, markets: iconMarkets, crypto: iconCrypto,
  court: iconCourt, vote: iconVote, tennis: iconTennis,
};

// ---------------------------------------------------------------- world dot-map
// Schematic continents on a 64 x 16 grid ('#' = land). Pins keyed to lead numbers.
const MAP = [
  '.....######.....###...........................................',
  '...##########....##..........####..##########################...',
  '..############............######..###########################..',
  '..###########.............######...#########################...',
  '...##########..............####....#######################....',
  '....########.......................####################......',
  '.....######......#####...............##################.......',
  '......####.......######..............#################........',
  '......###........#######.............###############..........',
  '......##.........########............##############...........',
  '......#..........#########...........#############............',
  '............##....########............############............',
  '...........####...#######.............##########..............',
  '...........#####...######..............########.......######...',
  '............####...#####...............######.........########.',
  '.............##....####..............................########..',
];
// [lead number, grid x, grid y, label offset dx, label offset dy]
// Offsets keep the numbered labels from overlapping in the Europe /
// Middle East cluster; each label is joined to its dot by a leader line.
const PINS = [
  [1, 45, 5, 0, -16], [2, 37, 4, 6, -16], [3, 54, 6, 0, -16], [4, 58, 11, 16, 0], [5, 40, 6, 18, 16],
  [6, 49, 7, 0, 14], [7, 34, 3, -18, -16], [11, 31, 4, -30, 0], [12, 34, 4, 0, 16], [13, 38, 5, 20, 10],
];
function drawMap(x0, y0, cell) {
  for (let gy = 0; gy < MAP.length; gy++) {
    const row = MAP[gy];
    for (let gx = 0; gx < row.length; gx++) {
      if (row[gx] === '#') circle(x0 + gx * cell + Math.floor(cell / 2), y0 + gy * cell + Math.floor(cell / 2), 2, MAPDOT);
    }
  }
  for (const [num, gx, gy, dx, dy] of PINS) {
    const px = x0 + gx * cell + Math.floor(cell / 2);
    const py = y0 + gy * cell + Math.floor(cell / 2);
    const label = String(num);
    const bw = label.length === 1 ? 12 : 18;
    const bh = 12;
    const bx = px + dx - Math.floor(bw / 2);
    const by = py + dy - Math.floor(bh / 2);
    line(px, py, bx + Math.floor(bw / 2), by + Math.floor(bh / 2), RED, 1);
    circle(px, py, 3, RED);
    fillRect(bx, by, bw, bh, WHITE);
    hline(bx, by, bw, RED, 1);
    hline(bx, by + bh - 1, bw, RED, 1);
    vline(bx, by, bh, RED, 1);
    vline(bx + bw - 1, by, bh, RED, 1);
    drawText(bx + (label.length === 1 ? 3 : 3), by + 3, label, RED, 1);
  }
}

// ---------------------------------------------------------------- layout
function drawMasthead() {
  fillRect(0, 0, W, 4, INK);
  drawTextCenter(512, 14, 'THE WORLD IN ONE DAY', INK, 4);
  drawTextCenter(512, 54, 'SATURDAY 28 NOVEMBER 2026', RED, 3);
  hline(12, 82, 1000, INK, 2);
  drawTextCenter(512, 90, '40 STORIES  |  10 REGIONS  |  17 FIELDS  |  EVERY STORY FROM THIS ONE DAY', GREY, 1);
  hline(12, 106, 1000, INK, 1);
}

function drawLeads() {
  const colW = 320;
  const gap = 20;
  const rowH = 96;
  const rowGap = 8;
  const y0 = 114;
  LEADS.forEach((lead, i) => {
    const [num, h1, h2, sub, region, field, scene] = lead;
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 12 + col * (colW + gap);
    const y = y0 + row * (rowH + rowGap);
    fillRect(x, y, colW, rowH, WHITE);
    hline(x, y, colW, INK, 1);
    hline(x, y + rowH - 1, colW, INK, 1);
    // number badge
    fillRect(x + 6, y + 6, 24, 18, RED);
    drawText(x + 6 + (num < 10 ? 9 : 3), y + 9, String(num), WHITE, 2);
    drawText(x + 36, y + 10, region + '  |  ' + field, GREY, 1);
    // scene icon, left
    const draw = ICONS[scene];
    if (draw) draw(x + 8, y + 30, num % 3 === 0 ? RED : num % 3 === 1 ? BLUE : TEAL);
    // headline, two lines at scale 2, right of icon
    drawText(x + 60, y + 32, h1, INK, 2);
    drawText(x + 60, y + 48, h2, INK, 2);
    // sub-line, up to two lines at scale 1, full width under icon
    const subLines = wrapText(sub, 50);
    drawText(x + 8, y + 76, subLines[0] || '', INK, 1);
    if (subLines[1]) drawText(x + 8, y + 85, subLines[1], INK, 1);
  });
}

function drawMapPanel() {
  const y0 = 530;
  const y1 = 678;
  fillRect(12, y0, 1000, y1 - y0, WHITE);
  hline(12, y0, 1000, INK, 1);
  hline(12, y1 - 1, 1000, INK, 1);
  drawText(24, y0 + 8, 'WHERE IT HAPPENED', INK, 2);
  drawMap(60, y0 + 30, 7);
  // right column: region tally
  const rx = 560;
  drawText(rx, y0 + 8, 'REGIONS', INK, 2);
  const tally = [
    'EUROPE 11', 'MID.EAST 4', 'N.AMERICA 4', 'LATAM 4',
    'GLOBAL 4', 'S.ASIA 3', 'E.ASIA 3', 'AFRICA 2',
    'SE ASIA 2', 'OCEANIA 2',
  ];
  tally.forEach((t, i) => {
    const ty = y0 + 30 + i * 10;
    fillRect(rx, ty, 6, 6, i % 2 === 0 ? RED : BLUE);
    drawText(rx + 12, ty - 1, t, INK, 1);
  });
  drawText(rx, y0 + 134, 'PINS = LEAD STORY NO.', GREY, 1);
}

function drawTimeline() {
  const y0 = 684;
  drawText(12, y0, 'THE DAY IN UTC', INK, 2);
  drawText(830, y0, 'FIRST-REPORT TIMES', GREY, 1);
  const ax0 = 60;
  const ax1 = 964;
  const ay = y0 + 22;
  const span = ax1 - ax0;
  hline(ax0, ay, span, INK, 2);
  for (let h = 0; h <= 24; h += 6) {
    const tx = ax0 + Math.round((h / 24) * span);
    vline(tx, ay - 4, 9, INK, 2);
    drawText(tx - 9, ay + 8, String(h).padStart(2, '0') + ':00', GREY, 1);
  }
  // Event labels below the axis in two staggered rows (even = row A, odd = row B).
  TIMELINE.forEach(([hour, label, sub], i) => {
    const tx = ax0 + Math.round((hour / 24) * span);
    vline(tx, ay - 3, 7, RED, 2);
    circle(tx, ay, 4, RED);
    const base = i % 2 === 0 ? ay + 22 : ay + 40;
    drawTextCenter(tx, base, label, RED, 1);
    drawTextCenter(tx, base + 9, sub, GREY, 1);
  });
}

function drawList() {
  const y0 = 778;
  hline(12, y0 - 6, 1000, INK, 1);
  drawText(12, y0, 'THE REST OF THE DAY', INK, 2);
  drawText(700, y0, '28 MORE STORIES, ONE LINE EACH', GREY, 1);
  const colW = 494;
  const rowH = 12;
  LIST.forEach((item, i) => {
    const [num, head, region] = item;
    const col = Math.floor(i / 14);
    const row = i % 14;
    const x = 12 + col * (colW + 12);
    const y = y0 + 22 + row * rowH;
    drawText(x, y, String(num), RED, 1);
    drawText(x + 18, y, head, INK, 1);
    const tagW = textWidth(region, 1);
    drawText(x + colW - tagW, y, region, GREY, 1);
  });
}

function drawFooter() {
  const y0 = 970;
  hline(12, y0, 1000, INK, 2);
  drawTextCenter(512, y0 + 8, MARKETS, INK, 1);
  hline(12, y0 + 22, 1000, INK, 1);
  drawTextCenter(512, y0 + 28, 'DATE CHECK: EVERY STORY HAPPENED OR WAS FIRST REPORTED ON SATURDAY 28 NOVEMBER 2026.', RED, 1);
  drawTextCenter(512, y0 + 40, 'SOURCES: AP, REUTERS, BBC, GUARDIAN, AL JAZEERA, FRANCE 24, THE HINDU, CNBC, CHESS.COM, US SOCCER, MARKET DATA.', GREY, 1);
}

// ---------------------------------------------------------------- main
function main() {
  fillRect(0, 0, W, H, PAPER);
  drawMasthead();
  drawLeads();
  drawMapPanel();
  drawTimeline();
  drawList();
  drawFooter();
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const png = encodePNG();
  const out = path.join(OUT_DIR, 'entry.png');
  fs.writeFileSync(out, png, { mode: 0o644 });
  fs.chmodSync(out, 0o644);
  console.log('wrote', out, png.length, 'bytes');
}
main();


