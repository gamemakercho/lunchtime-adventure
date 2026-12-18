import {
  time,
  txt,
  box,
  btn,
  ink,
  panel,
  actor,
  top,
  sprite,
  shadow,
  label,
  clamp,
  ease,
  bg,
  c,
  zone,
  near,
  mix,
  anim,
  type Pt,
} from "./art";
import { song, tone } from "./sound";
import { white, banana, name, icon, rules, type Run } from "./model";
const food: Record<string, string> = {
  rice: "밥",
  soup: "국",
  egg: "달걀말이",
  spinach: "시금치",
  kimchi: "깍두기",
  tofu: "두부",
};
const pitch: Record<string, number> = {
  rice: 523,
  soup: 587,
  egg: 659,
  spinach: 784,
  kimchi: 880,
  tofu: 988,
};
const trayPos = [
  [-0.294, -0.18],
  [0, -0.18],
  [0.294, -0.18],
  [-0.137, 0.14],
  [0.249, 0.14],
];
const loc = (i: number, x: number, y: number, w: number) => ({
  x: x + trayPos[i][0] * w,
  y: y + trayPos[i][1] * w,
});
function tray(
  run: Run,
  x: number,
  y: number,
  w: number,
  portions: Record<string, number> = {},
  active = false,
  beat = "",
) {
  sprite("tray", x, y, w, w * 0.732, true);
  run.meals.forEach((k, i) => {
    const p = loc(i, x, y, w),
      n = portions[k] ?? 2;
    if (!k || !n) return;
    const width =
      w *
      (i < 3 ? 0.255 : i === 3 ? 0.364 : 0.294) *
      (n === 1 ? 0.74 : 1) *
      (k === beat ? 1.1 : 1);
    sprite(k, p.x, p.y, width, width * 0.8);
    if (active)
      zone(
        "bite" + i,
        p.x,
        p.y,
        w * (i < 3 ? 0.28 : 0.34),
        w * (i < 3 ? 0.245 : 0.31),
      );
  });
}
export class Meal {
  stage: "choose" | "serve" | "eat" | "return" | "done" = "choose";
  x = 640;
  drag?: Pt;
  offset = 0;
  slot = 0;
  elapsed = 0;
  ready = false;
  progress = 0;
  message = "";
  until = 0;
  given = -2;
  fromX = 0;
  filled = -1;
  portions: Record<string, number> = {};
  phrase: string[] = [];
  eatTime = -5;
  playTime = -5;
  start = time;
  current = "";
  carrying = "";
  origin = { x: 0, y: 0 };
  easing?: { start: number; key: string; p: Pt; from: Pt };
  constructor(
    public run: Run,
    public go: (id: string) => void,
  ) {
    run.meals = ["", "", "", "rice", "soup"];
  }
  say(s: string, d = 1.7) {
    this.message = s;
    this.until = time + d;
  }
  get offer() {
    return ["egg", "spinach", "egg", "kimchi"][this.slot % 4];
  }
  get target() {
    return [563, 727, 616, 693][this.slot % 4];
  }
  get filledCount() {
    return this.run.meals.filter(Boolean).length - 2;
  }
  next() {
    this.slot++;
    this.elapsed = 0;
    this.progress = 0;
    this.ready = false;
    if (this.run.meals.includes(this.offer))
      this.say("이건 받았지. 다음 반찬은 뭘까?", 1.9);
  }
  give(k: string, i: number) {
    const r = this.run;
    if (i < 0 || r.meals.includes(k) || r.meals[i]) return;
    r.meals[i] = k;
    this.fromX = this.target;
    this.given = time;
    this.filled = i;
    tone(1160, 0.11, 0.05, 0, 780, "triangle");
    tone(1360, 0.105, 0.041, 0.064, 980);
    this.say(food[k] + " 한 칸 성공!", 1.1);
    if (this.filledCount === 3) r.stars.add("serving");
    else this.next();
  }
  startEating() {
    this.stage = "eat";
    this.until = 0;
    this.run.meals.forEach((k) => (this.portions[k] = this.run.little ? 1 : 2));
  }
  startReturn() {
    this.stage = "return";
    this.until = 0;
    this.drag = undefined;
  }
  action(id: string) {
    const r = this.run;
    if (id === "none" || id === white || id === banana) {
      r.choice = id === "none" ? null : id;
      this.stage = "serve";
      this.say("식판을 끌어 빈칸을 맞춰 봐!", 3);
      return;
    }
    if (id === "little") r.little = !r.little;
    if (id === "alternative") {
      const i = r.meals.indexOf("");
      if (i >= 0 && !r.meals.includes("tofu")) {
        r.alternative = true;
        this.give("tofu", i);
      }
    }
    if (id === "pass") {
      r.skipped.push(this.offer);
      this.next();
      tone(400);
    }
    if (id === "seatMap" && this.filledCount === 3) this.go("seat");
    if (id === "pictures") {
      r.pictures = !r.pictures;
      this.say(
        r.pictures
          ? "그림만 눌러도 소절이 완성돼."
          : "한입씩 원하는 메뉴를 골라 봐.",
      );
    }
    if (id.startsWith("bite")) this.bite(r.meals[+id.slice(4)]);
    if (id === "endMeal") {
      r.left = r.meals.filter((k) => this.portions[k] > 0);
      this.go("milk");
    }
  }
  bite(k: string) {
    const r = this.run;
    if (
      time - this.eatTime < 0.52 ||
      time - this.playTime < 1.48 ||
      !this.portions[k]
    )
      return;
    this.current = k;
    this.eatTime = time;
    if (!r.pictures) this.portions[k]--;
    tone(pitch[k], 0.3, 0.064, 0, pitch[k], "triangle");
    if (!this.phrase.includes(k)) this.phrase.push(k);
    else this.say("다른 메뉴로 다음 음표를 채워 봐.");
    if (!r.notes.includes(k)) r.notes.push(k);
    const available = r.meals.filter(
      (f) => this.portions[f] && !this.phrase.includes(f),
    );
    if (this.phrase.length >= 3 || !available.length) {
      this.playTime = time;
      this.until = 0;
      if (!r.stars.has("rhythm")) r.stars.add("rhythm");
      this.phrase.forEach((n, i) =>
        tone(pitch[n], 0.5, 0.073, 0.49 + 0.32 * i),
      );
    }
  }
  down(p: Pt) {
    if (
      this.stage === "serve" &&
      this.filledCount < 3 &&
      near(p, this.x, 584, 602, 427)
    ) {
      this.drag = p;
      this.offset = this.x - p.x;
      this.ready = true;
    }
    if (this.stage === "return") {
      const a = this.items()
        .reverse()
        .find((o) => near(p, o.x, o.y, o.w, o.h));
      if (a) {
        this.drag = p;
        this.carrying = a.key;
        this.origin = a;
        this.until = 0;
      }
    }
  }
  move(p: Pt) {
    if (!this.drag) return;
    this.drag = p;
    if (this.stage === "serve") this.x = clamp(p.x + this.offset, 274, 1006);
  }
  up(p: Pt) {
    if (!this.drag) return;
    this.move(p);
    if (this.stage === "return") this.drop(p);
    this.cancel();
  }
  cancel() {
    this.drag = undefined;
    this.carrying = "";
  }
  render(dt: number) {
    if (this.stage === "choose" || this.stage === "serve") this.serve(dt);
    else if (this.stage === "eat") this.eat();
    else this.returns();
  }
  serve(dt: number) {
    const r = this.run;
    bg("serving");
    top("밈청이의 세 칸 배식", "", 388);
    const choose = this.stage === "choose",
      done = this.filledCount === 3;
    if (choose) {
      sprite(anim("frog_serve"), 640, 225, 236, 241);
      label("오늘은 어떤 우유로 할까?", 641, 379, 603, 85, "dialog", 36);
      for (const [i, k] of [white, banana, null].entries()) {
        const x = 295 + i * 345;
        sprite(k ? icon(k) : "rabbit_eat_7", x, 530, 176, 196);
        btn(
          k || "none",
          k ? name(k) : "마시지 않기",
          x,
          698,
          300,
          91,
          i === 0,
          32,
        );
        zone(k || "none", x, 537, 270, 216);
      }
      return;
    }
    if (!done) {
      this.elapsed += dt;
      const i = [0, 1, 2].find(
        (i) =>
          Math.abs(loc(i, this.x, 584, 510).x - this.target) < 51 &&
          !r.meals[i],
      );
      this.progress =
        this.ready &&
        this.elapsed > 0.58 &&
        i !== undefined &&
        !r.meals.includes(this.offer)
          ? this.progress + dt
          : 0;
      if (this.progress > 0.41 && i !== undefined) this.give(this.offer, i);
      else if (this.elapsed > 5.2) {
        r.skipped.push(this.offer);
        this.next();
      }
    }
    label("반찬 " + this.filledCount + " / 3", 526, 55, 184, 73, "title", 27);
    const x = this.target;
    sprite(anim("frog_serve", time * 0.65), done ? 640 : x + 95, 192, 201, 208);
    for (const [i, k] of ["rice", "soup", "egg", "spinach", "kimchi"].entries())
      sprite("bin_" + k, 141 + i * 250, 331, 201, 138);
    if (!done) {
      sprite("tongs", x - 12, 177, 113, 95);
      sprite(this.offer, x - 55, 218 + Math.sin(time * 5) * 6, 103, 82);
      btn(
        "little",
        r.little ? "적게 받기 ✓" : "적게 받기",
        153,
        148,
        246,
        73,
        r.little,
        27,
      );
      if (!r.alternative)
        btn("alternative", "두부로 대체", 153, 230, 246, 73, false, 26);
      btn("pass", "다음 반찬", 1107, 224, 255, 76, true, 27);
      label(food[this.offer], 1107, 144, 247, 66, "title", 28);
    }
    const portions: Record<string, number> = r.little
      ? Object.fromEntries(r.meals.map((k) => [k, 1]))
      : {};
    if (time - this.given < 0.32) portions[r.meals[this.filled]] = 0;
    tray(r, this.x, 584, 510, portions);
    for (const d of [-1, 1]) {
      c.save();
      c.translate(this.x + d * 252, 650);
      c.scale(-d, 1);
      c.rotate(-0.32);
      sprite("pointer", 0, 0, 85, 108);
      c.restore();
    }
    if (time - this.given < 0.32) {
      const p = loc(this.filled, this.x, 584, 510),
        f = ease((time - this.given) / 0.32);
      sprite(
        r.meals[this.filled],
        mix(this.fromX, p.x, f),
        mix(229, p.y, f),
        133,
        94,
      );
    }
    if (!done) {
      box(x, 493, 148, 128, "#ffec8117", 24, "#fff6c9", 7);
      box(x, 493, 158, 139, "#ffffff00", 27, ink, 3);
      const f = clamp(this.progress / 0.41);
      if (f) box(x - 61 + 61 * f, 423, 122 * f, 13, "#64d485", 5, ink);
      txt("▼", x, 407, 39, "#ffcd42", 60, 6);
      const left = this.x >= 640;
      label(
        time < this.until
          ? this.message
          : r.meals.includes(this.offer)
            ? "이미 받았어!"
            : "빈칸을 맞춰 봐.",
        left ? 174 : 1106,
        721,
        320,
        88,
        "dialog",
        25,
      );
      box(878, 55, 313, 18, "#fff1c9", 9, ink);
      const w = Math.max(1, 306 * (1 - this.elapsed / 5.2));
      box(725 + w / 2, 55, w, 12, "#6cc59a", 6);
    } else {
      label("세 칸 완성!", 853, 56, 283, 75, "button_yellow", 31);
      btn(
        "seatMap",
        "자리 찾기",
        this.x >= 640 ? 176 : 1104,
        684,
        306,
        104,
        true,
        34,
      );
    }
  }
  eat() {
    const r = this.run,
      playing = time - this.playTime < 1.48,
      chew = time - this.eatTime < 0.52;
    if (!playing && this.playTime > 0) {
      this.phrase = [];
      this.playTime = -5;
      this.say(
        r.notes.length < 5 ? "다른 메뉴도 살펴볼까?" : "또 한 소절 해 볼까?",
        2.7,
      );
    }
    bg("table");
    top("한입씩 골고루", "", 324);
    const bounce = playing
      ? Math.abs(Math.sin((time - this.playTime) * 9.8)) * 22
      : 0;
    for (const [x, k] of [
      [274, "frog_serve_1"],
      [1005, "dog_react_3"],
    ] as const)
      sprite(k, x, 211 - bounce, 171, 170);
    sprite(
      "rabbit_eat_" +
        (chew && !r.pictures
          ? Math.min(7, Math.floor((time - this.eatTime) * 15))
          : playing
            ? 7
            : 0),
      640,
      195,
      217,
      233,
    );
    const active = playing
      ? this.phrase[Math.floor((time - this.playTime - 0.49) / 0.32)]
      : chew
        ? this.current
        : "";
    tray(r, 640, 487, 580, this.portions, true, active);
    if (r.choice) sprite(icon(r.choice), 1110, 467, 161, 200);
    panel(560, 56, 356, 77, "title");
    for (let i = 0; i < 3; i++) {
      const f = this.phrase[i],
        x = 449 + 109 * i;
      if (f) {
        sprite(f, x - 14, 55, 55, 45);
        txt(
          "♪",
          x + 24,
          active === f ? 46 : 53,
          active === f ? 45 : 34,
          "#29835c",
        );
      } else txt("♪", x, 56, 36, "#bda68d");
    }
    btn(
      "pictures",
      r.pictures ? "한입 먹기" : "그림으로",
      174,
      515,
      242,
      85,
      r.pictures,
      29,
    );
    btn("endMeal", "식사 마치기", 1103, 703, 283, 91, true, 31);
    label(
      playing
        ? "♪  내 소절 완성!  ♪"
        : this.until > time
          ? this.message
          : r.pictures
            ? "먹지 않고 그림 세 개를 골라도 돼."
            : "서로 다른 세 가지로 리듬을 만들자!",
      477,
      747,
      862,
      80,
    );
  }
  items() {
    const r = this.run;
    const items = [{ key: "tray", x: 330, y: 600, w: 441, h: 331 }];
    if (r.left.length && !r.returned.includes("food")) {
      for (const k of r.left) {
        const i = r.meals.indexOf(k),
          p = loc(i, 330, 600, 441);
        items.push({ key: "food", ...p, w: i < 3 ? 115 : 133, h: 98 });
      }
    }
    for (const [i, key] of ["spoon", "chopsticks"].entries())
      if (!r.returned.includes(key))
        items.push({ key, x: 668 + i * 198, y: 599, w: 153, h: 190 });
    return items;
  }
  targets() {
    const list = [{ key: "food", x: 190, y: 267, title: "잔반", k: "waste" }];
    if (rules.sharedTools)
      list.push({ key: "tools", x: 521, y: 271, title: "수저", k: "utensils" });
    else
      list.push(
        { key: "spoon", x: 415, y: 271, title: "숟가락", k: "utensils" },
        { key: "chopsticks", x: 638, y: 271, title: "젓가락", k: "utensils" },
      );
    return [
      ...list,
      { key: "tray", x: 1047, y: 273, title: "식판", k: "tray_stack" },
    ];
  }
  drop(p: Pt) {
    const k = this.carrying,
      r = this.run;
    const t = this.targets().find((o) =>
      near(p, o.x, o.y, o.key === "tray" ? 342 : 210, 258),
    );
    const todo = this.items().map((a) => a.key);
    const kind = (key: string) =>
      ["spoon", "chopsticks"].includes(key) ? "tools" : key;
    const next = rules.returnOrder.find((group) =>
      todo.some((a) => kind(a) === group),
    );
    if (t && t.key === (rules.sharedTools ? kind(k) : k) && kind(k) === next) {
      r.returned.push(k);
      this.easing = undefined;
      this.say(k === "food" ? "남은 음식 정리 끝!" : "달그락!", 1.2);
      tone(k === "food" ? 350 : 1100, 0.13, 0.046, 0, 620);
      if (k === "tray") {
        r.stars.add("return");
        this.stage = "done";
        this.start = time;
        song([659, 784, 1046]);
      }
    } else {
      this.easing = { key: k, p: this.origin, from: p, start: time };
      if (t) {
        r.returnMistake = true;
        this.say(
          k === "tray"
            ? "까누  “어? 달그락 소리가 나는데?”"
            : next === "food"
              ? "남은 음식부터 정리해 봐."
              : "표시를 보고 다시 놓아 봐.",
        );
        tone(240, 0.19);
      }
    }
  }
  returns() {
    const r = this.run;
    if (this.stage === "done") {
      const t = time - this.start;
      bg("table");
      const x = mix(22, 1410, clamp(t / 2.7));
      sprite("dog_happy", x, 454 + 6 * Math.sin(t * 19), 235, 249);
      sprite("crate_closed", x + 205, 521, 251, 191);
      label("딸깍! 내 자리 정리 끝!", 640, 187, 653, 99, "button_yellow", 38);
      if (t > 2.75) this.go("result");
      return;
    }
    bg("return");
    top("마지막 딸깍", "", 329);
    sprite(
      "dog_react_" + (this.until > time && r.returnMistake ? 0 : 3),
      823,
      177,
      158,
      173,
    );
    for (const o of this.targets()) {
      const tray = o.key === "tray";
      sprite(o.k, o.x, o.y, tray ? 318 : 179, tray ? 220 : 191);
      label(o.title, o.x, 385, tray ? 241 : 182, 63, "title", 27);
    }
    const k = this.carrying,
      d = this.drag;
    const pos = (key: string, base: Pt) => {
      if (d && key === k) return d;
      if (this.easing?.key === key) {
        const f = ease((time - this.easing.start) / 0.19);
        return {
          x: mix(this.easing.from.x, base.x, f),
          y: mix(this.easing.from.y, base.y, f),
        };
      }
      return base;
    };
    const t = pos("tray", { x: 330, y: 600 });
    sprite("tray", t.x, t.y, 441, 331, true);
    this.items().forEach((o) => {
      if (o.key === "tray" || o.key === "food") return;
      const p = pos(o.key, o);
      sprite(o.key, p.x, p.y, o.w, o.h);
    });
    if (!r.returned.includes("food"))
      r.left.forEach((f, i) => {
        const p = loc(r.meals.indexOf(f), t.x, t.y, 441),
          a = pos("food", p);
        const n = this.portions[f] === 1 ? 0.77 : 1;
        sprite(f, a.x + (d && k === "food" ? i * 4 : 0), a.y, 110 * n, 85 * n);
      });
    label(
      time < this.until
        ? this.message
        : this.items().length === 1
          ? "식판을 딱 맞춰 포개 봐."
          : "남은 물건을 끌어 제자리에 놓아 줘.",
      894,
      739,
      725,
      83,
      "dialog",
      28,
    );
  }
}
