# The Seventh Christmas — 인포 & 링크 허브 (가게)

흰 바탕의 단순한 쇼핑몰이에요. 네 홈이 LP 네 장이에요. 마우스를 올리면 판이 빠져나와 돌고, 끌면 재킷이 돌아가고, 뒷면에는 수록곡이 있어요.
상품을 누르면 상품 화면(`#/item/이름`), 나머지는 `#/info`, `#/prompt`, `#/pairs`, `#/test`, `#/banner`예요. Buy now가 그 홈으로 가는 링크이고, 영수증은 테스트 결과 왼쪽에만 나와요.

미리보기: 이 폴더에서 `node preview.mjs` → http://localhost:4175

## 편집 페이지 — `write.html`

https://seventhxmas.com/write.html 에서 인포, 리스트, 프롬프트, 앨범, 댓글, 테스트, 배너, 노래를 화면에서 고쳐 바로 올려요. 처음 한 번 깃허브 토큰(이 저장소 하나, Contents: Read and write)을 넣어 연결해요. 주소를 아는 사람이 열 수는 있어도 토큰이 없으면 저장은 못 해요.

- 코드는 `assets/js/write.js`(화면과 저장), `assets/js/github.js`(다른 홈과 같은 파일), `assets/js/text.js`(홈과 같이 쓰는 글자 꾸밈 · 프롬프트 잠금), `assets/css/write.css`예요.
- 저장하면 고친 묶음만 저장소의 최신 `hub.json`에 바꿔 넣고, 그 사이 같은 묶음이 바뀌었으면 덮을지 물어봐요.
- 여기서 고친 뒤 컴퓨터에서 이어 고칠 때는 먼저 `git pull`을 해요. 프롬프트를 고쳤다면 `node tools/lock-prompts.mjs 비밀번호 --open`으로 원문도 되받아요.

## 글과 링크 넣기 — `content/hub.json`만 고치면 돼요

**상품** (`shop`): `price`는 값(장바구니 합계는 저절로 더해져요), `image`는 재킷 앞면, `color`는 앨범 색(`sleeve` 재킷 띠와 상품 칸 바탕, `text` 뒷면 글자, `vinyl` 판, `label` 판 가운데 종이), `tracks`는 수록곡(`title`, `artist`), `alt`는 화면 읽기 프로그램만 읽는 말이에요. `id`는 아래 `test.ends`와 짝이 맞아야 해요.

**상품 글과 링크** (`test.ends`): `short`와 `text`는 상품 화면과 테스트 결과에 나오는 글이에요. `url`이 비어 있으면 Buy now 대신 "Coming soon (링크 준비 중)"이 나오고, 링크가 생기면 `url`만 채우면 돼요.
```json
"chronic": { "name": "CHRONIC SUICIDE", "url": "https://...", "text": "글", "short": "한 줄" }
```

**배너** (`banner`): 이웃 목록은 칠복(lucky), 양지(arctic), 쌍린(chronic), 디어(radio) 홈이 그대로 읽어 가요. 어떤 홈에만 안 걸려면 그 배너에 `"except": ["chronic"]`처럼 적어요. 이웃 홈은 `neighbours.list` 맨 끝에 이렇게 더하면 돼요(이미지가 없으면 이름 글자만 나와요).
```json
{ "name": "홈 이름", "url": "https://...", "image": "https://.../banner.gif" }
```

사이트 이름은 `title`, 메뉴 이름은 `sections`, 질문은 `test.nodes`(첫 질문은 start)에 있어요.

## 글 꾸밈 (INFO · LIST)
`**볼드**`, `!!볼드!!`, `%%연하게%%`, `==형광펜==`(회색). INFO는 한 줄이 한 문단이고, `# ` 큰 제목, `## ` 소제목(MAIN/SUB), `---` 가름줄이에요. LIST는 `pairs.text`(위 문단들)와 `pairs.list`(한 줄씩)예요.

## PROMPT (비밀번호 잠금)
원문은 `private/prompts.json`에만 있고(.gitignore로 안 올라가요), 페이지는 잠긴 판 `content/prompts.lock.json`을 비밀번호로 풀어 보여 줘요. 고친 뒤에는 hub 폴더에서 `node tools/lock-prompts.mjs 비밀번호`를 실행하세요.

