import atlas from "./atlas.json";
export const pics: Record<string, HTMLImageElement> = {};
export const sprites: Record<
  string,
  { file: string; rect: number[]; ink?: number[]; anchor?: number[] }
> = atlas.sprites;
export const animations: Record<string, { frames: string[]; fps?: number }> =
  atlas.animations;
export const backgrounds: Record<string, string> = atlas.backgrounds;
export let c: CanvasRenderingContext2D,
  time = 0;
export type Pt = { x: number; y: number };
export const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
export const ease = (n: number) => 1 - (1 - clamp(n)) ** 3;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const near = (p: Pt, x: number, y: number, w: number, h = w) =>
  Math.abs(p.x - x) <= w / 2 && Math.abs(p.y - y) <= h / 2;
export function begin(ctx: CanvasRenderingContext2D, t: number) {
  c = ctx;
  time = t;
  buttons = [];
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = "low";
}
export function box(
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  r = 0,
  edge = "",
  thick = 3,
) {
  c.beginPath();
  c.roundRect(x - w / 2, y - h / 2, w, h, r);
  c.fillStyle = color;
  c.fill();
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = thick;
    c.stroke();
  }
}
export const ink = "#402522";
export function txt(
  s: string | number,
  x: number,
  y: number,
  size = 30,
  color = ink,
  max = 1240,
  outline = 0,
) {
  c.font = size + 'px Jua,"Malgun Gothic",sans-serif';
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  if (outline) {
    c.strokeStyle = "#fff9df";
    c.lineWidth = outline;
    c.strokeText(String(s), x, y + 1, max);
  }
  c.fillStyle = color;
  c.fillText(String(s), x, y + 1, max);
}
export function shadow(x: number, y: number, w: number, h = 22) {
  c.fillStyle = "#71391838";
  c.beginPath();
  c.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2);
  c.fill();
}
export function bg(k: string, zoom = 1, focus = 0.5, v = 0.5) {
  const im = pics[backgrounds[k]],
    s = Math.max(1280 / im.width, 800 / im.height) * zoom;
  c.drawImage(
    im,
    (1280 - im.width * s) * focus,
    (800 - im.height * s) * v,
    im.width * s,
    im.height * s,
  );
}
export function sprite(
  k: string,
  x: number,
  y: number,
  w: number,
  h = w,
  stretch = false,
) {
  const {
    rect: [sx, sy, sw, sh],
    file,
    ink: [ix, iy, iw, ih] = [0, 0, sw, sh],
  } = sprites[k];
  if (!stretch) {
    const s = Math.min(w / iw, h / ih);
    w = s * iw;
    h = s * ih;
  }
  c.drawImage(pics[file], sx + ix, sy + iy, iw, ih, x - w / 2, y - h / 2, w, h);
}
export function anim(k: string, t = time) {
  const a = animations[k];
  return a.frames[Math.floor(t * (a.fps || 8)) % a.frames.length];
}
export function pose(k: string, p: number) {
  const a = animations[k].frames;
  return a[Math.round(clamp(p) * (a.length - 1))];
}
export function actor(k: string, x: number, y: number, h: number, t = time) {
  const {
      rect: [sx, sy, sw, sh],
      file,
      anchor: [ax, ay] = [128, 236],
    } = sprites[anim(k, t)],
    s = h / 220;
  c.drawImage(
    pics[file],
    sx,
    sy,
    sw,
    sh,
    x - ax * s,
    y - ay * s,
    sw * s,
    sh * s,
  );
}
export function panel(
  x: number,
  y: number,
  w: number,
  h: number,
  key = "dialog",
) {
  const {
      rect: [sx, sy, sw, sh],
      file,
    } = sprites[key],
    im = pics[file],
    a = 58,
    b = Math.min(30, Math.floor(h * 0.35), w * 0.35);
  const u = [0, a, sw - a, sw],
    v = [0, a, sh - a, sh],
    xx = [0, b, w - b, w],
    yy = [0, b, h - b, h];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
      c.drawImage(
        im,
        sx + u[i],
        sy + v[j],
        u[i + 1] - u[i],
        v[j + 1] - v[j],
        Math.round(x - w / 2) + xx[i],
        Math.round(y - h / 2) + yy[j],
        xx[i + 1] - xx[i],
        yy[j + 1] - yy[j],
      );
}
export function label(
  s: string,
  x: number,
  y: number,
  w: number,
  h = 70,
  key = "dialog",
  size = 29,
) {
  panel(x, y, w, h, key);
  txt(s, x, y, size, ink, w - 38);
}
type Btn = { id: string; x: number; y: number; w: number; h: number };
export let buttons: Btn[] = [],
  held = "",
  released = "",
  releaseTime = -10;
export function hold(id: string) {
  if (!id && held) {
    released = held;
    releaseTime = time;
  }
  held = id;
}
export function hit(p: Pt) {
  return buttons.findLast((b) => near(p, b.x, b.y, b.w, b.h))?.id;
}
export function zone(id: string, x: number, y: number, w: number, h: number) {
  buttons.push({ id, x, y, w: Math.max(64, w), h: Math.max(64, h) });
}
export function btn(
  id: string,
  s: string,
  x: number,
  y: number,
  w: number,
  h = 78,
  gold = false,
  size = 30,
) {
  zone(id, x, y, w, h);
  const down = held === id,
    bounce =
      released === id && time - releaseTime < 0.18
        ? Math.sin((time - releaseTime) * 17) * 3
        : 0;
  label(
    s,
    x,
    y + (down ? 5 : -bounce),
    w,
    h,
    down ? "button_pressed" : gold ? "button_yellow" : "button",
    size,
  );
}
export function top(s: string, icon = "", w = 370) {
  panel(25 + w / 2, 56, w, 80, "title");
  if (icon) sprite(icon, 75, 55, 55, 58);
  txt(s, 25 + w / 2 + (icon ? 29 : 0), 56, 33, ink, w - (icon ? 104 : 48));
}
export function clip(
  x: number,
  y: number,
  w: number,
  h: number,
  fn: () => void,
) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  fn();
  c.restore();
}
