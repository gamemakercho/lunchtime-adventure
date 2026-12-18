import { bg, txt, ink, btn, panel, sprite, top, box, time } from "./art";
import { result, name, rules, icon, white, type Run } from "./model";
export function diary(run: Run) {
  bg("table");
  const r = result(run),
    m = r.milk[3];
  top("오늘의 기록", "", 324);
  panel(653, 55, 541, 78, "title");
  for (let i = 0; i < 10; i++)
    sprite(i < r.count ? "star" : "star_empty", 427 + i * 40, 54, 39);
  txt(r.count + " / 10", 865, 55, 27);
  panel(640, 389, 821, 546);
  sprite(icon(m.kind), 323, 207, 87, 116);
  const note = m.usedHint
    ? "도움받아 해냈어!"
    : r.independent
      ? "스스로 한 번에 해냈어!"
      : "다시 해보니 됐어!";
  txt(name(m.kind) + " 팩을 " + note, 691, 185, 40, "#215e45", 632);
  txt(
    (m.straw.present ? "빨대부터! " : "") +
      (m.kind === white ? "쫙" : "쫙쫙") +
      "–꾹–" +
      (rules.requiredFinish[m.kind].length ? "착–" : "") +
      "쏙!",
    691,
    246,
    33,
    ink,
    609,
  );
  const log = [
    [
      "rabbit_brisk_walk_2",
      r.walkErrors.some(Boolean)
        ? "뛰다 멈춘 뒤 다시 걸었어."
        : r.stars.includes("walk0") && r.stars.includes("walk1")
          ? "친구들과 안전하게 걸었어."
          : "다음에는 끝까지 걸어 보자.",
    ],
    [
      "bear_walk_1",
      r.cut ? "앞줄에 갔다가 맨 뒤에 섰어." : "처음부터 줄 끝에 섰어.",
    ],
    [
      "frog_serve_2",
      r.alternative
        ? "두부로 바꿔 세 칸을 채웠어."
        : "서로 다른 반찬을 세 칸에 받았어.",
    ],
    [
      "rice",
      r.stars.includes("rhythm")
        ? "세 가지 메뉴로 리듬을 만들었어."
        : "다음엔 세 박자에 도전해 보자.",
    ],
    [
      "tray_stack",
      r.returnMistake
        ? "다시 정리하고 식판을 포갰어."
        : "제자리에 놓고 식판을 포갰어.",
    ],
  ];
  for (const [i, [key, text]] of log.entries()) {
    const y = 323 + i * 65;
    box(640, y - 33, 704, 2, "#e6c998");
    sprite(key, 335, y, 67, 61);
    txt(text, 663, y, 28, ink, 563);
    sprite(
      (i === 3 && !r.stars.includes("rhythm")) ||
        (!i && (!r.stars.includes("walk0") || !r.stars.includes("walk1")))
        ? "star_empty"
        : "check",
      948,
      y,
      41,
    );
  }
  sprite("rabbit_eat_7", 132, 508 + Math.sin(time * 4) * 4, 203, 257);
  sprite("dog_happy", 1148, 509, 213, 247);
  btn("again", "한 판 더", 245, 726, 340, 95);
  btn("practice", "우유팩만 다시", 640, 726, 367, 95, true);
  btn("friend", "다음 친구", 1035, 726, 340, 95);
}