## 배경 음악 (`bgm`)
`tracks`에 적힌 순서대로 틀고, 끝까지 가면 처음 곡으로 돌아가요. 곡마다 `title`은 재생 바에 보일 제목, `youtube`는 영상 ID(유튜브 주소의 v= 뒤나 youtu.be/ 뒤, `?si=`부터는 빼요). `volume`은 0~100. 유튜브 화면은 1px 투명이라 안 보여요. 소리 자동재생은 브라우저가 막아서, 첫 클릭(아무 데나)에서 처음부터 소리가 나요. 제목 옆 단추로 다음 곡으로 넘기고, 제목을 누르면 노래 목록이 떠서 골라 들을 수 있어요.

## 메시지창 (`talk`)
앨범을 담거나(+ · Add to cart) Buy now를 누르면 오른쪽 아래에 검은 메시지창이 올라와서, 그 앨범 주인이 한마디 하고 나머지 셋이 차례로 악플을 달아요. 앨범마다 `by`는 주인 이름, `say`는 주인 말(여럿이면 하나를 무작위로), `hate`는 다른 사람들 말이에요. 말마다 `lang`은 글의 언어(en · ko · zh-Hans · zh-Hant-HK), `text`는 말, `ko`는 괄호 안에 나올 번역(없으면 안 나와요). 얼굴은 `polaroids`에서 같은 이름을, 색은 그 사람 앨범을 가져와요. 코드는 `assets/js/talk.js`.

## 배너
`banner.mine`의 순서대로 나와요. `self: true`는 이 허브 자기 배너예요(배너 칸을 열 때마다 GIF가 첫 장면부터). `url`을 적으면 그 주소가, 안 적으면 지금 허브 주소가 복사돼요. `image`는 복사되는 배너 이미지 링크, `preview`를 적으면 화면에는 그 그림이 보여요. `alt`를 적으면 html 태그의 alt가 그걸로 들어가요(없으면 name). 허브 배너를 다시 만들려면 미리보기를 켠 채로 `node tools/make-banner.mjs`를 실행하면 media/banner-info.gif(움직이는 배너, 지금 걸린 것)와 media/banner-info.png(첫 장면)가 새로 나와요. 모양은 `tools/banner.html`이고, 그림 없이 글자만으로 First부터 세다가 Seventh에서 멈춰요. 첫 장면이 제목이라 움직이지 않는 곳에서도 이름이 보여요.

## 장바구니 (`assets/js/cart.js`)
상품 칸의 + 단추나 상품 화면의 Add to cart로 담아요. 담은 것은 그 사람 브라우저에만 남고(localStorage), 진짜로 결제되는 건 없어요. 수 바꾸기 · 빼기 · 합계 · 그 홈으로 가는 Buy now가 있어요.

## 카드점 (`#/cards`)

칠복 앨범 위의 빨간 별 스티커를 누르면 열려요. 이름 둘을 적고 깔린 카드에서 세 장을 고르면 7이 지금까지 · 지금 · 앞으로를 읽어 줘요. **어떤 카드를 골라도 결과는 이름으로 정해져 있어서** 같은 페어는 늘 같은 패가 나와요(이름 순서, 띄어쓰기, 대소문자는 안 따져요). 같은 페어로 또 오면 7이 말리고, 뽑고 나면 "내가 말했잖아"라고 해요. 몇 번째인지는 방문한 사람의 브라우저에만 남고 이름은 저장하지 않아요.

**글** (`content/cards.json`): 모든 말은 `[영어와 광둥어, 한국어]` 짝이고, 말풍선에 원문이 나오고 그 아래 괄호로 한국어가 붙어요(괄호는 저절로). `lines`는 7이 하는 말(`hello` 첫인사, `warn` 또 왔을 때, `told` 또 뽑았을 때, `bye` 처음 뽑았을 때), `cards`는 카드 52장의 풀이(H 하트, D 다이아, C 클로버, S 스페이드 + 1은 에이스), `ends`는 세 장의 족보에 붙는 마무리예요. 이름이 들어갈 자리는 `{A}` `{B}`이고, 한국어 쪽 조사는 받침 있는 꼴로 붙여 쓰면(`{A}은` `{B}이`) 이름에 맞게 바뀌어요.

