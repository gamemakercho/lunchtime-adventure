import {
  box,
  btn,
  c,
  clamp,
  ease,
  ink,
  label,
  mix,
  near,
  panel,
  shadow,
  sprite,
  time,
  top,
  txt,
  bg,
  zone,
  type Pt,
} from "./art";
import {
  CX,
  CY,
  white,
  banana,
  carton,
  repairPuzzle,
  step,
  gesture,
  actionKey,
  grab,
  project,
  snap,
  coverage,
  destinations,
  binAt,
  canDeposit,
  commit,
  icon,
  name,
  flat,
  rules,
  prefix,
  type Carton,
  type Run,
  type Kind,
} from "./model";
import { comparison, drawPaper, guide } from "./paper";
import { song, tone, paper } from "./sound";

type Drag = { key: string; from: Pt; to: Pt; draft: Carton };
type Motion = { key: string; from: Pt; to: Pt; start: number; ok: boolean };
const caption: Record<string, string> = {
  pull: "빨대를 잡고 위로 쏙!",
  sort: "빠진 빨대를 따로 넣어 줘.",
  press: "윗부분부터 아래로 길게 꾹!",
  fold: "들뜬 밑면을 위로 접어 착!",
  drop: "납작해진 팩을 알맞은 함에 쏙!",
  lid: "뚜껑을 눌러 닫아 봐.",
};
export class Milk {
  round = 0;
  current!: Carton;
  group: Carton[] = [];
  mode: "intro" | "work" | "find" | "choose" | "next" | "closed" = "intro";
  stack: Carton[] = [];
  drag?: Drag;
  motion?: Motion;
  start = time;
  last = time;
  notice = "";
  until = 0;
  fx = "";
  effectTime = -10;
  effectPos = { x: 0, y: 0 };
  foldedAt = -10;
  strawAt = -10;
  releaseFrom: Pt = { x: 390, y: 150 };
  jiggle = -10;
  checked = -1;
  assist = false;
  picked?: string;
  demo = -10;
  constructor(
    public run: Run,
    public practice: boolean,
    public finish: () => void,
  ) {
    this.current = carton(white, "practiceWhite");
  }
  say(s: string, d = 1.7) {
    this.notice = s;
    this.until = time + d;
  }
  pop(s: string, x: number, y: number) {
    this.fx = s;
    this.effectTime = time;
    this.effectPos = { x, y };
  }
  enter(kind: Kind) {
    this.current = carton(
      kind,
      ["practiceWhite", "practiceBanana", "repair", "mine"][this.round],
    );
    this.begin();
  }
  begin() {
    this.mode = "work";
    this.assist = false;
    this.picked = undefined;
    this.start = this.last = time;
    this.demo = -10;
    this.until = 0;
    this.motion = undefined;
  }
  next() {
    this.round++;
    this.start = time;
    this.until = 0;
    this.motion = undefined;
    if (this.round === 1) this.enter(banana);
    if (this.round === 2) {
      this.mode = "find";
      this.group = repairPuzzle();
    }
    if (this.round === 3) {
      if (!this.practice && this.run.choice) this.enter(this.run.choice);
      else this.mode = "choose";
    }
  }
  help() {
    const m = this.current;
    m.usedHint = true;
    m.hints.push(step(m));
    this.demo = time;
    this.say(this.instruction(), 3.6);
  }
  instruction() {
    const m = this.current,
      k = step(m);
    if (k === "open")
      return m.kind === white
        ? "지붕 양쪽을 바깥으로 쫙!"
        : "위아래 모서리를 바깥으로 쫙쫙!";
    if (k === "sort")
      return (
        "빠진 빨대를 ‘" +
        rules.destinationLabels[rules.strawTarget] +
        "’ 통에 넣어 줘."
      );
    return caption[k];
  }
  action(id: string) {
    if (id.startsWith("find")) {
      const index = +id.slice(4),
        m = this.group[index];
      this.checked = index;
      this.jiggle = time;
      if (flat(m)) {
        tone(290, 0.12);
        this.say("이 팩은 이미 납작해.");
        return;
      }
      this.current = m;
      this.begin();
      this.pop("통!", CX, 205);
      tone(285, 0.22, 0.065, 0, 550);
      return;
    }
    if (id === white || id === banana) {
      this.enter(id);
      return;
    }
    if (id === "help") this.help();
    if (id === "assist") {
      this.assist = !this.assist;
      this.picked = undefined;
      if (this.assist) {
        this.help();
        this.current.hints.push("twoTaps");
      }
    }
    if (id === "leave") {
      commit(this.current, "leave", true);
      this.say("까누  “식탁에 아직 내 팩이 있어!”");
      tone(260);
    }
    if (
      id === "lid" &&
      this.current.deposited &&
      this.mode === "work" &&
      !this.motion
    ) {
      this.mode = "closed";
      this.start = time;
      this.until = 0;
      this.award();
      this.pop("딸깍!", 1083, 359);
      tone(890, 0.06);
      song([523, 659, 784, 1047]);
    }
    if (id === "finish") this.finish();
  }
  down(p: Pt) {
    if (this.mode !== "work" || this.current.deposited || this.motion) return;
    this.last = time;
    this.until = 0;
    this.demo = -10;
    const m = this.current,
      key = grab(m, p);
    if (this.assist && this.picked) {
      const a = gesture(m, this.picked);
      this.drag = { from: a, to: a, key: this.picked, draft: m };
      this.picked = undefined;
      this.move(p);
      return;
    }
    if (!key) return;
    this.drag = { key, from: p, to: p, draft: m };
  }
  move(p: Pt) {
    const d = this.drag;
    if (!d) return;
    const prev = coverage(d.draft);
    d.to = p;
    d.draft = project(this.current, d.key, d.from, p);
    if (d.key === "press" && coverage(d.draft) > prev) {
      paper(0.66);
      tone(160 + coverage(d.draft) * 190, 0.07, 0.02);
    }
    if (
      (d.key === "press" || d.key in this.current.finishFolds) &&
      p.x - d.from.x > 95 &&
      Math.abs(p.y - d.from.y) < 85
    ) {
      d.key = "drop";
      d.draft = this.current;
    }
  }
  cancel() {
    this.drag = undefined;
    this.picked = undefined;
  }
  award() {
    if (!this.practice) {
      this.run.stars.add("milk" + this.round);
      this.run.milk[this.round] = this.current;
    }
  }
  position(d: Drag): Pt {
    const a = gesture(this.current, d.key),
      t = clamp(Math.hypot(d.to.x - d.from.x, d.to.y - d.from.y) / 150);
    return {
      x: d.to.x + (a.x - d.from.x) * (1 - t),
      y: d.to.y + (a.y - d.from.y) * (1 - t),
    };
  }
  up(p: Pt) {
    this.move(p);
    const d = this.drag;
    if (!d) return;
    this.drag = undefined;
    this.last = time;
    const m = this.current,
      k = d.key,
      a = gesture(m, k),
      s = step(m);
    if (
      this.assist &&
      Math.hypot(p.x - d.from.x, p.y - d.from.y) < 18 &&
      (k !== "drop" || s === "drop")
    ) {
      this.picked = k;
      this.say("이제 화살표 끝을 눌러 줘.");
      tone(660);
      return;
    }
    if (k === "sort" || k === "drop") {
      const from = this.position(d),
        straw = k === "sort",
        b = straw
          ? binAt(from, 78, 191)
          : binAt(from, 185, flat(m) ? 124 : 203);
      const ok =
        !!b &&
        (straw
          ? b.id === rules.strawTarget
          : canDeposit(m, b.id) && !this.stack.some((n) => n.id === m.id));
      if (b && ok) {
        this.motion = { from, to: b, key: k, start: time, ok };
        if (straw) {
          m.straw.sorted = true;
          commit(m, "sort:" + b.id);
          this.pop("톡!", b.x, b.y - 100);
          tone(700, 0.13, 0.04, 0, 400);
        } else {
          commit(m, "deposit:" + b.id);
          m.deposited = true;
          this.stack.push(m);
          this.pop("쏙!", b.x, b.y - 104);
          song([660, 880]);
          if (this.round < 3) {
            this.award();
            this.mode = "next";
            this.start = time;
          } else this.assist = false;
        }
      } else {
        if (b) {
          commit(m, k + ":" + b.id, true);
          tone(290, 0.18, 0.04, 0, 180);
          this.jiggle = time;
          this.say(
            straw
              ? "빨대가 들어갈 곳을 찾아봐."
              : b.id !== m.targetId
                ? "까누  “어디에 종이팩 그림이 있지?”"
                : s === "sort"
                  ? "아직 빨대가 남았어."
                  : "퐁! 아직 볼록한 데가 있어.",
          );
        } else if (s === "pull" && !straw) {
          this.say("앗, 빨대가 걸렸어!");
          this.jiggle = time;
          tone(210, 0.085);
        } else if (s === "open" && this.round !== 3)
          this.say("아직 안 펼친 곳이 있어.");
        if (Math.hypot(from.x - a.x, from.y - a.y) > 6)
          this.motion = { key: k, from, to: a, start: time, ok: false };
      }
      return;
    }
    const done = snap(d.draft, k);
    this.current = d.draft;
    if (done) {
      const n = Object.values(this.current.flaps).filter((v) => v === 1).length;
      if (s === "open") {
        paper();
        tone([0, 523, 659, 784, 988][n] || 660, 0.18);
      } else if (s === "pull") {
        this.releaseFrom = gesture(this.current, "pull");
        this.strawAt = time;
        tone(370, 0.18, 0.06, 0, 1090);
      } else if (s === "fold") {
        paper();
        tone(1040, 0.09);
        tone(660, 0.12, 0.05, 0.045);
      } else paper();
      if (flat(this.current)) this.foldedAt = time;
      this.pop(
        s === "pull"
          ? "뽁!"
          : s === "open"
            ? m.kind === white
              ? "쫙!"
              : "톡!"
            : s === "press"
              ? "꾹!"
              : "착!",
        clamp(p.x, 110, 562),
        clamp(p.y - 55, 186, 550),
      );
    } else if (s === "press" && coverage(this.current) > 0) {
      this.jiggle = time;
      if (this.round !== 3) this.say("남은 부분도 이어서 꾹!");
    }
  }
  drawBin(b: ReturnType<typeof destinations>[number]) {
    const { x, y, id, crate } = b,
      split = rules.destinations.gableTop !== rules.destinations.brickStraw;
    const closed = this.mode === "closed",
      opening = this.mode === "intro",
      j = time - this.jiggle;
    const bump = j < 0.32 ? Math.sin(j * 20) * 13 * (1 - j / 0.32) : 0;
    const d = this.drag,
      hover =
        d &&
        (d.key === "sort" || d.key === "drop") &&
        binAt(this.position(d))?.id === id;
    if (crate) {
      const W = split ? 253 : 304;
      const here = this.stack.filter((m) => m.targetId === id);
      const current =
        this.round === 3 &&
        this.current.deposited &&
        id === this.current.targetId;
      if (hover) box(x, y + 23, W - 6, 122, "#fff6bc", 24, "#fff6bc", 14);
      sprite(
        closed || (opening && time - this.start < 0.56)
          ? "crate_closed"
          : opening
            ? "crate_blocked"
            : "crate_open",
        x,
        y + bump + (closed ? 29 : 0),
        W,
        289,
      );
      if (!closed && !opening) {
        here.forEach((m, i) => {
          if (
            this.motion?.ok &&
            this.motion.key === "drop" &&
            m === this.current
          )
            return;
          sprite(
            prefix(m.kind) + "_side_flat",
            x,
            y + 35 - i * 10,
            W * 0.65,
            42,
            true,
          );
        });
        if (current) zone("lid", x, y - 37, W, 222);
      }
      panel(x, y + 98, split ? 217 : 234, 62, "title");
      const k = rules.destinations[white] === id ? white : banana;
      sprite(icon(k), x - 78, y + 98, 35, 44);
      if (!split) sprite(icon(banana), x - 53, y + 98, 34, 42);
      txt(
        rules.destinationLabels[id],
        x + (split ? 10 : 27),
        y + 99,
        26,
        ink,
        132,
      );
      const total = split ? 3 : 4;
      for (let i = 0; i < total; i++)
        box(
          x + (i - (total - 1) / 2) * 39,
          y + 155,
          31,
          15,
          i < here.length ? "#66c39c" : "#fff3d8",
          5,
          ink,
        );
    } else {
      const isStraw = id === rules.strawTarget;
      if (hover) box(x, y - 39, 150, 68, "#fff6bc", 24);
      sprite(
        isStraw ? "straw_bin" : "trash_bin",
        x,
        y +
          (isStraw && time - this.effectTime < 0.26 && this.fx === "톡!"
            ? 8 * Math.sin((time - this.effectTime) * 24)
            : 0),
        142,
        155,
      );
      label(rules.destinationLabels[id], x, y + 86, 166, 57, "title", 23);
    }
  }
  render() {
    const t = time - this.start,
      idle = time - this.last;
    if (this.motion && time - this.motion.start > (this.motion.ok ? 0.13 : 0.2))
      this.motion = undefined;
    if (this.mode === "intro" && t > 3.7) this.begin();
    if (this.mode === "next" && t > 1.18) this.next();
    bg("table");
    const m = this.current,
      d = this.drag,
      s = step(m),
      work = this.mode === "work",
      last = this.round === 3;
    const split = rules.destinations.gableTop !== rules.destinations.brickStraw;
    const title = [
      "흰 우유 연습",
      "바나나 우유 연습",
      "어디가 들떴지?",
      "내 건 내가!",
    ][this.round];
    top(
      this.mode === "intro" ? "까누의 마지막 한 칸" : title,
      this.mode === "find" || this.mode === "choose" ? "" : icon(m.kind),
      387,
    );
    panel(553, 56, 245, 74, "title");
    for (let i = 0; i < 4; i++)
      sprite(
        i < this.stack.length ? "star" : "star_empty",
        476 + i * 51,
        55,
        44,
      );
    if (work && this.round >= 2)
      label(name(m.kind), 791, 56, 195, 70, "title", 26);
    if (work && last && !m.deposited)
      btn("leave", "자리 뜨기", 997, 55, 170, 69, false, 24);
    const cheer =
      time - this.effectTime < 0.55 ||
      this.mode === "closed" ||
      this.mode === "next";
    const dogX = split ? 940 : 952,
      dy = cheer
        ? Math.sin((time - this.effectTime) * 13) * 7
        : Math.sin(time * 3) * 3;
    c.save();
    c.translate(dogX, 246 + dy);
    const tug =
      d && d.key in m.flaps ? clamp((d.to.x - d.from.x) / 110, -1, 1) : 0;
    c.rotate(-tug * 0.14);
    const dog = cheer
      ? "dog_happy"
      : this.mode === "intro" || time - this.jiggle < 0.6
        ? "dog_puzzled"
        : "dog_react_1";
    if (!tug || dog !== "dog_react_1") sprite(dog, 0, 0, 212, 211);
    else {
      const dir = Math.sign(tug);
      c.save();
      c.beginPath();
      c.rect(-106, -106, 212, 212);
      c.rect(dir < 0 ? -106 : 52, -49, 54, 73);
      c.clip("evenodd");
      sprite(dog, 0, 0, 212, 211);
      c.restore();
      c.save();
      c.translate(54 * dir, -33);
      c.rotate(-0.39 * tug);
      c.translate(-54 * dir, 33);
      c.beginPath();
      c.rect(dir < 0 ? -106 : 48, -52, 58, 80);
      c.clip();
      sprite(dog, 0, 0, 212, 211);
      c.restore();
    }
    c.restore();
    destinations().forEach((b) => {
      if (b.crate || (this.mode !== "closed" && this.mode !== "intro"))
        this.drawBin(b);
    });
    let note = "";
    if (this.mode === "intro") {
      sprite("frog_serve_2", 234, 424, 300, 320);
      label(
        t < 1.9 ? "어라? 딱 한 칸이 부족해!" : "모양이 다르네. 어떻게 접을까?",
        391,
        192,
        627,
        89,
        "dialog",
        33,
      );
      if (t > 0.56 && t < 1.36) txt("툭!", 875, 347, 53, ink, 200, 9);
      sprite(icon(white), 430, 502, 183, 214);
      sprite(icon(banana), 586, 526, 146, 177);
      note = "깨끗한 빈 팩이야. 비우기·헹구기·건조는 학교 방식에 따라 해 줘.";
    } else if (this.mode === "find") {
      this.group.forEach((item, i) => {
        const x = 130 + i * 210,
          y =
            423 -
            (this.checked === i && time - this.jiggle < 0.3
              ? 12 * Math.sin((time - this.jiggle) * 10)
              : 0);
        drawPaper(item, x, y, 0.5);
        sprite(
          prefix(item.kind) + (flat(item) ? "_side_flat" : "_side_full"),
          x,
          582,
          146,
          68,
        );
        zone("find" + i, x, 433, 202, 395);
      });
      note = "세 팩을 살펴봐. 덜 접힌 팩을 찾아서 눌러 줘.";
    } else if (this.mode === "choose") {
      for (const [i, k] of [white, banana].entries()) {
        const x = 205 + i * 276;
        sprite(icon(k), x, 368, 222, 279);
        btn(k, name(k), x, 602, 240);
        zone(k, x, 400, 250, 330);
      }
      note = "깨끗한 빈 연습팩을 하나 골라 봐.";
    } else if (this.mode === "closed") {
      comparison(this.stack);
      label("네 팩이 모두 들어갔어!", 413, 166, 561, 82, "button_yellow", 35);
      btn(
        "finish",
        this.practice ? "기록으로" : "반납대로",
        1041,
        734,
        322,
        88,
        true,
      );
      label("납작하게 접으니 같은 네 개도 쏙!", 433, 734, 745, 87);
    } else if (this.mode === "next") {
      sprite(
        this.practice ? "check" : "star",
        363,
        334,
        200 + 15 * Math.sin(t * 7),
      );
      label(
        ["첫 번째 한 칸 성공!", "두 번째도 쏙!", "들뜬 곳을 고쳤어!"][
          this.round
        ],
        366,
        528,
        504,
        91,
        "button_yellow",
        35,
      );
    } else {
      const k = this.picked || actionKey(m),
        a = gesture(m, k),
        j = time - this.jiggle;
      const demo =
        time - this.demo < 3.6 ||
        (!last &&
          ((idle > 8 && idle < 9.65) ||
            (this.round === 0 && t < 1.7 && this.last === this.start)));
      const auto = !last || demo || this.assist;
      const move = this.motion,
        carrying = d && (d.key === "drop" || d.key === "sort") ? d : undefined;
      let pos: Pt | undefined,
        scale = 1;
      if (carrying) {
        pos = this.position(carrying);
        scale = 1 - 0.52 * clamp((pos.x - CX) / 250);
      }
      if (move) {
        const f = ease((time - move.start) / (move.ok ? 0.13 : 0.2));
        pos = {
          x: mix(move.from.x, move.to.x, f),
          y: mix(move.from.y, move.to.y, f),
        };
        scale = mix(0.48, move.ok ? 0.31 : 1, f);
      }
      const moving = carrying?.key || move?.key;
      if (!m.deposited || moving === "drop") {
        const paperPos = moving === "drop" ? pos : undefined;
        const shown = d?.draft || m;
        const push =
          d?.key === "press"
            ? clamp((d.to.y - 277) / 300 - coverage(shown), 0, 0.12)
            : 0;
        drawPaper(
          shown,
          paperPos?.x ?? CX,
          paperPos?.y ?? CY,
          paperPos ? scale : 1,
          !last && idle > 4 ? k : "",
          j < 0.33 ? 16 * Math.sin(j * 17) : 0,
          push,
          ease((time - this.foldedAt) / 0.29),
        );
        if (s === "sort" || moving === "sort") {
          const strawPos = moving === "sort" ? pos : undefined;
          const f = ease((time - this.strawAt) / 0.31);
          const sx = strawPos?.x ?? mix(this.releaseFrom.x, 120, f),
            sy = strawPos?.y ?? mix(this.releaseFrom.y, 485, f);
          c.save();
          c.translate(sx, sy);
          c.rotate(0.37 * Math.sin(Math.PI * f));
          sprite("straw", 0, 0, 78, 191);
          c.restore();
        }
        if (!d && !move && auto) {
          const target = destinations().find(
            (b) => b.id === (k === "sort" ? rules.strawTarget : m.targetId),
          )!;
          const vector = k === "drop" || k === "sort";
          const phase = this.assist
            ? (time * 1.14) % 1
            : clamp(
                (time -
                  (time - this.demo < 3.6
                    ? this.demo
                    : idle > 8
                      ? this.last + 8
                      : this.start)) /
                  0.94,
              );
          if (!vector || demo || this.assist)
            guide(
              m,
              k,
              vector ? target.x : a.x + a.dx,
              vector ? target.y : a.y + a.dy,
              demo || this.assist,
              phase,
            );
          if (s === "open" && !this.assist)
            for (const key in m.flaps)
              if (key !== k && m.flaps[key] < 1) {
                const g = gesture(m, key);
                guide(m, key, g.x + g.dx * 0.72, g.y, false, 0);
              }
        }
        if (d && !carrying) {
          box(d.to.x, d.to.y - 39, 65, 6, "#fff6d9", 4, ink, 2);
        }
      } else if (!move) {
        sprite("rabbit_eat_7", 355, 397, 267, 300);
      }
      note =
        last && !this.assist ? "내가 쓴 팩을 정리해 보자." : this.instruction();
      if (!m.deposited)
        btn(
          "assist",
          this.assist ? "끌기로" : "두 번 터치",
          1150,
          735,
          208,
          81,
          this.assist,
          27,
        );
      btn("help", "도움", 103, 735, 155, 81);
    }
    if (note)
      label(
        this.until > time ? this.notice : note,
        work ? 612 : 640,
        735,
        work ? 829 : 1210,
        88,
        "dialog",
        work ? 31 : 29,
      );
    const f = (time - this.effectTime) / 0.59;
    if (f < 1) {
      c.save();
      c.globalAlpha = clamp(2 - 2 * f);
      txt(
        this.fx,
        this.effectPos.x,
        this.effectPos.y - 42 * ease(f),
        42 + 10 * Math.sin(f * 3),
        ink,
        198,
        9,
      );
      c.restore();
    }
  }
}
