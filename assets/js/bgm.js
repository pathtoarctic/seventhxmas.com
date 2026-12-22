// 배경 음악(바에는 노래 제목만, 아티스트는 안 보임): 유튜브 영상 한 곡을 화면 없이(1px, 투명) 틀고 한 곡만 계속 반복한다.
// 소리 나는 자동재생은 브라우저가 막으므로, 불러오면 소리 없이 먼저 틀어 두고
// 첫 클릭·키(보통 커튼 여는 클릭)에서 처음으로 되감아 소리를 켠다. 재생 바의 단추로 멈추고 다시 틀 수 있다.
const OFF = 'hub-bgm-off';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const clock = (s) => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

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
  if (!bar || !song?.youtube) return;
  const id = String(song.youtube).trim();
  bar.hidden = false;
  bar.innerHTML = `
    <button type="button" class="bgm-btn" aria-pressed="false" aria-label="노래 틀기">
      <svg class="i-play" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.8v8.4L10 6z"/></svg>
      <svg class="i-pause" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.6 1.8h2.4v8.4H2.6zM7 1.8h2.4v8.4H7z"/></svg>
    </button>
    <div class="bgm-meta">
      <p class="bgm-name"><span class="bgm-eq" aria-hidden="true"><i></i><i></i><i></i></span><b>${esc(song.title || '')}</b></p>
      <p class="bgm-line" aria-hidden="true"><span class="bgm-track"><i class="bgm-fill"></i></span><span class="bgm-time">0:00</span></p>
    </div>
    <div class="bgm-yt" aria-hidden="true"><div></div></div>`;
  const btn = bar.querySelector('.bgm-btn'), fill = bar.querySelector('.bgm-fill'), time = bar.querySelector('.bgm-time');
  let player = null, ready = false, wanted = sessionStorage.getItem(OFF) !== '1', woke = false, tick = 0;

  const show = (on) => {
    bar.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', on ? '노래 멈추기' : '노래 틀기');
  };
  const progress = () => {
    if (!ready) return;
    const t = player.getCurrentTime?.() || 0, d = player.getDuration?.() || 0;
    fill.style.transform = `scaleX(${d ? Math.min(1, t / d) : 0})`;
    time.textContent = clock(t);
  };
  // 소리 켜고 처음부터(첫 손길에서 한 번)
  const wake = () => {
    if (woke || !wanted) return; woke = true;
    if (!ready) return; // 준비되면 onReady에서 마저
    player.seekTo(0, true); player.unMute(); player.setVolume(song.volume ?? 60); player.playVideo();
  };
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

  loadApi().then((YT) => {
    player = new YT.Player(bar.querySelector('.bgm-yt > div'), {
      width: 1, height: 1, videoId: id,
      playerVars: { autoplay: 0, controls: 0, disablekb: 1, fs: 0, rel: 0, iv_load_policy: 3, playsinline: 1, loop: 1, playlist: id },
      events: {
        onReady() {
          ready = true;
          if (wanted) { player.mute(); player.playVideo(); } // 소리 없이 먼저(어디서나 허용됨)
          if (woke && wanted) { woke = false; wake(); }
          clearInterval(tick); tick = setInterval(progress, 500);
        },
        onStateChange(e) {
          if (e.data === YT.PlayerState.ENDED) { player.seekTo(0, true); player.playVideo(); } // 한 곡만 반복
          show(e.data === YT.PlayerState.PLAYING && !player.isMuted() && wanted);
          if (!wanted && e.data === YT.PlayerState.PLAYING && !player.isMuted()) player.pauseVideo();
        },
      },
    });
  });
}
