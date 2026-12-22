# PATH TO (<3) — 인포 & 링크 허브

대문(파란 커튼 + 하트 조명) → 커튼이 열리면 표(크림 종이 + 파란 판, 절취선으로 이어진 두 칸) → 겉장을 누르면 PROGRAMME 칸이 펼쳐져 INFO / PROMPT / PAIR LIST / THE TEST.
색은 커튼 색(남색·푸른 회색 + 크림), 무드는 2도 인쇄 포스터.
TEST는 알고리즘 표(새벽 3시 테스트)이고, 끝에 나오는 네 결과가 링크예요.

미리보기: 이 폴더에서 `node preview.mjs` → http://localhost:4175

## 글과 링크 넣기 — `content/hub.json`만 고치면 돼요

**테스트 결과** (`test.ends`): `text`는 결과 판에 찍히는 글, `url`이 비어 있으면 "(링크 준비 중)"으로 보여요. 결과 아래에는 나머지 세 결과가 작은 판으로 같이 나오는데 거기엔 `short`(짧은 한 줄, 없으면 `text`)가 찍히고, 그 줄 이름은 `test.othersLabel`이에요.
```json
"lucky":   { "name": "LUCKY STRIKE",    "url": "https://...", "text": "결과 글", "short": "짧은 한 줄" },
"arctic":  { "name": "PATH TO ARCTIC",  "url": "https://...", "text": "결과 글", "short": "짧은 한 줄" },
"chronic": { "name": "CHRONIC SUICIDE", "url": "https://...", "text": "결과 글", "short": "짧은 한 줄" },
"radio":   { "name": "RADIO SILENCE",   "url": "https://...", "text": "결과 글", "short": "짧은 한 줄" }
```

**INFO** (`info`): 문단 하나는 글자만, 제목을 달려면 묶어서.
```json
"info": [
  "그냥 한 문단",
  { "title": "RULES", "ko": "규칙", "text": "여러 줄도\n돼요" }
]
```

**PROMPT** (`prompts`): 칸마다 COPY 버튼이 붙어요.
```json
"prompts": [ { "title": "OPENING", "ko": "도입", "text": "프롬프트 내용" } ]
```

**배려 페어 리스트** (`pairs`): 글자만 넣거나, 두 이름 + 메모.
```json
"pairs": [ "그냥 한 줄", { "a": "이름", "b": "이름", "note": "메모" } ]
```


**배너** (`banner`): `mine`은 내 홈 배너(여러 개면 목록으로), 남들이 가져갈 코드는 `url`·`image`로 저절로 만들어져요. 그 아래 접혀 있는 이웃 홈은 `neighbours.list`에 이렇게 더하면 돼요(이미지가 없으면 이름 글자만 나와요).
```json
"neighbours": { "label": "NEIGHBOURS", "ko": "배너 교환한 이웃 홈", "list": [
  { "name": "홈 이름", "url": "https://...", "image": "https://.../banner.gif" }
] }
```

사이트 이름은 `title`(지금 The Seventh Christmas), 대문 글씨는 `gate`(큰 글씨 `big` + 가로지르는 필기체 `script`), 표 겉장 글씨는 `ticket.cover`, 표 칸 이름(과 제목 위 필기체 `script`)은 `ticket.items`, 테스트 머리글은 `testHead`, 질문은 `test.nodes`(q1~q12, 첫 질문은 start)에 있어요.

## 글 꾸밈 (INFO · PAIR LIST)
`**볼드**`, `!!컬러 볼드!!`, `%%연하게%%`, `==형광펜==`. INFO는 한 줄이 한 문단이고, `# ` 큰 제목, `## ` 소제목(MAIN/SUB), `---` 가름줄이에요. PAIR LIST는 `pairs.text`(위 문단들)와 `pairs.list`(한 줄씩)예요.

## PROMPT (비밀번호 잠금)
원문은 `private/prompts.json`에만 있고(.gitignore로 안 올라가요), 페이지는 잠긴 판 `content/prompts.lock.json`을 비밀번호로 풀어 보여 줘요. 고친 뒤에는 hub 폴더에서 `node tools/lock-prompts.mjs 비밀번호`를 실행하세요.

## 배경 음악 (`bgm`)
`youtube`에 영상 ID(유튜브 주소의 v= 뒤나 youtu.be/ 뒤), `title`은 재생 바에 보일 노래 제목, `volume`은 0~100. 유튜브 화면은 1px 투명이라 안 보여요. 소리 자동재생은 브라우저가 막아서, 첫 클릭(보통 커튼 여는 클릭)에서 처음부터 소리가 나요. 한 곡만 반복해요.

## 배너
`banner.mine`의 순서대로 01, 02… 카드가 생겨요. `self: true`는 이 허브 자기 배너예요(배너 칸을 열 때마다 GIF가 첫 장면부터). `url`을 적으면 그 주소가, 안 적으면 지금 허브 주소가 복사돼요. `image`는 복사되는 배너 이미지 링크, `preview`를 적으면 화면에는 그 그림이 보여요. `alt`를 적으면 html 태그의 alt가 그걸로 들어가요(없으면 name). 허브 배너를 다시 만들려면 미리보기를 켠 채로 `node tools/make-banner.mjs` (멈춘 그림 media/banner-info.png), `node tools/make-banner.mjs --gif` (커튼이 천천히 닫히는 media/banner-info.gif, 지금 걸린 것). 모양은 `tools/banner.html`. GIF는 첫 장면이 제목이라 움직이지 않는 곳에서도 제목이 보여요.
