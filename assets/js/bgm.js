// 배경 음악(바에는 노래 제목만, 아티스트는 안 보임): hub.json의 bgm → tracks를 유튜브 화면 없이(1px, 투명) 차례로 틀고, 끝까지 가면 처음 곡으로 돌아간다.
// 소리 나는 자동재생은 브라우저가 막으므로, 불러오면 소리 없이 먼저 틀어 두고
// 첫 클릭·키에서 처음으로 되감아 소리를 켠다. 재생 바의 단추로 멈추고, 다시 틀고, 다음 곡으로 넘긴다. 제목을 누르면 노래 목록이 뜬다.
const OFF = 'hub-bgm-off';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

let api = null;
function loadApi() {
  if (api) return api;
  api = new Promise((done) => {
    if (window.YT?.Player) return done(window.YT);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); done(window.YT); };
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true;
    document.head.append(s);
  });
  return api;
}

export function mountBgm(bar, song) {
  const list = (song?.tracks || []).filter((t) => t.youtube); if (!bar || !list.length) return;
  const vid = (n) => String(list[n].youtube).trim(); let i = 0, loaded = 0, fails = 0;
  bar.hidden = false;
  bar.innerHTML = `
    <button type="button" class="bgm-btn" aria-pressed="false" aria-label="노래 틀기">
      <svg class="i-play" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.8v8.4L10 6z"/></svg>
      <svg class="i-pause" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.6 1.8h2.4v8.4H2.6zM7 1.8h2.4v8.4H7z"/></svg>
    </button>
    <button type="button" class="bgm-meta" aria-expanded="false" aria-controls="bgm-list">
      <span class="bgm-name"><b></b></span>
      <span class="bgm-line" aria-hidden="true"><span class="bgm-track"><i class="bgm-fill"></i></span></span>
    </button>
    ${list.length > 1 ? '<button type="button" class="bgm-btn bgm-next" aria-label="다음 노래"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1.6 1.8v8.4L8 6zM8.6 1.8h1.8v8.4H8.6z"/></svg></button>' : ''}
    <ol class="bgm-list" id="bgm-list" aria-label="노래 목록" hidden>${list.map((t, n) => `<li><button type="button" data-n="${n}"><span>${n + 1}</span><b>${esc(t.title)}</b><i class="eq" aria-hidden="true"><i></i><i></i><i></i></i></button></li>`).join('')}</ol>
    <div class="bgm-yt" aria-hidden="true"><div></div></div>`;
  const btn = bar.querySelector('.bgm-btn'), fill = bar.querySelector('.bgm-fill'), meta = bar.querySelector('.bgm-meta'), menu = bar.querySelector('.bgm-list');
  let player = null, ready = false, wanted = sessionStorage.getItem(OFF) !== '1', woke = false, tick = 0;

  // 제목이 칸보다 길면 트는 동안 천천히 오간다(shop.css의 .long)
  const name = bar.querySelector('.bgm-name'), text = name.querySelector('b');
  const fit = () => { name.classList.remove('long'); const over = text.offsetWidth - name.clientWidth; name.classList.toggle('long', over > 1); name.style.setProperty('--ov', `${-over - 14}px`); name.style.setProperty('--sec', `${Math.max(5, over / 14).toFixed(1)}s`); };
  const label = () => { text.textContent = list[i].title || ''; name.title = list[i].title || ''; fill.style.transform = 'scaleX(0)'; fit(); meta.setAttribute('aria-label', `노래 목록, 지금 곡 ${list[i].title || ''}`); menu.querySelectorAll('button').forEach((b, n) => (n === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); };
  label(); document.fonts?.ready.then(fit); new ResizeObserver(fit).observe(name);

  const show = (on) => {
    bar.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', on ? '노래 멈추기' : '노래 틀기');
  };
  const progress = () => {
    if (!ready) return;
    const t = player.getCurrentTime?.() || 0, d = player.getDuration?.() || 0;
    fill.style.transform = `scaleX(${d ? Math.min(1, t / d) : 0})`;
  };
  // 소리 켜고 처음부터(첫 손길에서 한 번)
  const wake = () => {
    if (woke || !wanted) return; woke = true;
    if (!ready) return; // 준비되면 onReady에서 마저
    player.seekTo(0, true); player.unMute(); player.setVolume(song.volume ?? 60); player.playVideo();
  };
  const step = (n) => { i = (i + n + list.length) % list.length; label(); if (ready) { loaded = i; player.loadVideoById(vid(i)); } };
  const first = (e) => {
    if (e.target.closest?.('.bgm-btn')) return; // 단추는 단추대로
    removeEventListener('pointerdown', first, true); removeEventListener('keydown', first, true);
    wake();
  };
  addEventListener('pointerdown', first, true); addEventListener('keydown', first, true);

  btn.addEventListener('click', () => {
    removeEventListener('pointerdown', first, true); removeEventListener('keydown', first, true);
    if (!ready) { wanted = !wanted; woke = wanted; show(wanted); return; }
    const playing = player.getPlayerState() === 1 && !player.isMuted();
    if (playing) { wanted = false; sessionStorage.setItem(OFF, '1'); player.pauseVideo(); show(false); }
    else {
      wanted = true; sessionStorage.removeItem(OFF);
      if (!woke) { woke = true; player.seekTo(0, true); }
      player.unMute(); player.setVolume(song.volume ?? 60); player.playVideo(); show(true);
    }
  });

  // 고른 곡(또는 다음 곡)을 소리 켜고 튼다
  const pick = (n) => {
    removeEventListener('pointerdown', first, true); removeEventListener('keydown', first, true);
    wanted = woke = true; fails = 0; sessionStorage.removeItem(OFF); if (ready) { player.unMute(); player.setVolume(song.volume ?? 60); } step(n - i); show(true);
  };
  bar.querySelector('.bgm-next')?.addEventListener('click', () => pick(i + 1));
  const fold = (open) => { menu.hidden = !open; meta.setAttribute('aria-expanded', String(open)); };
  meta.addEventListener('click', () => fold(menu.hidden));
  menu.addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (b) pick(+b.dataset.n); });
  document.addEventListener('click', (e) => { if (!menu.hidden && !bar.contains(e.target)) fold(false); });
  bar.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { fold(false); meta.focus(); } });

  loadApi().then((YT) => {
    loaded = i;
    player = new YT.Player(bar.querySelector('.bgm-yt > div'), {
      width: 1, height: 1, videoId: vid(i),
      playerVars: { autoplay: 0, controls: 0, disablekb: 1, fs: 0, rel: 0, iv_load_policy: 3, playsinline: 1 },
      events: {
        onReady() {
          ready = true; if (loaded !== i) { loaded = i; player.cueVideoById(vid(i)); }
          if (wanted) { player.mute(); player.playVideo(); } // 소리 없이 먼저(어디서나 허용됨)
          if (woke && wanted) { woke = false; wake(); }
          clearInterval(tick); tick = setInterval(progress, 500);
        },
        onStateChange(e) {
          const S = YT.PlayerState;
          if (e.data === S.ENDED) { if (woke && list.length > 1) step(1); else { player.seekTo(0, true); player.playVideo(); } return; } // 다음 곡으로(소리를 켜기 전이면 첫 곡에 머문다)
          if (e.data === S.PLAYING) fails = 0;
          if (e.data === S.PLAYING || e.data === S.PAUSED) show(e.data === S.PLAYING && !player.isMuted() && wanted); // 곡을 바꾸며 불러오는 동안에는 단추를 그대로 둔다
          if (!wanted && e.data === YT.PlayerState.PLAYING && !player.isMuted()) player.pauseVideo();
        },
        onError() { if (++fails < list.length) step(1); else show(false); }, // 막힌 영상은 건너뛴다
      },
    });
  });
}
