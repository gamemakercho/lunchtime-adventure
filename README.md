# 점심시간 대소동

초등 고학년과 중학생이 태블릿을 가로로 놓고 한 손가락으로 플레이하는 한국어 웹게임입니다. 한 판에 제한 시간은 없습니다. 이름과 학번을 받지 않으며 새 친구가 시작할 때 이전 기록을 지웁니다.

## 시작과 배포

- **바로 배포**하려면 LunchTime-Pages.zip의 압축을 풀어 안의 파일과 폴더를 모두 GitHub Pages 게시 폴더에 올립니다. 그 폴더 최상단에 index.html과 school.json이 나란히 있어야 합니다. ZIP 자체는 웹사이트로 실행되지 않습니다.
- **소스 편집**에는 Node.js 22.12 이상과 npm을 권합니다. 이 프로젝트는 Node 24에서 빌드했습니다. 압축 해제 후 package.json이 있는 폴더에서 아래 명령을 실행합니다.

```sh
npm ci
npm run dev
```

터미널에 나온 로컬 URL을 엽니다. 개발 서버에서만 주소 끝에 /?milk를 붙여 우유팩부터 시험할 수 있습니다. HTML을 파일로 직접 열면 JSON과 모듈 로딩이 차단될 수 있습니다.

```sh
npm run build
npx vite preview --host 127.0.0.1
```

빌드 결과는 dist에 생깁니다. 다시 배포할 때도 dist **안쪽**을 게시합니다. 빌드 도구가 Phaser 묶음 크기에 대해 경고할 수 있습니다. 이 버전의 Phaser 파일은 약 1.2 MB이며 전송용 gzip으로 약 332 kB입니다. 그림, 한국어 글꼴과 스크립트는 전부 상대경로로 제공됩니다.

## 학생용 조작

1. 출발을 누르고 가속 버튼을 길게 누르거나 떼어 속도를 조절합니다. 빠른 걸음은 60~79입니다. 뛰다 멈췄다면 잠시 안정적으로 걸어 보세요.
2. 입구에서 줄이 보이면 바닥에 표시된 빈칸을 누릅니다. 줄이 바뀌면 새 끝을 다시 짚습니다.
3. 우유를 선택하거나 건너뜁니다. 식판을 좌우로 끌어 빈칸을 표시된 테두리에 맞추고 잠깐 기다립니다. 이미 받은 반찬은 넘기거나 기다려도 됩니다.
4. 빈자리를 누른 뒤 식판에서 서로 다른 메뉴를 골라 세 박자를 만듭니다. 그림으로 연주할 수도 있고 바로 식사를 마쳐도 됩니다.
5. 깨끗한 연습팩으로 연습합니다. 흰 팩은 지붕을 양쪽으로 벌립니다. 사각팩은 빨대를 위로 뺀 뒤 왼쪽에 놓인 빨대를 별도 통으로 옮깁니다. 네 귀를 하나씩 바깥으로 펼칩니다. 두 팩 모두 위에서 아래로 쓸고 들뜬 밑면을 위로 접은 뒤 알맞은 함에 넣습니다. 순서를 바꿔 펼치거나 중간에 이어서 할 수 있습니다.
6. 드래그가 어렵다면 ‘두 번 터치’를 켜고 움직일 부분과 도착점을 하나씩 누릅니다. 내 팩에서는 필요한 경우에만 도움을 요청합니다. 마지막으로 열린 함의 덮개를 눌러 닫습니다.
7. 반납대에서는 남은 음식이 있을 때 음식 한 곳을 잔반통으로 옮기면 모두 정리됩니다. 숟가락과 젓가락을 각각 옮기고 식판을 마지막에 포갭니다.

## 학교 기준 변경

배포 후에는 게시 폴더의 **school.json**, 개발 중에는 **public/school.json**을 고칩니다. JSON은 UTF-8로 저장하고 새로고침합니다. 다시 빌드할 때는 public 안의 설정이 복사됩니다.