**7 × 클로버**: 이 둘을 같이 적으면 7이 딴소리를 하면서 카드를 치워 버려요(`ours`). `a`는 7로 치는 이름들, `b`는 클로버로 치는 이름들, `say`는 적을 때마다 위에서부터 하나씩 나오고, 다 나오면 처음으로 돌아가요.

**영어 이름**: erica라고 적으면 한국어 줄에는 에리카로 나와요. 읽는 법은 `assets/js/hangul.js` 위쪽 목록에 `철자 한글`로 적혀 있고, 목록에 없으면 철자대로 읽어요. 어색하면 한 쌍 더 적으면 돼요. erica와 에리카는 같은 이름으로 쳐서 같은 패가 나와요.

**카드 뒷면**: `media/cards/back.webp`(가로세로 5:7)를 바꾸면 돼요.

**코드**: 뽑기 규칙과 조사는 `assets/js/fortune.js`, 화면과 스티커는 `assets/js/table.js`, 꾸밈은 `assets/css/cards.css`예요.

## LP (`assets/js/lp.js`)
재킷 앞면(`media/lp/`)은 `tools/lp/`의 원본 그림 위에 제목을 얹어 구운 그림이에요. 제목이나 띠 색을 바꾸려면 `tools/lp/cover.html`의 COVERS를 고치고, 그림을 바꾸려면 같은 이름의 webp로 갈아 끼운 뒤, 미리보기를 켠 채로 `node tools/make-covers.mjs`를 실행하세요. 뒷면과 판은 hub.json의 색과 수록곡으로 바로 그려져요.

## 접힌 포스터 (`assets/js/poster.js`)
재킷 위로 비어져 나온 종이를 잡아당기거나 누르면 여섯 칸으로 접힌 포스터가 펼쳐져요. 다시 누르거나 Esc · 스크롤하면 접혀서 들어가요. 사진은 `media/poster/`에 있고(1216×832, 같은 비율로), hub.json의 `shop` → `poster`에서 사진(image) · 종이 색(paper) · 종이 글자 색(ink)을 바꿔요. `poster`를 지우면 그 LP에는 종이가 안 꽂혀요.

## 앨범 구성품 (`assets/js/kit.js`)
상품 화면 아래에 폴라로이드 두 장 · 필름 · 접힌 포스터 · 입장권 · 종이 팔찌 둘 · 긁는 카드 · 스티커 셋 · 기타 피크를 펼쳐 놓아요. 전부 끌어서 옮길 수 있어요.
- 폴라로이드: 천천히 현상되고(흔들면 빨라져요) 누르면 크게 나와요. 이름과 사진은 hub.json의 `shop` → `polaroids`.
- 입장권: 끝을 당기면 뜯겨요. 큰 숫자는 값(price)이고, 다른 숫자를 찍고 싶으면 그 앨범에 `"stamp": "777"`처럼 적어요.
- 종이 팔찌: 누르면 동그랗게 말리고, 다시 누르면 펴져요.
- 긁는 카드: 은박을 문지르면 숨은 그림이 나와요. 그림은 hub.json의 `shop` → `scratch`, 파일은 `media/scratch`. 검은 테두리를 잡으면 옮겨져요.
- 스티커: 다른 구성품 위에 놓으면 붙어서 같이 움직이고, 누르면 돌아가요. 글자는 첫 곡 제목과 폴라로이드 이름이에요.

글자와 색은 hub.json의 앨범 정보로 저절로 찍혀요(그리는 코드는 `assets/js/print.js`). `media/polaroid` · `poster` · `lp` · `scratch`의 그림을 바꿨으면 미리보기를 켠 채로 `node tools/make-thumbs.mjs`를 한 번 실행해 작은 그림(`이름-s.webp`)도 새로 구워 주세요.

## 테스트 순서도 (`assets/js/chart.js`)
질문과 답의 글은 hub.json에서 고치면 바로 바뀌어요. 질문을 더하거나 빼거나 이음을 바꿀 때는 `chart.js`에 자리와 선도 적어야 해요. 자리가 없는 질문이 있으면 PC에서도 폰처럼 한 칸씩 이어지는 모양으로 나와요.
