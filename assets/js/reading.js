// 이름이 어느 나라 식인지 보고 그 나라 소리로 읽는다. 아는 이름은 names.js에서 찾고, 없으면 나라마다 정해진 철자 규칙(외래어 표기법)으로 읽는다.
// 읽는 순서: 규칙이 철자를 소리 글자로 바꾸고(say) → 소리 글자를 한글로 모은다(build).
import { FR, IT, GB, DE, ES } from './names.js?v=1';
export const LIST = { FR, IT, DE, ES, GB };

/* ── 소리 글자 → 한글 ── */
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', JONG = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
const join = ([c, v, t]) => String.fromCharCode(0xac00 + (CHO.indexOf(c) * 21 + JUNG.indexOf(v)) * 28 + JONG.indexOf(t));
const VOW = { a: 'ㅏ', e: 'ㅔ', i: 'ㅣ', o: 'ㅗ', u: 'ㅜ', U: 'ㅡ', Y: 'ㅟ', O: 'ㅚ', E: 'ㅐ', A: 'ㅓ' };
const ONSET = { p: 'ㅍ', t: 'ㅌ', k: 'ㅋ', b: 'ㅂ', d: 'ㄷ', g: 'ㄱ', f: 'ㅍ', v: 'ㅂ', s: 'ㅅ', z: 'ㅈ', S: 'ㅅ', J: 'ㅈ', C: 'ㅊ', c: 'ㅊ', m: 'ㅁ', n: 'ㄴ', G: 'ㄴ', l: 'ㄹ', r: 'ㄹ', h: 'ㅎ', H: 'ㅎ', X: 'ㅎ' }; // S 시, J 지, C 치, c 츠, G 냐, H 히, X 흐, N 받침 ㅇ
const YA = { ㅏ: 'ㅑ', ㅓ: 'ㅕ', ㅔ: 'ㅖ', ㅗ: 'ㅛ', ㅜ: 'ㅠ', ㅡ: 'ㅠ', ㅐ: 'ㅒ' }, WA = { ㅏ: 'ㅘ', ㅔ: 'ㅞ', ㅣ: 'ㅟ', ㅗ: 'ㅝ', ㅜ: 'ㅜ', ㅐ: 'ㅙ', ㅓ: 'ㅝ' };
// o.shut 안울림소리 앞의 p·k를 받침으로, o.end 맨 끝 p·t·k를 받침으로, o.ng k·g 앞 n을 ㅇ으로, o.tail 혼자 남은 소리에 붙는 모음
function build(s, o = {}) {
  const out = [], tail = { S: 'ㅠ', J: 'ㅜ', C: 'ㅣ', G: 'ㅠ', H: 'ㅣ', ...o.tail };
  const shut = (t) => { const k = out.at(-1); if (!k || k[2] !== ' ' || (k[3] && !'ㄹㄴㅁ'.includes(t))) return false; k[2] = t; return true; };
  for (let i = 0; i < s.length; i++) {
    let c = s[i], on = 'ㅇ', soft = '';
    if (c === 'N') { shut('ㅇ'); continue; }
    if (!VOW[c]) {
      const next = s[i + 1] || '', glide = /[jw]/.test(next) && VOW[s[i + 2]];
      if (c === 'j' || c === 'w') { if (!VOW[next]) { out.push(['ㅇ', c === 'j' ? 'ㅠ' : 'ㅜ', ' ']); continue; } soft = c; } else if (VOW[next] || glide) {
        if (c === 'l') shut('ㄹ'); on = ONSET[c]; soft = glide ? next : 'SG'.includes(c) ? 'j' : ''; if (glide) i += 1;
      } else {
        if (c === 'n' && shut(o.ng && /[kg]/.test(next) ? 'ㅇ' : 'ㄴ')) continue; if (c === 'm' && shut('ㅁ')) continue;
        if (c === 'l' && shut('ㄹ')) { if (/^[mn]$/.test(s.slice(i + 1))) { out.push(['ㄹ', 'ㅡ', next === 'm' ? 'ㅁ' : 'ㄴ']); break; } continue; }
        const t = { p: 'ㅂ', k: 'ㄱ', t: 'ㅅ' }[c]; if (t && (next ? (o.shut === 'k' ? c === 'k' && /[ts]/.test(next) : o.shut && c !== 't' && /[ptksSCcf]/.test(next)) : o.end) && shut(t)) continue;
        out.push([ONSET[c], tail[c] || 'ㅡ', ' ', 1]); continue;
      }
      i += 1; c = s[i];
    }
    const v = VOW[c]; out.push([on, soft === 'j' ? YA[v] || v : soft === 'w' ? WA[v] || v : v, ' ']);
  }
  return out.map(join).join('');
}
// 규칙 [철자, 소리]를 위에서부터 대 본다
const rules = (list) => list.map(([re, to]) => [new RegExp(re.source, 'y'), to]);
function say(s, list) { let out = ''; for (let i = 0; i < s.length;) { let hit = 0; for (const [re, to] of list) { re.lastIndex = i; const m = re.exec(s); if (m && m[0]) { out += to; i += m[0].length; hit = 1; break; } } if (!hit) i += 1; } return out; }

