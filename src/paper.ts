import {
  box,
  c,
  clamp,
  clip,
  ink,
  mix,
  pose,
  shadow,
  sprite,
  time,
  txt,
} from "./art";
import {
  CX,
  CY,
  coverage,
  flat,
  gesture,
  icon,
  prefix,
  step,
  thickness,
  white,
  type Carton,
} from "./model";

function opened(m: Carton, w: boolean, ripple: string) {
  const key = prefix(m.kind) + "-milk_open";
  const part = (id: string) =>
    clamp(
      (m.flaps[id] ?? 1) + (ripple === id ? 0.12 * Math.sin(time * 7) ** 2 : 0),
    );
  // Align each cropped part to the printed front, independent of the changing ink bounds.
  if (w) {
    const l = part("roofLeft"),
      r = part("roofRight");
    if ((l === 1 && r === 0) || (l === 0 && r === 1)) {
      const left = l === 1;
      sprite(
        left ? "white_left" : "white_right",
        CX + (left ? -4 : 16),
        391,
        left ? 331 : 341,
        454,
        true,
      );
      return;
    }
    for (const [i, p] of [l, r].entries()) {
      const index = Math.round(p * 7),
        left = i === 0;
      const W = [174, 174, 174, 174, 174, 174, 188, 205][index] * 1.91;
      const center = CX - (index === 7 ? 18 : index === 6 ? 8 : 0);
      clip(left ? 110 : CX, 124, left ? CX - 110 : 266, 214, () => {
        c.translate(CX, 335);
        c.transform(
          1,
          0,
          (left ? 1 : -1) * 0.18 * Math.sin(p * Math.PI),
          1,
          0,
          0,
        );
        c.translate(-CX, -335);
        sprite(pose(key, p), center, 391, W, 454, true);
      });
    }
    clip(100, 338, 550, 300, () =>
      sprite(icon(m.kind), CX, 391, 332.34, 454, true),
    );
  } else {
    for (const [i, id] of [
      "topLeft",
      "topRight",
      "bottomLeft",
      "bottomRight",
    ].entries()) {
      const p = part(id),
        left = i % 2 === 0,
        top = i < 2;
      const W = mix(284, 390, p),
        H = mix(365, 389, p);
      clip(
        left ? 100 : 454,
        top ? 150 : 550,
        left ? 210 : 206,
        top ? 180 : 110,
        () => {
          c.translate(CX, 440);
          c.transform(
            1,
            0,
            (left === top ? 1 : -1) * 0.075 * Math.sin(p * Math.PI),
            1,
            0,
            0,
          );
          c.translate(-CX, -440);
          sprite(pose(key, p), CX, 439, W, H, true);
        },
      );
    }
    clip(310, 195, 144, 472, () =>
      sprite(icon(m.kind), CX, 439, 284, 365, true),
    );
    clip(100, 330, 550, 220, () =>
      sprite(icon(m.kind), CX, 439, 284, 365, true),
    );
  }
}
function pressed(m: Carton, p: number, bend: number, progress: number) {
  const w = m.kind === white,
    key = prefix(m.kind) + "-milk_",
    q = clamp(p + progress);
  const h = w ? 454 - 149 * q : 389 - 51 * q,
    W = w ? 390 - 30 * q : 390 - 49 * q;
  const top = 618 - h,
    edge = clamp(277 + 300 * q, top, 618);
  const base = pose(key + "press", q);
  // A folded strip follows the contact while the paper below it retains its volume.
  for (let y = top; y < 618; y += 8) {
    const k = Math.exp(-(((y - edge) / 36) ** 2)) * Math.sin(q * Math.PI);
    const d = k * (15 + bend);
    clip(100, y, 560, Math.min(8, 618 - y), () =>
      sprite(base, CX + d * 0.18, 618 - h / 2, W - 2 * d, h, true),
    );
  }
  if (q > 0 && q < 1) {
    box(CX, edge, W * 0.81, 6, "#77412450", 3);
    box(CX, edge - 4, W * 0.8, 4, "#fffce9b0", 2);
  }
}
export function drawPaper(
  m: Carton,
  x = CX,
  y = CY,
  scale = 1,
  ripple = "",
  bend = 0,
  progress = 0,
  flatten = 1,
) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.translate(-CX, -CY);
  const w = m.kind === white,
    s = step(m),
    pre = prefix(m.kind),
    p = coverage(m);
  const q = Object.values(m.finishFolds)[0] ?? 1;
  shadow(CX, flat(m) ? 525 : 617, 326, 10 + thickness(m) * 5);
  if (flat(m) && flatten >= 1) sprite(pre + "_flat", CX, CY, 390, 268);
  else if (s === "fold" || flat(m)) {
    const f = flat(m) ? flatten : q;
    const k = pose(pre + "-milk_fold", f);
    const top = w ? 313 : 280,
      h = 618 - top;
    const lift = Math.sin(f * Math.PI);
    clip(100, 220, 570, 310, () => sprite(k, CX, top + h / 2, 355, h, true));
    c.save();
    c.translate(CX, 530);
    c.transform(1, 0, -0.18 * lift, 1 - 0.64 * lift, 0, 0);
    c.translate(-CX, -530);
    clip(100, 530, 570, 120, () => sprite(k, CX, top + h / 2, 355, h, true));
    c.restore();
    if (flat(m)) {
      c.globalAlpha *= clamp((f - 0.34) * 1.6);
      sprite(pre + "_flat", CX, CY, 390, 268);
    }
  } else if (s === "press" && (p || progress)) pressed(m, p, bend, progress);
  else opened(m, w, ripple);
  if (!m.straw.removed) {
    const a = gesture(m, "pull");
    sprite(
      "straw",
      a.x + 9,
      a.y + 12 - (ripple === "pull" ? 7 * Math.sin(time * 8) : 0),
      68,
      151,
      true,
    );
  }
  c.restore();
}
export function guide(
  m: Carton,
  key: string,
  tx: number,
  ty: number,
  hand: boolean,
  phase: number,
) {
  const a = gesture(m, key);
  c.save();
  c.translate(a.x + (key === "pull" ? 60 : 0), a.y);
  c.rotate(Math.atan2(ty - a.y, tx - a.x));
  const length = Math.hypot(tx - a.x, ty - a.y);
  c.lineCap = "round";
  c.lineJoin = "round";
  for (const [width, color] of [
    [19, ink],
    [11, "#ffcf43"],
  ] as const) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(length, 0);
    c.moveTo(length - 22, -18);
    c.lineTo(length, 0);
    c.lineTo(length - 22, 18);
    c.stroke();
  }
  c.restore();
  if (hand)
    sprite(
      "pointer",
      mix(a.x, tx, phase) + 3,
      mix(a.y, ty, phase) + 31,
      58,
      70,
    );
}
export function comparison(stack: Carton[]) {
  for (let i = 0; i < 4; i++) {
    const k = prefix(stack[i].kind);
    sprite(k + "_side_full", 228, 524 - i * 85, 227, 126);
    sprite(k + "_side_flat", 563, 525 - i * 34, 227, 87);
  }
  txt("4개", 228, 632, 32, ink, 200, 7);
  txt("같은 4개!", 563, 632, 32, ink, 216, 7);
  txt("→", 418, 440, 63, ink, 110, 8);
}
