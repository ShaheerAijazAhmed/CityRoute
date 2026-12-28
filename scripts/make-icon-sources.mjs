/**
 * Draws the CityRoute logo as PNG source images in assets/ for
 * `npm run mobile:icons` (@capacitor/assets), which then makes every
 * Android and iOS icon and splash size.
 */
import sharp from "sharp";
import { mkdirSync } from "node:fs";

mkdirSync("assets", { recursive: true });

const mark = (size, pad) => {
  const s = (size - 2 * pad) / 32; // logo is drawn on a 32x32 grid
  return `<g transform="translate(${pad} ${pad}) scale(${s})">
    <path d="M9 23c0-5 14-4 14-10a4 4 0 0 0-8 0" fill="none" stroke="#3b82f6" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="9" cy="23" r="3" fill="#22c55e"/>
    <circle cx="15" cy="13" r="2.2" fill="#ef4444"/>
  </g>`;
};

const svg = (w, h, body, bg = "#07090e") =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${bg}"/>${body}</svg>`);

const transparent = (w, h, body) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);

await sharp(svg(1024, 1024, mark(1024, 120))).png().toFile("assets/icon-only.png");
await sharp(transparent(1024, 1024, mark(1024, 260))).png().toFile("assets/icon-foreground.png");
await sharp(svg(1024, 1024, "")).png().toFile("assets/icon-background.png");

const splash = (dark) =>
  svg(2732, 2732, `<g transform="translate(1066 1066)">${mark(600, 0)}</g>`, dark ? "#07090e" : "#07090e");
await sharp(splash(false)).png().toFile("assets/splash.png");
await sharp(splash(true)).png().toFile("assets/splash-dark.png");

console.log("assets/ icon and splash sources written");