/* ── 프랑스 ── */
const FRENCH = rules([
  [/tion/, 'sioN'], [/eau/, 'o'], [/(?<=[jg])ean(?![aeiouyn'])/, 'aN'], [/(?<=[jg])ea(?=nn)/, 'a'], [/ae(?!l)/, 'e'],
  [/oin(?![aeiouynm'])/, 'uEN'], [/oy(?=[aeiouéè])/, 'uaj'], [/o[iîyê]/, 'ua'],
  [/ouill|ouil$/, 'uj'], [/(?:eu|œu|ue)ill|(?:eu|ue)il$/, 'Oj'], [/eill|eil$/, 'ej'], [/aill|ail$/, 'aj'], [/(?<=v|^m|^l|ch)ill|(?<=[gcr])ill(?=')/, 'il'], [/(?<=[^aeiouy])ill/, 'ij'],
  [/ay(?=[aeiouéè])/, 'aj'], [/uy(?=[aeiouéè])/, 'Yj'], [/ey(?=[aeiouéè])/, 'ej'], [/^y(?=[aeiouéè])/, 'j'],
  [/(?:[ae][iî]|[iîïy])[nm](?![aeiouyéèêëïîâàôûhnm'])/, 'EN'], [/(?<=[iéy])en(?![aeiouyéèêëïîâàôûhnm'])/, 'EN'], [/(?:a[eë]|[aâe])[nm](?![aeiouyéèêëïîâàôûhnm'])/, 'aN'], [/o[nm](?![aeiouyéèêëïîâàôûhnm'])/, 'oN'], [/u[nm](?![aeiouyéèêëïîâàôûhnm'])/, 'EN'],
  [/a[iî]|e[iîy]|ay/, 'e'], [/au/, 'o'], [/o[uùû]/, 'u'], [/œu|oeu|eu|œ/, 'O'], [/u[iîy]/, 'Y'], [/[éèêë]/, 'e'], [/[aàâ]/, 'a'], [/[iîïy]/, 'i'], [/[oô]/, 'o'],
  [/gu(?=[eiyéèêî'])/, 'g'], [/c?qu/, 'k'], [/[uùûü]/, 'Y'],
  [/^des(?=[bcdfghjklmnprtv])/, 'de'], [/es(?=ne')/, 'e'], [/(?<=^h?)e/, 'e'], [/e(?=[aàâoô])/, 'e'], [/e(?=([bcdfgklmnprstvz])\1|x|[bcdfgjklmnpqrstvz](?:[bcdfgjkmnpqstvz]|$|')|[bcdfgjklmnpqrstvz][lrh]?')/, 'e'], [/e(?=(?:ph|th)'?$)/, 'e'], [/(?<=^!?[^aeiouy!]{1,2})e(?<!^!.*)(?<!^(?:l|ch)e)(?<!^de(?!s))(?!(?<=^re)n[ao])/, 'e'], [/(?<!^!.*)(?<![uh])e(?=[lmnr]i(?:[eéqcs]|'|$))/, 'e'], [/(?<=.l|ain|ein|nn)e/, ''], [/e/, 'U'],
  [/ch(?=[rln])/, 'k'], [/s?ch/, 'S'], [/sc(?=[eiyéèê])/, 's'], [/cc(?=[eiyéèê])/, 'ks'], [/c(?=[eiyéèêîï'])|ç/, 's'], [/ck|c+|q|k+/, 'k'],
  [/gn/, 'G'], [/ge(?=[aouâô])/, 'J'], [/g(?=[eiyéèêî'])|j/, 'J'], [/g+h?/, 'g'], [/ph|f+/, 'f'], [/th|t+/, 't'], [/ss/, 's'], [/(?<=[aeiouyéèêëïîâàôû])s(?=[aeiouyéèêëïîâàôû'])/, 'z'], [/s/, 's'],
  [/^x/, 'gz'], [/x/, 'ks'], [/z+/, 'z'], [/w|v+/, 'v'], [/b+/, 'b'], [/d+/, 'd'], [/l+/, 'l'], [/m+/, 'm'], [/n+/, 'n'], [/p+/, 'p'], [/r+/, 'r'],
]);
function french(w) {
  let s = w.replace(/œ/g, 'oeu').replace(/aul[tdx]s?$/, 'au').replace(/(?<=..)(?<!s|iu|ï|è|ia|[^aou]y)s$/, ''); // 끝의 s는 소리가 없다
  if (/[aeiouyéèêëïîâàôû].*e$/.test(s)) s = s.slice(0, -1) + "'"; // 끝의 e도 소리가 없고, 대신 앞 자음이 살아난다
  else { s = s.replace(/(?<=..)(?<![sc])[tdpxz]$/, '').replace(/(?<=[nm]|er(?=c))[gcpb]$/, '').replace(/e$/, 'é'); if (/[aeiouyéèêëïîâàôû].*ers?$/.test(w)) s = s.slice(0, -2) + 'é'; }
  return build(say((s.match(/[éèêë]/) && /[éèêë]/.test(w) ? '!' : '') + s, FRENCH), { shut: true }); // '!' = 악센트를 적은 이름: 악센트 없는 e는 '으'로
}

/* ── 이탈리아 ── */
const ITALIAN = rules([
  [/sch/, 'sk'], [/sci(?=[aou])/, 'S'], [/sc(?=[ei])/, 'S'], [/gli/, 'li'], [/gni(?=[aou])|gn/, 'G'], [/c+h/, 'k'], [/g+h/, 'g'], [/^ci(?=[aou])/, 'C'], [/c+(?=[ei])/, 'C'], [/c?q+u(?=[aeio])/, 'kw'],
  [/g+i(?=[aeou])/, 'J'], [/g+(?=[ei])/, 'J'], [/gu(?=[aeio])/, 'gw'], [/c+|q+|k+/, 'k'], [/g+/, 'g'], [/z+/, 'C'], [/s+/, 's'], [/ph|f+/, 'f'], [/h/, ''], [/j(?=[aeou])/, 'j'], [/[jyi]/, 'i'], [/x/, 'ks'], [/w|v+/, 'v'],
  [/mm/, 'mm'], [/nn/, 'nn'], [/b+/, 'b'], [/d+/, 'd'], [/l+/, 'l'], [/m/, 'm'], [/n/, 'n'], [/p+/, 'p'], [/r+/, 'r'], [/t+h?/, 't'], [/a/, 'a'], [/e/, 'e'], [/o/, 'o'], [/u/, 'u'],
]);
/* ── 스페인 ── */
const SPANISH = rules([
  [/ch/, 'C'], [/ll(?=[aeiou])/, 'j'], [/ñ/, 'G'], [/qu(?=[ei])/, 'k'], [/gu(?=[ei])/, 'g'], [/gu(?=[ao])/, 'gw'], [/g(?=[ei])|j/, 'h'], [/c(?=[ei])|z|s+/, 's'], [/c+|q|k/, 'k'], [/g+/, 'g'], [/^x(?=[aeiou])/, 'h'], [/x/, 'ks'], [/h/, ''], [/y(?=[aeiou])/, 'j'], [/[iy]/, 'i'],
  [/b|v|w/, 'b'], [/d/, 'd'], [/f|ph/, 'f'], [/l+/, 'l'], [/m+/, 'm'], [/n+/, 'n'], [/p+/, 'p'], [/r+/, 'r'], [/t+h?/, 't'], [/a/, 'a'], [/e/, 'e'], [/o/, 'o'], [/u/, 'u'],
]);
/* ── 독일 ── */
const GERMAN = rules([
  [/tsch/, 'C'], [/sch/, 'S'], [/^s(?=[pt])|(?<=[lnr])s(?=tein|tadt)/, 'S'], [/chs/, 'ks'], [/^ch(?=[rlao])/, 'k'], [/(?<=[aou])ch/, 'X'], [/ch/, 'H'], [/ig$/, 'iH'], [/ck|c|k+/, 'k'],
  [/e[iy]|a[iy]/, 'ai'], [/eu|äu/, 'oi'], [/au/, 'au'], [/(?<=..)iel$/, 'iel'], [/ieh?/, 'i'], [/ä|ae(?!l)/, 'e'], [/ö|oe/, 'O'], [/ü|ue(?!l(?!l))/, 'Y'], [/er$/, 'A'], [/(?<=[aeiouäöü])r$/, 'A'], [/(?<=[aeiouäöü])h(?!a)/, ''], [/h/, 'h'],
  [/^y/, 'i'], [/j/, 'j'], [/y/, 'i'], [/qu/, 'kv'], [/tz|ts|z+/, 'c'], [/ss|ß/, 's'], [/s(?=[aeiouäöü])/, 'z'], [/s/, 's'], [/ph|pf|f+|v/, 'f'], [/w/, 'v'], [/x/, 'ks'],
  [/ng(?=[aeiouäöürl])/, 'Ng'], [/ng/, 'N'], [/n(?=k)/, 'N'], [/dt|th|t+/, 't'], [/dd/, 'd'], [/bb/, 'b'], [/gg/, 'g'], [/d(?![aeiouäöülr])/, 't'], [/d/, 'd'], [/b(?![aeiouäöülr])/, 'p'], [/b/, 'b'], [/g(?![aeiouäöülrn])/, 'k'], [/g/, 'g'],
  [/l+/, 'l'], [/m+/, 'm'], [/n+/, 'n'], [/p+/, 'p'], [/^rh|r+/, 'r'], [/a+/, 'a'], [/e+/, 'e'], [/i+/, 'i'], [/o+/, 'o'], [/u+/, 'u'],
]);

/* ── 영국(뒷말이 정해진 성: Ashford, Blackwood, Worcester) ── */
const pairs = (s) => { const a = s.trim().split(/\s+/); return a.flatMap((w, i) => (i % 2 ? [] : [[w, a[i + 1]]])); };
const END = pairs('chester 체스터 cester 스터 shire 셔 bury 베리 borough 버러 burgh 버러 worthy 워디 worth 워스 ford 퍼드 woods 우즈 wood 우드 field 필드 stone 스톤 bridge 브리지 ridge 리지 brooks 브룩스 brooke 브룩 brook 브룩 hurst 허스트 weather 웨더 feather 페더 croft 크로프트 thorpe 소프 thorp 소프 wright 라이트 knight 나이트 night 나이트 light 라이트 smith 스미스 house 하우스 heart 하트 hart 하트 bourne 번 burne 번 burn 번 stead 스테드 cliffe 클리프 cliff 클리프 graves 그레이브스 grave 그레이브 grove 그로브 water 워터 berry 베리 leigh 리 ley 리 lands 랜즈 land 랜드 wick 윅 well 웰 ward 워드 dale 데일 gate 게이트 shade 셰이드 shaw 쇼 lock 록 locke 록 crest 크레스트 moor 무어 more 모어 hill 힐 way 웨이 port 포트 fall 폴 falls 폴스 hawk 호크 wolf 울프 thorn 손 thorne 손 star 스타 rose 로즈 ton 턴 son 슨 man 먼 by 비').sort((a, b) => b[0].length - a[0].length);
const ENDS = Object.fromEntries(END), HEAD = Object.fromEntries(pairs('black 블랙 ash 애시 raven 레이븐 ravens 레이븐스 white 화이트 whit 휘트 gold 골드 golden 골든 silver 실버 red 레드 green 그린 blue 블루 night 나이트 winter 윈터 winters 윈터스 summer 서머 summers 서머스 fair 페어 light 라이트 dark 다크 rose 로즈 moon 문 sun 선 star 스타 stone 스톤 wood 우드 oak 오크 elm 엘름 thorn 손 hawk 호크 hawks 호크스 wolf 울프 king 킹 kings 킹스 queens 퀸스 love 러브 long 롱 north 노스 south 사우스 east 이스트 west 웨스트 high 하이 church 처치 sher 셔 hart 하트 mill 밀 new 뉴 old 올드 frost 프로스트 storm 스톰 iron 아이언 stan 스탠 strat 스트랫 craw 크로 wal 월 wake 웨이크 water 워터 wins 윈스 win 윈 ells 엘스 hazel 헤이즐 rain 레인 snow 스노 fox 폭스 cross 크로스 wild 와일드 under 언더 over 오버 ever 에버 steel 스틸 sword 소드 har 할 hol 홀 hunting 헌팅 hamp 햄프 north 노스 nor 노 dun 던 lin 린 ket 케터 good 굿 god 고드 whip 휘프 wal 월 wool 울 corn 콘 grey 그레이 gray 그레이 marl 말 clay 클레이 bright 브라이트 swan 스완 ains 에인즈 farns 판즈 wads 워즈 chats 채츠 butter 버터 bever 베벌 blake 블레이크 wake 웨이크 stock 스톡 somer 서머 glou 글로 bi 비 cole 콜 hemming 헤밍 lang 랭 ather 애서 apple 애플 cran 크랜 duck 덕 ever 에버 fal 팰 free 프리 glad 글래드 cheese 치즈 cam 캠 hay 헤이 gal 갤 pen 펜 row 로 stran 스트랜 thorn 손 tem 템플 whar 와'));
const ENGLISH = rules([
  [/igh/, 'ai'], [/tch|ch/, 'C'], [/sh/, 'S'], [/th/, 's'], [/ck|k+|c(?![eiy])/, 'k'], [/c/, 's'], [/ng/, 'N'], [/n(?=k)/, 'N'], [/ee|ea/, 'i'], [/oo/, 'u'], [/ai|ay|ey/, 'ei'], [/ow|ou/, 'au'], [/oa/, 'o'], [/aw|au/, 'o'], [/ar(?![aeiouy])/, 'a'], [/or(?![aeiouy])/, 'o'], [/[eiu]r(?![aeiouy])/, 'A'],
  [/a(?=[bcdfgklmnprstvz]e)/, 'ei'], [/i(?=[bcdfgklmnprstvz]e)/, 'ai'], [/o(?=[bcdfgklmnprstvz]e)/, 'o'], [/(?<=[bcdfgklmnprstvz])e$/, ''], [/a/, 'E'], [/e/, 'e'], [/[iy]/, 'i'], [/o/, 'o'], [/u/, 'A'], [/qu/, 'kw'], [/wh|w/, 'w'], [/x/, 'ks'], [/ph|f+/, 'f'], [/j|g(?=[ei])/, 'J'], [/g+/, 'g'], [/s+/, 's'],
  [/b+/, 'b'], [/d+/, 'd'], [/h/, 'h'], [/l+/, 'l'], [/m+/, 'm'], [/n+/, 'n'], [/p+/, 'p'], [/r+/, 'r'], [/t+/, 't'], [/v+/, 'v'], [/z+/, 'z'],
]);
const english = (s) => HEAD[s] || GB[s] || build(say(s, ENGLISH), { shut: true, end: true, tail: { S: 'ㅣ', J: 'ㅣ' } });
// 뒷말을 떼어 읽는다. 정해진 뒷말이 없으면 null
export function compound(w, known = {}) {
  const mc = /^ma?c(?=[bcdfghjklmnpqrstvwxyz].*[aeiouy])/.exec(w); if (mc && w.length > 5) { const r = w.slice(mc[0].length).replace(/^k/, ''); return (/^mack|^mck/.test(w) ? '매' + (r[0] === w[mc[0].length] ? '' : 'ㅋ') : '맥').replace('매ㅋ', '맥') + (known[r] || compound(r, known) || english(r)); }
  const ham = /^(.+?)(ng|[bcdfgklmnprstvz]*)ham$/.exec(w); if (ham && ham[1].length > 0 && w.length > 5 && /[aeiouy]/.test(ham[1] + ham[2])) { const s = ham[1] + ham[2]; return ham[2] === 'ng' ? english(s) + '엄' : build(say(s, ENGLISH) + 'Am', { shut: true }); }
  if (w.length > 3 && (ENDS[w] || HEAD[w])) return ENDS[w] || HEAD[w];
  for (const [e, k] of END) if (w.endsWith(e) && w.length > e.length + 1) { const s = w.slice(0, -e.length); if (!/[aeiouy]/.test(s)) continue; const h = HEAD[s] || known[s] || GB[s] || english(s), c = h.charCodeAt(h.length - 1); return (/^l(?:ey|eigh|ocke?|ands?)$/.test(e) && (c - 0xac00) % 28 === 0 ? h.slice(0, -1) + String.fromCharCode(c + 8) : h) + k; } // Hartley 하틀리
  return null;
}

/* ── 어느 나라 식인가 ── */
const FORM = {
  FR: [[/[èêëçœâîïôûæ]/, 4], [/é/, 3], [/(?:eaux?|aul[tdx]|oux|[ae]ux|oix|ieu|ienne|i[eè]re|euil|eille|ogne|agne|[iy]gnon|illon|oir|igny|ouse|cques|que)s?$/, 3], [/^(?:beau|jean)|champs?$|fleur|blanc|noir|^saint./, 3], [/..(?:ois|ette|otte|ien|quet|eur|uis|onne|aire|aise|illes?|esnes?|court)$|^chev/, 2], [/^du[bcfgjlmpqrtv]/, 1], [/euse$/, 1], [/^de[lsr]|^le[bcdfgjlmnprstv]|^mont/, 1], [/vain$|[vbtd]re$|age$|aine?s?$/, 1], [/clair$/, 2], [/(?:ine|ance|ais|ot|asse|ard|mont|ville|elle|et|lle|ier|in|on|ac|and)$/, 1]],
  IT: [[/gli[aeo]|[aeiou]cc[hi]|cchi|ggi|zz[aeiou]|uolo$|ucci|[àòìù]$/, 4], [/..(?:etti|elli|ello|etta|etto|otto|otti|ini|esco|esca|enz[aoi]|anz[aoi]|azi[oa]|izi[oa]|accio|one|ino|ini|ano|iero|ieri|elli)$/, 2], [/(?<!n)gh[ie]|gi[aou]|sci|^chi[ao]/, 2], [/gn[aeio]/, 1], [/(?:[td]{2}|ss|nn|ll|rr)[aeio]$|[bdfglmnprstvz]i$/, 1]],
  DE: [[/[äöß]|ü/, 4], [/^sch|sch$|..(?:stein|mann|hardt|hausen|heim|helm|hild[e]?|gard|wald|fried|lieb|traut|linde)$|tsch/, 3], [/..(?:berg|burg|bach|brand|wig|rich|bert|mund|feld|tz)$|^w[ie]lh|^f?ried|ei[dnmtzs]/, 1]],
  ES: [[/ñ/, 5], [/[áíóú]/, 3], [/..(?:[aeio]z|illo|uez|ita|ito)$/, 2], [/rr[aeio]|qui|gue[rl]|ado$|ero$|dad$/, 1]],
};
const JP = /^(?:(?:ky|gy|sh|ch|ny|hy|my|ry|ts|[kgsztdnhbpmrjyfw])?[aiueo]|n(?![aiueoy]))+$/; // 일본 이름과 헷갈리는 철자
const PART = { d: 'FR1 IT1', l: 'FR2', de: 'FR1 ES1', du: 'FR4', des: 'FR3', le: 'FR2', la: 'FR1 ES1 IT1', les: 'FR2', di: 'IT3', della: 'IT4', dell: 'IT4', dalla: 'IT4', degli: 'IT4', dei: 'IT3', dal: 'IT3', da: 'IT1', lo: 'IT2', del: 'ES1 IT1', von: 'DE4', vom: 'DE4', zu: 'DE2', zum: 'DE3', los: 'ES3', las: 'ES3', saint: 'FR2', sainte: 'FR3' };
const PARTKO = { FR: { de: '드', du: '뒤', des: '데', le: '르', la: '라', les: '레', saint: '생', sainte: '생트', et: '에' }, IT: { di: '디', de: '데', della: '델라', dalla: '달라', degli: '델리', dei: '데이', dal: '달', da: '다', del: '델', la: '라', lo: '로', san: '산', santa: '산타' }, ES: { de: '데', del: '델', la: '라', los: '로스', las: '라스', y: '이', san: '산', santa: '산타', da: '다' }, DE: { von: '폰', vom: '폼', zu: '추', zum: '춤', van: '판', der: '데어', den: '덴' } };
const bare = (w) => w.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), low = (w) => w.normalize('NFC').toLowerCase();
const LANDS = ['FR', 'IT', 'DE', 'ES'];
function shape(w, k) { // 철자 생김새로 매긴 점수
  const p = { FR: 0, IT: 0, DE: 0, ES: 0 }, jp = JP.test(k) && low(w) === k;
  for (const n of LANDS) for (const [re, v] of FORM[n]) if (re.test(low(w)) && (!jp || v > 3)) p[n] += v === 1 ? 0.9 : v; // 약한 낌새(1)는 둘이 모여도 혼자서는 모자란다
  if (/[wk]|sh|ng$|ee|oo/.test(k)) { p.FR = Math.min(p.FR, 0); p.IT = 0; p.ES = 0; } if (!/[aeio]$/.test(k)) p.IT = 0;
  return p;
}
const top = (p, least) => { const [a, b] = LANDS.map((n) => [n, p[n]]).sort((x, y) => y[1] - x[1]); return a[1] >= least && a[1] > b[1] ? a[0] : null; };
// 이름 전체를 보고 정한다: Charles는 찰스지만 Charles Dubois는 샤를 뒤부아
export function nation(words, known) {
  if (words.length === 1 && (known[low(words[0])] || GB[low(words[0])])) return null;
  const sum = { FR: 0, IT: 0, DE: 0, ES: 0 }; let en = 0;
  for (const w of words) {
    const k = bare(w); if (PART[k] && words.length > 1) { for (const x of PART[k].split(' ')) sum[x.slice(0, 2)] += +x[2]; continue; }
    const at = LANDS.filter((n) => LIST[n][k]), p = shape(w, k), accent = low(w) !== k;
    if (GB[k] || (known[k] && !at.length)) for (const n of LANDS) if (!at.includes(n)) p[n] = 0;
    if (GB[k]) en += at.length ? 1 : 4; else if (known[k]) en += at.length ? 1 : 2; else if (!at.length && compound(k, known) && !top(p, 3)) en += 2;
    for (const n of LANDS) { const listed = at.includes(n) ? (at.length === 1 && !GB[k] ? (known[k] && known[k] !== LIST[n][k] ? 1 : 4) : known[k] === LIST[n][k] ? 2 : 1) : 0; sum[n] += listed + (accent || !known[k] ? (at.length && !at.includes(n) ? 0 : p[n]) : 0); }
  }
  const best = top(sum, 2); return best && sum[best] > en ? best : null;
}
export function byRule(w, land) { const k = bare(w); return land === 'FR' ? french(low(w)) : land === 'IT' ? build(say(k, ITALIAN), { ng: true }) : land === 'DE' ? build(say(low(w), GERMAN), { shut: 'k' }) : build(say(low(w).replace(/[áéíóúü]/g, (c) => bare(c)), SPANISH), { shut: true, ng: true }); }
// 한 낱말을 읽는다. land는 nation()이 정한 나라(없으면 null). 모르면 null → hangul.js가 영어 철자대로 읽는다
export function foreign(w, land, known) {
  const k = bare(w); if (land) { const r = PARTKO[land][k] || LIST[land][k]; if (r) return r; }
  if (known[k]) return known[k]; if (GB[k]) return GB[k];
  const at = LANDS.filter((n) => LIST[n][k]); if (at.length) return LIST[at[0]][k];
  const p = shape(w, k), own = top(p, land ? 3 : 2); if (own) return byRule(w, own);
  if (land && !(land !== 'DE' && /[wk]|sh|ng$|ee|oo/.test(k))) return byRule(w, land);
  return null;
}

// 나라별 이름 목록에 있는가. land를 주면 그 나라 목록만, 안 주면 모든 나라와 영어 이름까지 본다
export const listed = (k, land) => (land === undefined ? !!GB[k] || LANDS.some((n) => LIST[n][k]) : !!land && !!LIST[land][k]);
