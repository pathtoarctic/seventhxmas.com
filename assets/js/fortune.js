// 카드점의 속: 이름 두 개와 보는 사람 → 카드 세 장, 세 장의 족보, 이름 뒤에 붙는 조사. 화면은 table.js, 글은 content/cards.json.
// 글을 쓸 때 이름은 {A} {B}, 조사는 받침 있는 쪽으로 적는다: {A}은 {A}이 {A}을 {A}과 {A}아 {A}이랑 {A}으로 → 이름에 맞게 저절로 바뀐다.

export const SUITS = ['H', 'D', 'C', 'S'];
export const RANKS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const DECK = SUITS.flatMap((s) => RANKS.map((r) => s + r));
const SUIT_KO = { H: '하트', D: '다이아', C: '클로버', S: '스페이드' }, RANK_KO = { 1: '에이스', J: '잭', Q: '퀸', K: '킹' };
export const suit = (c) => c[0], rank = (c) => c.slice(1);
export const nameOf = (c) => `${SUIT_KO[suit(c)]} ${RANK_KO[rank(c)] || rank(c)}`;

/* ── 이름 → 카드 ── */
const plain = (s) => String(s || '').normalize('NFKC').toLowerCase().replace(/\s+/g, ''); // 띄어쓰기와 대소문자는 같은 이름으로 본다
function hash(str) { // cyrb53
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (const ch of str) { const c = ch.codePointAt(0); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return [a >>> 0, b >>> 0];
}
const dice = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// 이름을 적은 순서가 바뀌어도 같은 페어다. key는 이미 본 페어인지 알아볼 때 쓴다(이름은 남기지 않는다)
// read: 이름을 한글로 읽는 함수. erica와 에리카를 같은 이름으로 본다
// mine: 보는 사람마다 다른 값. 같은 페어라도 사람마다 패가 다르고, 한 사람이 다시 보면 늘 같다
export function deal(a, b, read = String, mine = '') {
  const two = [a, b].map((s) => ({ name: String(s).trim(), k: plain(read(String(s).trim())) })).sort((x, y) => (x.k < y.k ? -1 : x.k > y.k ? 1 : 0));
  const [h1, h2] = hash([...two.map((x) => x.k), ...(mine ? [mine] : [])].join('\u0000')), roll = dice(h1);
  if (roll() < 0.5) two.reverse();
  const left = [...DECK], cards = Array.from({ length: 3 }, () => left.splice(Math.floor(roll() * left.length), 1)[0]);
  return { A: two[0].name, B: two[1].name, cards, end: handOf(cards), luck: roll(), key: h1.toString(36) + h2.toString(36), mine };
}

// 7이 점을 안 봐 주는 페어인지(cards.json의 ours). 순서는 상관없고, 문장 부호도 빼고 본다
export function isOurs(a, b, ours) {
  const k = (s) => plain(s).replace(/[\p{P}\p{S}]/gu, ''), has = (list, s) => (list || []).some((n) => k(n) === k(s));
  return !!ours && ((has(ours.a, a) && has(ours.b, b)) || (has(ours.a, b) && has(ours.b, a)));
}

/* ── 세 장의 족보(쓰리 카드 포커). 아무것도 아니면 많은 무늬로 ── */
export function handOf(cards) {
  const n = cards.map((c) => RANKS.indexOf(rank(c)) + 1).sort((x, y) => x - y), s = cards.map(suit), many = SUITS.find((x) => s.filter((y) => y === x).length > 1);
  const flush = new Set(s).size === 1, run = (n[1] === n[0] + 1 && n[2] === n[1] + 1) || (n[0] === 1 && n[1] === 12 && n[2] === 13), kinds = new Set(n).size;
  if (flush && run) return 'straightflush';
  if (kinds === 1) return 'triple';
  if (run) return 'straight';
  if (flush) return `flush${s[0]}`;
  if (kinds === 2) return 'pair';
  return many ? `more${many}` : 'mixed';
}

/* ── 조사 ── */
// 이름 끝소리: 0 받침 없음, 1 받침 있음, 2 ㄹ받침, null 모름(한자 등)
export function tail(name) {
  const s = String(name).normalize('NFC').replace(/[\s\p{P}\p{S}]+$/u, ''), c = s.at(-1) || '', v = c.charCodeAt(0);
  if (v >= 0xac00 && v <= 0xd7a3) { const k = (v - 0xac00) % 28; return k === 0 ? 0 : k === 8 ? 2 : 1; }
  if (/[0-9]/.test(c)) return (/[a-z]/i.test(s) ? [0, 1, 0, 0, 0, 0, 0, 1, 0, 1] : [1, 2, 0, 1, 0, 0, 1, 2, 2, 0])[+c]; // TAIPAN-6 식스, 7 칠
  if (/[a-z]/i.test(c)) {
    if (/(^|[^a-z])[a-z]$/i.test(s) || (/[A-Z]{2}$/.test(s) && !/[AEIOUY]/.test(s.match(/[A-Z]+$/)[0]))) return /[lr]/i.test(c) ? 2 : /[mn]/i.test(c) ? 1 : 0; // 글자 하나씩 읽는 이름(R 알, N 엔)
    return /(l|[^hdl]le)$/i.test(s) || /lle$/i.test(s) ? 2 : /([mn]|ng|ck|ic|[aeiou]p|ob|[aeiou]ne|nne|[aeiou]me)$/i.test(s) ? 1 : 0;
  }
  if (/[\u3040-\u30ff]/.test(c)) return /[んン]/.test(c) ? 1 : 0;
  return null;
}
// [받침 있을 때, 없을 때, 모를 때]
const JOSA = { 이랑: ['이랑', '랑', '(이)랑'], 이나: ['이나', '나', '(이)나'], 이야: ['이야', '야', '(이)야'], 이라: ['이라', '라', '(이)라'], 이지: ['이지', '지', '(이)지'], 이네: ['이네', '네', '(이)네'], 으로: ['으로', '로', '(으)로'], 은: ['은', '는', '은(는)'], 이: ['이', '가', '이(가)'], 을: ['을', '를', '을(를)'], 과: ['과', '와', '과(와)'], 아: ['아', '야', '아(야)'] };
const SPOT = new RegExp(`\\{([AB])\\}(${Object.keys(JOSA).join('|')})?(?=([^]?))`, 'g');
// typed: 적은 그대로의 이름(영어 이름을 한글로 읽었을 때, 끝의 숫자를 영어로 읽을지 본다)
export function fill(text, who, typed = who) {
  return String(text || '').replace(SPOT, (m, k, j, next) => {
    const name = who[k]; if (!j) return name;
    if (j === '아' && /[가-힣]/.test(next)) return name + j; // '아'로 시작하는 다른 낱말
    const t = tail(/\d\W*$/.test(typed[k]) ? typed[k] : name); return name + JOSA[j][t === null ? 2 : t === 0 || (t === 2 && j === '으로') ? 1 : 0];
  });
}
