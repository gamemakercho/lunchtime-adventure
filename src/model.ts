import { clamp, near, type Pt } from "./art";
export type Kind = "gableTop" | "brickStraw";
export type Rules = {
  requiredFlaps: Record<Kind, string[]>;
  requiredFinish: Record<Kind, string[]>;
  preparedStates: Record<Kind, { straw: boolean }>;
  destinations: Record<Kind, string>;
  destinationLabels: Record<string, string>;
  strawTarget: string;
  sharedTools: boolean;
  returnOrder: string[];
};
export let rules: Rules;
export function configure(r: Rules) {
  const order = r.returnOrder;
  if (
    order.length !== 3 ||
    !order.includes("food") ||
    !order.includes("tools") ||
    order[2] !== "tray"
  )
    throw new Error("반납 순서에서 식판은 마지막이어야 합니다.");
  const targets = Object.values(r.destinations);
  if (
    targets.includes("trash") ||
    targets.includes(r.strawTarget) ||
    r.strawTarget === "trash" ||
    [...targets, "trash", r.strawTarget].some((id) => !r.destinationLabels[id])
  )
    throw new Error("수거 위치와 이름을 확인하세요.");
  for (const k of [white, banana]) {
    if (
      r.requiredFinish[k].length > 1 ||
      !r.requiredFlaps[k].every((f) =>
        (k === white
          ? ["roofLeft", "roofRight"]
          : ["topLeft", "topRight", "bottomLeft", "bottomRight"]
        ).includes(f),
      )
    )
      throw new Error("팩 모양 설정을 확인하세요.");
  }
  rules = r;
}
export const white: Kind = "gableTop",
  banana: Kind = "brickStraw";
export const name = (k: Kind) => (k === white ? "흰 우유" : "바나나 우유");
export const prefix = (k: Kind) => (k === white ? "white" : "banana");
export const icon = (k: Kind) => prefix(k) + "-milk_open_0";
const record = (keys: string[], value: number): Record<string, number> =>
  Object.fromEntries(keys.map((k) => [k, value]));
export function carton(kind: Kind, id: string, flat = false) {
  const present = rules.preparedStates[kind].straw;
  return {
    kind,
    id,
    preparedEmpty: true,
    straw: {
      present,
      pull: +flat,
      removed: flat || !present,
      sorted: flat || !present,
    },
    flaps: record(rules.requiredFlaps[kind], +flat),
    pressMask: Array<boolean>(8).fill(flat),
    finishFolds: record(rules.requiredFinish[kind], +flat),
    targetId: rules.destinations[kind],
    deposited: false,
    firstCommittedAction: "",
    usedHint: false,
    hints: [] as string[],
    corrected: false,
    retries: 0,
  };
}
export type Carton = ReturnType<typeof carton>;
export const coverage = (m: Carton) => m.pressMask.filter(Boolean).length / 8;
export const complete = (d: Record<string, number>) =>
  Object.values(d).every((v) => v === 1);
export const canPress = (m: Carton) =>
  m.preparedEmpty && complete(m.flaps) && m.straw.removed;
export const flat = (m: Carton) =>
  canPress(m) && coverage(m) >= 0.85 && complete(m.finishFolds);
export const canDeposit = (m: Carton, id: string) =>
  flat(m) && m.straw.sorted && id === m.targetId && !m.deposited;
export const thickness = (m: Carton) =>
  flat(m)
    ? 1
    : coverage(m) > 0 || Object.values(m.flaps).some((p) => p > 0)
      ? 2
      : 4;
export function step(m: Carton) {
  if (m.deposited) return "lid";
  if (!m.straw.removed) return "pull";
  if (!m.straw.sorted) return "sort";
  if (!complete(m.flaps)) return "open";
  if (coverage(m) < 0.85) return "press";
  if (!complete(m.finishFolds)) return "fold";
  return "drop";
}
export function repairPuzzle(
  kind: Kind = Math.random() < 0.5 ? white : banana,
  at = Math.floor(Math.random() * 3),
  defect = "",
) {
  const group = [0, 1, 2].map((i) => carton(kind, "repair" + i, true)),
    m = group[at];
  const choose = (a: string[]) => a[Math.floor(Math.random() * a.length)];
  const options = [
    "press",
    ...(Object.keys(m.flaps).length ? ["open"] : []),
    ...(Object.keys(m.finishFolds).length ? ["fold"] : []),
    ...(m.straw.present ? ["pull"] : []),
  ];
  switch (defect || choose(options)) {
    case "pull":
      Object.assign(m.straw, { pull: 0, removed: false, sorted: false });
      break;
    case "open":
      m.flaps[choose(Object.keys(m.flaps))] = 0;
      break;
    case "press":
      m.pressMask.fill(false);
      break;
    case "fold":
      m.finishFolds[Object.keys(m.finishFolds)[0]] = 0;
      break;
  }
  return group;
}
export function commit(m: Carton, action: string, wrong = false) {
  m.firstCommittedAction ||= action;
  if (wrong) {
    m.corrected = true;
    m.retries++;
  }
}
export function destinations() {
  const ids = [...new Set(Object.values(rules.destinations))];
  const bins = ids.map((id, i) => ({
    id,
    x: ids.length === 1 ? 938 : 820 + i * 274,
    y: 485,
    w: 284,
    h: 234,
    crate: true,
  }));
  return [
    ...bins,
    {
      id: rules.strawTarget,
      x: ids.length === 1 ? 695 : 698,
      y: ids.length === 1 ? 521 : 259,
      w: 158,
      h: 165,
      crate: false,
    },
    {
      id: "trash",
      x: ids.length === 1 ? 1170 : 1175,
      y: ids.length === 1 ? 521 : 259,
      w: 158,
      h: 165,
      crate: false,
    },
  ];
}
export function binAt(p: Pt, w = 0, h = 0) {
  const bins = destinations(),
    inside = bins.find((b) => near(p, b.x, b.y, b.w, b.h));
  if (inside || !w || !h) return inside;
  const overlap = (a: number, b: number, d: number) =>
    clamp((a + b) / 2 - Math.abs(d), 0, Math.min(a, b));
  return bins.find(
    (b) =>
      overlap(b.w, w, p.x - b.x) * overlap(b.h, h, p.y - b.y) >= 0.45 * w * h,
  );
}
export const CX = 382,
  CY = 416;
