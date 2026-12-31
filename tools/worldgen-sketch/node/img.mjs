// Writing RGBA buffers to PNG from node with no packages: a PAM file converted by ImageMagick (as the
// climate tools in this repo do with PPM), plus montage and caption helpers.
import fs from 'fs';
import { spawnSync } from 'child_process';

export function magick(args) {
  const r = spawnSync('magick', args, { stdio: ['ignore', 'inherit', 'inherit'] });
  if (r.status !== 0) throw new Error('magick failed: ' + args.slice(0, 6).join(' '));
}
// composite over a background colour and write PNG
export function writePNG(file, rgba, W, H, bg = [11, 13, 20]) {
  const rgb = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) {
    const a = rgba[4 * i + 3] / 255;
    for (let k = 0; k < 3; k++) rgb[3 * i + k] = Math.round(rgba[4 * i + k] * a + bg[k] * (1 - a));
  }
  const ppm = file.replace(/\.png$/, '.ppm');
  fs.writeFileSync(ppm, Buffer.concat([Buffer.from(`P6\n${W} ${H}\n255\n`), rgb]));
  magick([ppm, file]);
  fs.unlinkSync(ppm);
  return file;
}
export function caption(file, text, size = 18) {
  magick([file, '-background', '#0b0d14', '-fill', '#e8e4d8', '-font', 'DejaVu-Sans', '-pointsize', String(size), `label:${text}`, '+swap', '-gravity', 'West', '-append', file]);
  return file;
}
export function annotate(file, items, size = 13) { // [{x,y,text}]
  if (!items.length) return file;
  const args = [file, '-font', 'DejaVu-Sans-Bold', '-pointsize', String(size)];
  for (const it0 of items) {
    const it = { ...it0, y: it0.ty !== undefined ? it0.ty : it0.y };
    args.push('-fill', '#000000c0', '-annotate', `+${Math.round(it.x + 7)}+${Math.round(it.y + 5)}`, it.text);
    args.push('-fill', it.color || (it.required ? '#9fd8ff' : '#fff6dc'), '-annotate', `+${Math.round(it.x + 6)}+${Math.round(it.y + 4)}`, it.text);
  }
  args.push(file); magick(args); return file;
}
export function montage(files, out, cols, gap = 8) {
  magick(['montage', '-label', '', ...files, '-background', '#0b0d14', '-tile', `${cols}x`, '-geometry', `+${gap}+${gap}`, out]);
  return out;
}
