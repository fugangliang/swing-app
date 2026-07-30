// 動画プレーヤー部品。単体再生と、比較用の2本同期(共有トランスポート)。

function mountPlayer(container, url, opts) {
  opts = opts || {};
  container.innerHTML = "";
  const v = document.createElement("video");
  v.playsInline = true;
  v.setAttribute("playsinline", "");
  v.preload = "metadata";
  if (opts.muted) {
    v.muted = true;
    v.setAttribute("muted", "");
  } else {
    v.controls = true;
  }
  v.src = url;
  container.appendChild(v);
  return v;
}

// 比較再生: 2本の video を常時ミュートで持ち、play/pause・速度・コマ送りを共有する。
// 別撮り動画なので時刻ロックはせず、開始位置は各スロットのコマ送りで合わせる方式。
class ComparePair {
  constructor(containerA, containerB) {
    this.containers = { a: containerA, b: containerB };
    this.videos = { a: null, b: null };
    this.rate = 1.0;
  }
  set(slot, url) {
    this.videos[slot] = mountPlayer(this.containers[slot], url, { muted: true });
    this.videos[slot].playbackRate = this.rate;
  }
  both() {
    return [this.videos.a, this.videos.b].filter(Boolean);
  }
  get playing() {
    return this.both().some((v) => !v.paused);
  }
  playPause() {
    const vs = this.both();
    if (!vs.length) return false;
    if (this.playing) {
      vs.forEach((v) => v.pause());
      return false;
    }
    vs.forEach((v) => { v.playbackRate = this.rate; v.play(); });
    return true;
  }
  pause() {
    this.both().forEach((v) => v.pause());
  }
  setRate(r) {
    this.rate = r;
    this.both().forEach((v) => { v.playbackRate = r; });
  }
  nudge(slot, frames) {
    const v = this.videos[slot];
    if (!v) return;
    v.pause();
    v.currentTime = Math.max(0, v.currentTime + frames / 30);
  }
  restart() {
    const vs = this.both();
    vs.forEach((v) => { v.currentTime = 0; });
    if (vs.length) vs.forEach((v) => { v.playbackRate = this.rate; v.play(); });
  }
}
