import fs from "fs";
import path from "path";
import zlib from "zlib";

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

export function generateServiceIcon(serviceDir, bgHex = "#100f23", accentHex = "#4f28c9", goldHex = "#f3d893") {
  const size = 256;
  const raw = Buffer.alloc(size * (size * 4 + 1));
  const bg = hexToRgb(bgHex);
  const accent = hexToRgb(accentHex);
  const gold = hexToRgb(goldHex);

  const radius = 48;
  const cx = size / 2;
  const cy = size / 2;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter type 0
    for (let x = 0; x < size; x++) {
      const idx = rowStart + 1 + x * 4;
      // Rounded square mask
      const dx = Math.max(0, Math.abs(x - cx + 0.5) - (size / 2 - radius));
      const dy = Math.max(0, Math.abs(y - cy + 0.5) - (size / 2 - radius));
      const dist = Math.hypot(dx, dy);

      if (dist > radius) {
        raw[idx] = 0;
        raw[idx + 1] = 0;
        raw[idx + 2] = 0;
        raw[idx + 3] = 0;
        continue;
      }

      // Gold outer ring
      if (dist > radius - 8) {
        raw[idx] = gold[0];
        raw[idx + 1] = gold[1];
        raw[idx + 2] = gold[2];
        raw[idx + 3] = 255;
        continue;
      }

      // Subtle diagonal gradient between obsidian and royal indigo
      const t = (x + y) / (size * 2);
      let r = Math.round(bg[0] * (1 - t * 0.45) + accent[0] * (t * 0.45));
      let g = Math.round(bg[1] * (1 - t * 0.45) + accent[1] * (t * 0.45));
      let b = Math.round(bg[2] * (1 - t * 0.45) + accent[2] * (t * 0.45));

      // Inner gold emblem (stylized receipt/crown bars)
      const inCard = x >= 68 && x <= 188 && y >= 56 && y <= 200;
      const inBar1 = x >= 88 && x <= 168 && y >= 86 && y <= 102;
      const inBar2 = x >= 88 && x <= 152 && y >= 118 && y <= 132;
      const inBar3 = x >= 88 && x <= 136 && y >= 148 && y <= 162;

      if (inBar1 || inBar2 || inBar3) {
        r = gold[0];
        g = gold[1];
        b = gold[2];
      } else if (inCard && (x < 74 || x > 182 || y < 62 || y > 194)) {
        r = gold[0];
        g = gold[1];
        b = gold[2];
      }

      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw);
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);

  const pngPath = path.join(serviceDir, "icon.png");
  fs.writeFileSync(pngPath, png);

  // Wrap PNG inside a standard Windows ICO container (256x256 PNG entry)
  const icoHeader = Buffer.alloc(6);
  icoHeader.writeUInt16LE(0, 0); // reserved
  icoHeader.writeUInt16LE(1, 2); // type = 1 (ICO)
  icoHeader.writeUInt16LE(1, 4); // count = 1

  const entry = Buffer.alloc(16);
  entry[0] = 0; // 0 means 256px
  entry[1] = 0;
  entry[2] = 0;
  entry[3] = 0;
  entry.writeUInt16LE(1, 4); // planes
  entry.writeUInt16LE(32, 6); // bpp
  entry.writeUInt32LE(png.length, 8);
  entry.writeUInt32LE(22, 12); // offset

  const icoPath = path.join(serviceDir, "icon.ico");
  fs.writeFileSync(icoPath, Buffer.concat([icoHeader, entry, png]));
  return { pngPath, icoPath };
}