export function gesture(m: Carton, key: string) {
  const left = key.endsWith("Left"),
    bottom = key.startsWith("bottom"),
    d = left ? -1 : 1,
    w = m.kind === white;
  if (key === "pull")
    return {
      x: 389,
      y: 207 - 86 * m.straw.pull,
      dx: 0,
      dy: -94,
      w: 100,
      h: 148,
    };
  if (key === "sort") return { x: 120, y: 485, dx: 0, dy: 0, w: 116, h: 206 };
  if (key === "press")
    return {
      x: CX,
      y: Math.min(532, 277 + coverage(m) * 300),
      dx: 0,
      dy: 298 * (1 - coverage(m)),
      w: 292,
      h: 194,
    };
  if (key in m.finishFolds)
    return {
      x: CX,
      y: 577 - 45 * m.finishFolds[key],
      dx: 0,
      dy: -108,
      w: 320,
      h: 142,
    };
  if (key in m.flaps)
    return {
      x: CX + d * ((w ? 100 : 121) + m.flaps[key] * 48),
      y: bottom ? 576 : w ? 252 : 296,
      dx: d * 111,
      dy: 0,
      w: w ? 172 : 125,
      h: w ? 168 : 122,
    };
  return { x: CX, y: CY, dx: 0, dy: 0, w: 405, h: 455 };
}
export function actionKey(m: Carton) {
  const s = step(m);
  if (s === "open") return Object.keys(m.flaps).find((k) => m.flaps[k] < 1)!;
  if (s === "fold")
    return Object.keys(m.finishFolds).find((k) => m.finishFolds[k] < 1)!;
  return s;
}
export function grab(m: Carton, p: Pt) {
  const s = step(m);
  if (s === "lid") return "";
  for (const key of s === "open" ? Object.keys(m.flaps) : [actionKey(m)]) {
    const a = gesture(m, key);
    if (near(p, a.x, a.y, a.w, a.h) && m.flaps[key] !== 1) return key;
  }
  return near(p, CX, CY, 356, flat(m) ? 275 : 430) ? "drop" : "";
}
// Preview changes are isolated from committed progress until pointerup.
export function project(m: Carton, key: string, from: Pt, to: Pt) {
  const a = gesture(m, key),
    dx = to.x - from.x,
    dy = to.y - from.y;
  if (key === "drop" || key === "sort") return m;
  const length = Math.hypot(a.dx, a.dy);
  if (Math.abs(dx * a.dy - dy * a.dx) > 56 * length) return m;
  const delta = (dx * a.dx + dy * a.dy) / (length * length);
  const out = structuredClone(m);
  if (key === "press") {
    if (dy <= 0 || from.y > 330 + coverage(m) * 300) return m;
    const bottom = Math.min(to.y, 273 + coverage(m) * 300 + dy + 24);
    for (let i = 0; i < 8; i++) {
      const y = 279 + (i + 0.5) * 38;
      if (from.y <= y + 32 && bottom >= y && (i === 0 || out.pressMask[i - 1]))
        out.pressMask[i] = true;
    }
  } else if (key === "pull") out.straw.pull = clamp(m.straw.pull + delta);
  else {
    const field = key in m.flaps ? "flaps" : "finishFolds";
    out[field][key] = clamp(m[field][key] + delta);
  }
  return out;
}
export function snap(m: Carton, key: string) {
  if (key === "pull" && m.straw.pull >= 0.78) {
    m.straw.pull = 1;
    m.straw.removed = true;
    return true;
  }
  if (key === "press") return coverage(m) >= 0.85;
  for (const d of [m.flaps, m.finishFolds])
    if (d[key] >= 0.78) {
      d[key] = 1;
      return true;
    }
  return false;
}
export function newRun() {
  return {
    runId: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    stars: new Set<string>(),
    milk: [] as Carton[],
    choice: null as Kind | null,
    rank: 1,
    cut: false,
    meals: [] as string[],
    left: [] as string[],
    little: false,
    alternative: false,
    notes: [] as string[],
    pictures: false,
    returned: [] as string[],
    returnMistake: false,
    walkErrors: [0, 0],
    firstQueue: "",
    skipped: [] as string[],
  };
}
export type Run = ReturnType<typeof newRun>;
export function result(r: Run) {
  const last = r.milk[3];
  return {
    ...structuredClone(r),
    stars: [...r.stars],
    count: r.stars.size,
    folded: last ? flat(last) : false,
    independent: !!(
      last?.deposited &&
      flat(last) &&
      last.firstCommittedAction &&
      !last.usedHint &&
      !last.corrected
    ),
  };
}