| 키 | 쓰임과 변경 예 |
| --- | --- |
| requiredFlaps | gableTop은 roofLeft, roofRight를 지원합니다. brickStraw는 topLeft, topRight, bottomLeft, bottomRight 중 실물에서 필요한 항목을 남깁니다. |
| requiredFinish | 밑면을 위로 정리하는 한 동작입니다. 흰 팩은 ["base"], 사각팩은 ["edge"]가 기본이며 필요 없는 유형은 []로 바꿉니다. |
| preparedStates.brickStraw.straw | 빨대가 없는 사각팩이라면 false로 둡니다. 흰 팩에는 기본 빨대가 없습니다. |
| destinations | 기본값은 두 종류 모두 milk입니다. 두 함을 쓰려면 brickStraw만 brick으로 바꾸고 destinationLabels에서 milk와 brick의 이름을 정합니다. |
| strawTarget, destinationLabels | 빨대 위치의 ID와 그 이름을 연결합니다. 통의 ID는 팩이나 일반 쓰레기의 ID와 달라야 합니다. 이름은 짧게 씁니다. |
| returnOrder | ["food","tools","tray"] 또는 ["tools","food","tray"]를 씁니다. |
| sharedTools | true는 수저 한 통, false는 숟가락과 젓가락을 따로 놓습니다. |

팩의 모양과 수거 위치는 교육용 예시입니다. 맛으로 포장 재질을 판단하지 않습니다. 학교에서 깨끗하게 준비한 빈 팩 두 종류의 모서리와 접는 방향을 대조하고, 비우기·헹구기·건조와 수거 방법을 담당 교사가 확인해 주세요. 다른 위치에 구멍이 있거나 다른 방향으로 접는 경우 입력은 src/model.ts의 gesture에서, 그림은 src/paper.ts에서 함께 조정합니다. 현장 사진에 맞춘 새 그림과 실제 부피 측정값은 포함되어 있지 않습니다.

## 소스 안내

- src/main.ts에서 Phaser 캔버스, 한 손가락 입력, 멈춤과 전환을 담당합니다.
- src/model.ts에서 팩의 상태와 판정, 학교 규칙, 별과 결과를 관리합니다. src/milk.ts가 네 라운드를 진행하고 src/paper.ts가 원본 프레임과 부분 변형을 그립니다.
- src/route.ts에 걷기, 줄서기와 지도 이동이 있습니다. src/meal.ts는 배식, 식사, 반납을 담당합니다. src/diary.ts에 이번 판의 기록이 표시됩니다.
- src/art.ts와 src/atlas.json은 그림 좌표와 공통 UI를, src/sound.ts는 Web Audio로 만든 배경 음악과 효과음을 담습니다.
- public/assets와 public/references는 첨부 자료에서 사용한 원본 PNG입니다. 편집용 원본 시트와 참고 그림은 별도로 압축 해제한 kit 폴더에도 있습니다. 글꼴은 Jua, 엔진은 Phaser 3.90입니다. 라이선스 파일은 public에 있습니다.

## 기록과 검증

게임은 전체 결과에 처음 도착할 때 창에 `lunch-result` 이벤트를 한 번 보냅니다. 이벤트의 detail에 runId, stars, count, milk, independent, firstQueue, walkErrors, meals, left, returned 등이 있습니다. milk[3]에 마지막 팩의 종류, firstCommittedAction, hints, usedHint, corrected, retries, deposited가 남습니다. 재연습은 결과를 덮어쓰지 않습니다. 외부 저장과 학교 계정 연동은 하지 않습니다.

걷기 2개, 줄서기·배식·식사 각 1개, 우유팩 4개, 반납 1개로 최대 10개입니다. 팩의 첫 독립 성공은 별 개수와 별도로 계산합니다.

```sh
node tests/model.mjs
```

브라우저 검증에는 Chrome이 필요합니다. npm run dev를 127.0.0.1의 5173 포트에서 실행한 상태로 다른 터미널에서 아래 명령을 실행합니다. 테스트는 헤드리스 Chrome을 직접 조작합니다. 캡처는 기본적으로 상위 폴더의 shots에 저장합니다.

```sh
npm run test:milk
npm run test:input
node tests/split.mjs
npm test
```

PowerShell에서 안전 보행과 재연습 경로는 아래처럼 실행합니다.

```powershell
$env:SAFE = "1"
$env:SHOTS = "../safe"
npm test
```

정적 서버에 빌드 결과를 푼 뒤 `node tests/deployed.mjs http://127.0.0.1:4179/PagesGame/`처럼 끝에 /가 있는 실제 시험 URL을 전달하면 PC에서 게시 경로와 마우스 진행을 확인합니다.

