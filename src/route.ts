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
  held,
  near,
  mix,
  pics,
  backgrounds,
  type Pt,
} from "./art";
import { song, tone } from "./sound";
import type { Run } from "./model";
const names = ["rabbit", "cat", "bear", "squirrel"];
const friends = ["bear", "cat", "squirrel"];
const length = 1190;
const makeWalker = (offset: number) => ({
  at: offset,
  risk: 0,
  stop: 0,
  speed: 44,
  warned: false,
  trip: false,
  stable: 0,
  stops: 0,
});
type Walker = ReturnType<typeof makeWalker>;
export function walk(w: Walker, dt: number) {
  if (w.stop > 0) {
    w.stop = Math.max(0, w.stop - dt);
    w.speed = 42;
    return;
  }
  w.at += dt * w.speed;
  if (w.speed >= 80) {
    w.stable = 0;
    w.risk += dt * (0.58 + (w.speed - 80) * 0.03);
  } else {
    w.stable += dt;
    w.risk = Math.max(0, w.risk - dt * 0.57);
  }
  if (w.risk >= 0.52) w.warned = true;
  if (w.risk <= 0.1) w.warned = false;
  if (w.risk >= 1.45) {
    w.trip = w.at > length;
    w.stop = w.trip ? 1.2 : 1.5;
    w.warned = false;
    w.stops++;
    w.risk = 0;
    w.stable = 0;
  }
}
export class Route {
  mode: "title" | "walk" | "queue" | "seat" | "back" = "title";
  team = [0, 45, 26, 8].map(makeWalker);
  elapsed = 0;
  foot = 0;
  stage = 0;
  start = time;
  constructor(
    public run: Run,
    public go: (id: string) => void,
  ) {}
  action(id: string) {
    if (id === "start") {
      this.mode = "walk";
      this.start = time;
      song([784, 659, 698, 523], 0.235);
    }
    if (id === "seat" || id === "back") {
      this.walkTo(id === "seat" ? 1320 : 1972, 602, id);
    }
  }
  race(dt: number) {
    const r = this.team[0],
      seg = this.stage;
    this.elapsed += dt;
    if (seg < 2) {
      r.speed = clamp(r.speed + dt * (held === "fast" ? 25 : -14), 42, 100);
      this.team.forEach((w, i) => {
        const prev = w.stops;
        if (i)
          w.speed =
            i === 1
              ? this.elapsed % 10 < 3.3
                ? 93
                : 60
              : i === 2
                ? 57 + 5 * Math.sin(this.elapsed)
                : 49 + 4 * Math.sin(this.elapsed * 2);
        walk(w, dt);
        if (w.stops !== prev) {
          if (!i) {
            this.run.walkErrors[seg]++;
            tone(313, 0.25, 0.07, 0, 142);
          } else tone(280, 0.12, 0.024);
        }
      });
      if (this.elapsed > this.foot && !r.stop) {
        this.foot = this.elapsed + 16 / r.speed;
        tone(135, 0.078, 0.023, 0, 76, "triangle");
      }
      this.run.rank = 1 + this.team.slice(1).filter((w) => w.at > r.at).length;
      if (r.at >= (seg + 1) * length && !r.stop) {
        if (r.stable >= 1.65) this.run.stars.add("walk" + seg);
        this.stage++;
        this.start = time;
        r.stable = 0;
        if (this.stage === 2) song([523, 659, 784]);
      }
    } else if (time - this.start > 1.95) {
      this.map("queue");
      return;
    }
    const outdoor = this.stage === 1,
      entry = this.stage >= 2,
      p = entry
        ? clamp((time - this.start) / 1.95)
        : r.at / length - this.stage;
    const zoom = entry
      ? 1 + 1.55 * p * p
      : 1 + p * (outdoor ? 0.96 : 0.62) + 0.016 * Math.sin(r.at / 41);
    bg(entry ? "entrance" : outdoor ? "outdoor" : "corridor", zoom, 0.5, 0.47);
    // Perspective markers move with distance, never with frame count.
    if (!entry)
      for (let i = 0; i < 7; i++) {
        const f = ((i + r.at / 64) % 7) / 7,
          y = 459 + 368 * f * f;
        for (const d of [-1, 1])
          box(
            640 + d * (183 + 390 * f * f),
            y,
            9 + 21 * f,
            3 + 4 * f,
            "#fff8dba6",
            3,
          );
      }
    const warn = this.team.some((w) => w.warned || w.stop > 0);
    if (!outdoor && !entry) {
      const teacherX = 943 - 48 * p;
      shadow(teacherX, 537, 111);
      actor(
        warn ? "owl_warn" : "owl_watch",
        teacherX,
        537,
        warn ? 166 : 147,
        warn ? 0.76 : time,
      );
    }
    const rows = this.team
      .map((w, i) => {
        const distance = clamp((w.at - r.at) / 400, -0.8, 1);
        const y =
          636 - distance * (distance < 0 ? 82 : 204) - (entry ? 201 * p : 0);
        const h =
          (i ? 196 : 246) * (1 - distance * 0.42) * (entry ? 1 - p * 0.62 : 1);
        const x =
          640 +
          [0, 246, -255, -448][i] *
            (1 - distance * 0.37) *
            (entry ? 1 - 0.86 * p : 1);
        return { w, i, x, y, h };
      })
      .sort((a, b) => a.y - b.y);
    for (const { w, i, x, y, h } of rows) {
      const key =
        names[i] +
        "_" +
        (w.stop && !i
          ? w.trip
            ? "trip_recover"
            : "caught"
          : w.speed >= 80
            ? "run"
            : !i && w.speed >= 60
              ? "brisk_walk"
              : "walk");
      shadow(x, y, h * 0.61, h * 0.105);
      actor(
        key,
        x,
        y,
        h,
        w.stop
          ? i
            ? 0
            : clamp(1 - w.stop / (w.trip ? 1.2 : 1.5)) * 0.79
          : w.at / 53,
      );
      if (w.stop && i) label("잠깐!", x, y - h - 19, 125, 55, "warning", 23);
    }
    top(
      entry ? "급식실 도착!" : outdoor ? "별관으로 가는 길" : "본관 복도",
      "",
      305,
    );
    panel(599, 56, 504, 77, "title");
    box(555, 55, 326, 24, "#efd3ab", 12, ink);
    const progress = clamp(r.at / (2 * length));
    if (progress > 0.01)
      box(395 + 159 * progress, 55, 318 * progress, 16, "#5eb88c", 8);
    sprite("rabbit_walk_0", 397 + 315 * progress, 51, 64, 64);
    txt(this.run.rank + "번째", 779, 56, 26);
    if (entry) return;
    const warning = r.stop
      ? r.trip
        ? "앗, 발이 꼬였어!"
        : "복도에서는 걸어요!"
      : r.warned
        ? "조금만 천천히!"
        : r.speed >= 80
          ? "뛰면 위험해!"
          : this.run.walkErrors[seg] && r.stable < 1.65
            ? "잠깐 걸으면 다시 안전해져."
            : this.elapsed < 5
              ? "가속을 누르고, 빠른 걸음에서 떼 봐."
              : "";
    if (warning)
      label(
        warning,
        640,
        166,
        592,
        76,
        r.stop || r.warned ? "warning" : "dialog",
        29,
      );
    panel(441, 716, 824, 136, "dialog");
    const v = Math.round(r.speed);
    txt(v, 117, 698, 48);
    txt(
      r.speed < 60 ? "걷기" : r.speed < 80 ? "빠른 걸음" : "뛰기",
      117,
      746,
      25,
    );
    const x = 203,
      w = 601;
    box(x + w / 2, 701, w + 10, 41, ink, 10);
    for (const [f, p, col, word] of [
      [0.3, 0.6, "#83cf8c", "걷기"],
      [0.7, 0.2, "#ffd363", "빠른 걸음"],
      [0.9, 0.2, "#f4806f", "뛰기"],
    ] as const) {
      box(x + w * f, 701, w * p - 3, 31, col, 4);
      txt(word, x + w * f, 746, 23);
    }
    const tip = x + (w * r.speed) / 100;
    box(tip, 700, 19, 51, "#fff9ee", 7, ink, 4);
    for (const [i, offset] of [-9, 9].entries()) {
      c.save();
      c.translate(259 + offset, 700 + (i ? 4 : -4));
      c.rotate(i ? 0.4 : -0.4);
      box(0, 0, 10, 18, ink, 5);
      c.restore();
    }
    btn(
      "fast",
      held === "fast" ? "가속 중" : "가속",
      1064,
      709,
      351,
      141,
      true,
      45,
    );
  }
  pos = { x: 1942, y: 657 };
  target?: Pt;
  path: Pt[] = [];
  arriving = "";
  selected = "";
  received = false;
  confirmAt = 0;
  message = "";
  until = 0;
  cleared = 0;
  joinAt = -10;
  sx = 827;
  scale = 0.95;
  oy = 58;
  get count() {
    return 4 + this.run.rank + (this.run.cut ? 4 : 0);
  }
  get gap() {
    return 1090 + 76 * 3;
  }
  get end() {
    return 1090 + 76 * (this.count + (this.run.cut ? 0 : 1));
  }
  map(mode: "queue" | "seat" | "back") {
    this.mode = mode;
    this.start = time;
    this.pos =
      mode === "queue"
        ? { x: 1942, y: 657 }
        : { x: mode === "seat" ? 1075 : 1320, y: 610 };
    this.received = false;
    this.selected = "";
    this.target = undefined;
    this.until = 0;
  }
  walkTo(x: number, y: number, why: string) {
    if (this.received || this.arriving === "seat" || this.arriving === "back")
      return;
    this.arriving = why;
    const lane = 627;
    this.path = [
      { x: this.pos.x, y: lane },
      { x, y: lane },
      { x, y },
    ];
    this.target = this.path.shift();
  }
  tap(p: Pt) {
    if (this.mode !== "queue" || this.received) return;
    const x = p.x / this.scale + this.sx,
      y = (p.y - this.oy) / this.scale;
    const choice =
      Math.abs(x - this.end) < 57
        ? "end"
        : !this.run.cut && Math.abs(x - this.gap) < 46
          ? "gap"
          : "";
    if (choice && y >= 502 && y <= 658) {
      this.selected = choice;
      this.walkTo(choice === "gap" ? this.gap : this.end, 610, choice);
      return;
    }
    if (y > 562 && y < 684 && x > 1050 && x < 2030)
      this.walkTo(clamp(x, 1080, 2010), 628, "look");
    else if (x > 1900 && x < 2030 && y > 146 && y < 625)
      this.walkTo(x, y, "look");
    else {
      this.message = "식탁 사이보다 줄이 있는 통로를 살펴봐.";
      this.until = time + 1.6;
    }
  }
  arrive() {
    const reason = this.arriving;
    this.arriving = "";
    if (reason === "seat" || reason === "back") {
      this.go(reason === "seat" ? "eat" : "return");
      return;
    }
    if (reason === "end" || reason === "gap") {
      this.run.firstQueue ||= reason;
      if (reason === "gap" && !this.run.cut) {
        this.run.cut = true;
        this.joinAt = time;
        this.message = "우리도 기다렸어. 끝은 저쪽이야.";
        this.until = time + 3.2;
        this.walkTo(1942, 659, "aside");
        tone(350);
      } else if (reason === "end") {
        this.received = true;
        this.confirmAt = time;
        this.run.stars.add("queue");
        song([523, 784]);
      }
    }
  }
  drawMap(dt: number) {
    const m = this.mode,
      queue = m === "queue",
      seat = m === "seat";
    if (this.target) {
      const a = this.target,
        b = this.pos,
        d = Math.hypot(a.x - b.x, a.y - b.y),
        f = clamp((400 * dt) / (d || 1));
      this.pos = { x: mix(b.x, a.x, f), y: mix(b.y, a.y, f) };
      if (f >= 1) {
        this.target = this.path.shift();
        if (!this.target) this.arrive();
      }
    }
    const focus = clamp((this.pos.x - 1250) / 700),
      p = ease((time - this.start) / 1.45);
    const z = queue
      ? mix(1.29, 0.955, p)
      : seat
        ? mix(0.955, 1.18, p)
        : mix(0.955, 1.145, p);
    this.sx = clamp(
      847 + (m === "back" ? 1 : focus) * (1325 - 1280 / z),
      827,
      2172 - 1280 / z,
    );
    this.scale = z;
    this.oy = 703 - 650 * z;
    const im = pics[backgrounds.cafeteria];
    box(640, 400, 1280, 800, "#fff8e9");
    c.drawImage(im, -this.sx * z, this.oy, im.width * z, im.height * z);
    const X = (n: number) => (n - this.sx) * z,
      Y = (n: number) => this.oy + n * z;
    const duration = time - this.confirmAt;
    const gone = this.received
      ? clamp((duration - 0.78) * 3, 0, this.count)
      : 0;
    if (queue) {
      for (let i = 0; i < this.count; i++) {
        if (i < Math.floor(gone)) continue;
        let x =
            1090 +
            76 *
              (i + (i >= 3 && !this.run.cut && !this.received ? 1 : 0) - gone),
          y = 610;
        if (this.run.cut && i >= this.count - 4) {
          const u = ease(
            (time - this.joinAt - 0.42 - (i - this.count + 4) * 0.27) / 1.15,
          );
          x = mix(1942, x, u);
          y = mix(668, y, u);
        }
        shadow(X(x), Y(y), 54 * z, 12 * z);
        actor(
          friends[i % 3] + "_walk",
          X(x),
          Y(y),
          90 * z,
          this.received ? time : i * 0.33,
        );
      }
      if (!this.received) {
        for (const x of this.run.cut ? [this.end] : [this.gap, this.end]) {
          c.save();
          c.setLineDash([9, 7]);
          c.strokeStyle = "#865c3e";
          c.lineWidth = 4;
          c.strokeRect(X(x) - 33 * z, Y(546), 66 * z, 66 * z);
          c.restore();
        }
      }
    }
    const x = this.received ? 1090 + 76 * (this.count - gone) : this.pos.x,
      y = this.pos.y;
    shadow(X(x), Y(y), 61 * z, 15 * z);
    if (queue) {
      if (this.received && this.run.rank < 4)
        for (let i = 0; i < 4 - this.run.rank; i++) {
          const tx = mix(
            1942,
            x + (i + 1) * 76,
            ease((duration - i * 0.22) / 1.25),
          );
          actor(
            friends[i] + "_walk",
            X(tx),
            Y(mix(660, y, ease(duration / 1.25))),
            87 * z,
            time,
          );
        }
      actor(
        "rabbit_walk",
        X(x),
        Y(y),
        106 * z,
        this.target || this.received ? time : 0,
      );
    } else
      sprite(
        seat ? "rabbit_tray_" + (Math.floor(time * 8) % 8) : "rabbit_tray_0",
        X(x),
        Y(y) - 60 * z,
        106 * z,
        121 * z,
      );
    top(
      queue ? "줄은 어디에 설까?" : seat ? "빈자리 찾기" : "반납대로 가자",
      "",
      350,
    );
    if (queue) {
      label(
        "내 앞 " + (this.count - Math.floor(gone)) + "명",
        506,
        56,
        213,
        76,
        "title",
      );
      if (this.received) {
        label("내 뒤야. 같이 가자!", 640, 747, 739, 80);
        panel(644, 310, 614, 204);
        txt("오늘의 반찬", 644, 256, 31);
        ["egg", "spinach", "kimchi"].forEach((f, i) =>
          sprite(f, 500 + 144 * i, 332, 115, 91),
        );
        if (gone === this.count) this.go("serve");
      } else
        label(
          this.until > time
            ? this.message
            : this.run.cut
              ? "친구 네 명이 더 왔어. 다시 서 볼까?"
              : "빨리 먹고 싶다! 저기 사이에 줄을 설까?",
          640,
          747,
          924,
          80,
        );
    } else {
      const tx = X(seat ? 1334 : 1980),
        ty = Y(seat ? 555 : 278);
      if (!this.target) {
        btn(
          seat ? "seat" : "back",
          seat ? "빈자리" : "반납대",
          clamp(tx, 133, 1147),
          ty - 84,
          221,
          77,
          true,
        );
        zone(seat ? "seat" : "back", tx, ty, 192, 133);
      }
      label(
        seat
          ? "빈자리를 눌러 앉아 보자."
          : "내 자리가 깨끗해졌어. 반납대를 눌러 보자.",
        640,
        747,
        941,
        80,
      );
    }
  }
  render(dt: number) {
    if (this.mode === "walk") this.race(dt);
    else if (this.mode === "title") this.title();
    else this.drawMap(dt);
  }
  title() {
    bg("table", 1.03, 0.5, 0);
    box(640, 251, 988, 425, "#8b512e", 24, ink, 8);
    box(640, 242, 965, 405, "#ffc471", 15, ink, 6);
    box(640, 240, 915, 361, "#306756", 6, ink, 6);
    box(944, 411, 86, 11, "#fff9e8", 4);
    box(865, 411, 50, 11, "#ffbaad", 4);
    const headline = (str: string, y: number, size: number, col: string) => {
      c.font = size + "px Jua";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.lineJoin = "round";
      for (const [dy, s, color] of [
        [9, 26, ink],
        [0, 25, ink],
        [0, 14, "#fff9dd"],
        [0, 4, ink],
      ] as const) {
        c.strokeStyle = color;
        c.lineWidth = s;
        c.strokeText(str, 640, y + dy);
      }
      c.fillStyle = col;
      c.fillText(str, 640, y);
    };
    headline("점심시간", 165, 133, "#ffdb60");
    headline("대소동", 319, 148, "#ff9484");
    for (const [x, y, k] of [
      [306, 184, "star"],
      [966, 303, "star"],
      [301, 317, "egg"],
      [978, 163, "white-milk_open_0"],
    ] as const) {
      c.save();
      c.translate(x, y + 5 * Math.sin(time * 3 + x));
      c.rotate(0.17 * Math.sin(time * 2 + x));
      sprite(k, 0, 0, 92, 100);
      c.restore();
    }
    for (const [i, x] of [196, 1080, 905].entries()) {
      shadow(x, 741, 167, 28);
      actor(
        friends[i] + "_walk",
        x,
        740,
        i === 2 ? 196 : 249,
        Math.floor(time * 2) / 8,
      );
    }
    shadow(406, 751, 211, 31);
    sprite("rabbit_tray_" + (Math.floor(time * 6) % 8), 406, 596, 253, 321);
    label("오늘 메뉴 봤어?", 676, 509, 332, 76, "dialog", 33);
    btn("start", "출발!", 683, 663, 301, 119, true, 51);
  }
}
