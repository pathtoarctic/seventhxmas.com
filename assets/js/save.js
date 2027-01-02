// 만든 사진을 기기에 저장한다(카드점·2인조 꾸미기가 같이 쓴다).
// 컴퓨터는 내려받기, 아이폰은 공유 창(이미지 저장). 안드로이드 공유 창에는 사진에 저장이 없어서, 바로 내려받으면서 사진을 크게 띄운다(꾹 눌러도 저장된다).
// 카카오톡·X 같은 앱 속 브라우저는 내려받기 자체가 막혀 있어서, 만든 것을 주소에 담아 크롬에서 이어 연다.
const UA = navigator.userAgent, DROID = /Android/i.test(UA), INAPP = DROID && /; wv\)|KAKAOTALK|NAVER\(inapp|Instagram|FBA[NV]|\bLine\/|Twitter|DaumApps|Barcelona|Discord/i.test(UA);
const ko = (s) => `<small lang="ko">(${s})</small>`, outside = (hash) => { const u = location.origin + location.pathname + hash; return /KAKAOTALK/i.test(UA) ? `kakaotalk://web/openExternal?url=${encodeURIComponent(u)}` : `intent://${u.replace(/^https?:\/\//, '')}#Intent;scheme=${location.protocol.slice(0, -1)};package=com.android.chrome;end`; };

export const pack = (o) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unpack = (s) => { try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))); } catch { return null; } };

// hash: 크롬에서 이어 열 주소. wait를 주면, 시간이 지나 아이폰 공유 창이 막혔을 때 false를 돌려준다(한 번 더 눌러 받게)
export async function hand(file, hash, wait) {
  if (DROID) { show(file, hash); return true; }
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return true; } catch (x) { if (x.name === 'AbortError') return true; if (wait && x.name === 'NotAllowedError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return true;
}

function show(file, hash) {
  const url = URL.createObjectURL(file), d = document.createElement('dialog'); d.className = 'sv'; d.setAttribute('aria-label', '저장할 사진');
  d.innerHTML = `<img alt="저장할 사진"><p>${INAPP ? `Saving is blocked here ${ko('이 앱에선 저장이 막혀 있어요')}` : `Or hold the picture to save ${ko('안 되면 사진을 꾹 눌러 저장')}`}</p><div><a class="btn">${INAPP ? `Open in Chrome ${ko('크롬에서 열기')}` : `Save ${ko('저장')}`}</a><button type="button" class="btn line">Close ${ko('닫기')}</button></div>`;
  const a = d.querySelector('a'); d.querySelector('img').src = url; if (INAPP) a.href = outside(hash); else { a.href = url; a.download = file.name; }
  d.querySelector('button').addEventListener('click', () => d.close()); d.addEventListener('close', () => { d.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); });
  document.body.append(d); d.showModal(); if (!INAPP) a.click();
}
