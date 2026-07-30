// 画面制御(ハッシュルーティング)と各ビューの描画。
(() => {
  const view = document.getElementById("view");
  const topTitle = document.getElementById("topbar-title");
  let compare = null; // ComparePair(比較タブ表示中のみ)

  // ---------- ユーティリティ ----------
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  const WD = ["日", "月", "火", "水", "木", "金", "土"];
  function fmtDate(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    const wd = WD[new Date(y, m - 1, d).getDay()];
    return `${y}年${m}月${d}日（${wd}）`;
  }
  function themeFirstLine(lesson) {
    const t = (lesson.notes && lesson.notes.theme) || "";
    return t.split("\n")[0];
  }
  function needManifest() {
    if (Data.cached()) return false;
    view.innerHTML = `
      <div class="empty">
        <p>目録が未設定です。</p>
        <p>設定タブで目録URL（gist raw URL）を登録してください。</p>
        <p><a class="btn" href="#/settings">設定を開く</a></p>
      </div>`;
    return true;
  }

  // ---------- レッスン一覧 ----------
  function renderLessons() {
    topTitle.textContent = "レッスン";
    if (needManifest()) return;
    const lessons = Data.cached().lessons.slice().reverse();
    view.innerHTML = lessons.map((l) => `
      <a class="card" href="#/lesson/${l.date}">
        <div class="card-date">${fmtDate(l.date)}</div>
        <div class="card-theme">${esc(themeFirstLine(l))}</div>
        <div class="card-meta">動画 ${l.clips.length} 本</div>
      </a>`).join("");
  }

  // ---------- レッスン詳細 ----------
  function renderLesson(date) {
    if (needManifest()) return;
    const lessons = Data.cached().lessons;
    const idx = lessons.findIndex((l) => l.date === date);
    if (idx < 0) { location.hash = "#/lessons"; return; }
    const l = lessons[idx];
    topTitle.textContent = fmtDate(l.date);
    const prev = lessons[idx - 1];
    const next = lessons[idx + 1];
    view.innerHTML = `
      <div class="player-box" id="lesson-player"></div>
      <div class="chips" id="clip-chips">
        ${l.clips.map((c, i) => `<button class="chip${i === 0 ? " active" : ""}" data-i="${i}">${esc(c.label.replace("Clip ", ""))}</button>`).join("")}
      </div>
      <section class="notes">
        <h2>ショットやミスの傾向</h2><p>${esc(l.notes.tendency)}</p>
        <h2>レッスンテーマ</h2><p>${esc(l.notes.theme)}</p>
        <h2>上達のために</h2><p>${esc(l.notes.advice)}</p>
      </section>
      <div class="pager">
        ${prev ? `<a class="btn" href="#/lesson/${prev.date}">← ${fmtDate(prev.date)}</a>` : "<span></span>"}
        ${next ? `<a class="btn" href="#/lesson/${next.date}">${fmtDate(next.date)} →</a>` : "<span></span>"}
      </div>`;
    const playerBox = document.getElementById("lesson-player");
    let video = mountPlayer(playerBox, l.clips[0].url);
    document.getElementById("clip-chips").addEventListener("click", (e) => {
      const btn = e.target.closest(".chip");
      if (!btn) return;
      document.querySelectorAll("#clip-chips .chip").forEach((c) => c.classList.remove("active"));
      btn.classList.add("active");
      video = mountPlayer(playerBox, l.clips[Number(btn.dataset.i)].url);
      video.play();
    });
  }

  // ---------- ドリル一覧 ----------
  function renderDrills() {
    topTitle.textContent = "ドリル";
    if (needManifest()) return;
    const drills = Data.cached().drills;
    view.innerHTML = drills.map((d, i) => `
      <div class="drill">
        <button class="drill-title" data-i="${i}">${esc(d.title)}</button>
        <div class="drill-player" id="drill-player-${i}"></div>
      </div>`).join("");
    let openIdx = -1;
    view.addEventListener("click", (e) => {
      const btn = e.target.closest(".drill-title");
      if (!btn) return;
      const i = Number(btn.dataset.i);
      if (openIdx >= 0) document.getElementById(`drill-player-${openIdx}`).innerHTML = "";
      if (openIdx === i) { openIdx = -1; return; }
      openIdx = i;
      const v = mountPlayer(document.getElementById(`drill-player-${i}`), drills[i].url);
      v.play();
    });
  }

  // ---------- 比較 ----------
  function compareOptions() {
    const m = Data.cached();
    const groups = m.lessons.slice().reverse().map((l) => ({
      label: fmtDate(l.date),
      items: l.clips.map((c) => ({ label: c.label, url: c.url })),
    }));
    groups.push({
      label: "ドリル",
      items: m.drills.map((d) => ({ label: d.title, url: d.url })),
    });
    return groups;
  }
  function renderCompare() {
    topTitle.textContent = "スイング比較";
    if (needManifest()) return;
    const groups = compareOptions();
    const groupOpts = groups.map((g, gi) => `<option value="${gi}">${esc(g.label)}</option>`).join("");
    const slotHtml = (slot, defaultGroup) => `
      <div class="cmp-slot">
        <div class="cmp-selects">
          <select id="cmp-${slot}-group">${groupOpts}</select>
          <select id="cmp-${slot}-item"></select>
        </div>
        <div class="cmp-video" id="cmp-${slot}-video"></div>
        <div class="cmp-nudge">
          <span>${slot.toUpperCase()} コマ送り</span>
          <button class="btn sm" data-slot="${slot}" data-f="-1">−1</button>
          <button class="btn sm" data-slot="${slot}" data-f="1">＋1</button>
        </div>
      </div>`;
    view.innerHTML = `
      ${slotHtml("a")}
      ${slotHtml("b")}
      <div class="cmp-transport">
        <button class="btn primary" id="cmp-play">▶ 再生 / ⏸ 停止</button>
        <button class="btn" id="cmp-restart">⟲ 最初から</button>
        <div class="cmp-rates">
          <button class="btn sm rate active" data-r="1">1.0×</button>
          <button class="btn sm rate" data-r="0.5">0.5×</button>
          <button class="btn sm rate" data-r="0.25">0.25×</button>
        </div>
      </div>
      <p class="hint">比較モードは音声なし。一時停止中にコマ送りで2本の開始位置（アドレス）を合わせてから再生してください。</p>`;

    compare = new ComparePair(
      document.getElementById("cmp-a-video"),
      document.getElementById("cmp-b-video"));

    function fillItems(slot, gi) {
      const sel = document.getElementById(`cmp-${slot}-item`);
      sel.innerHTML = groups[gi].items
        .map((it, ii) => `<option value="${ii}">${esc(it.label)}</option>`).join("");
    }
    function loadSlot(slot) {
      const gi = Number(document.getElementById(`cmp-${slot}-group`).value);
      const ii = Number(document.getElementById(`cmp-${slot}-item`).value);
      compare.set(slot, groups[gi].items[ii].url);
    }
    ["a", "b"].forEach((slot, si) => {
      const gsel = document.getElementById(`cmp-${slot}-group`);
      // 初期値: A=最新レッスン, B=ひとつ前のレッスン(あれば)
      gsel.value = String(Math.min(si, groups.length - 1));
      fillItems(slot, Number(gsel.value));
      gsel.addEventListener("change", () => { fillItems(slot, Number(gsel.value)); loadSlot(slot); });
      document.getElementById(`cmp-${slot}-item`).addEventListener("change", () => loadSlot(slot));
      loadSlot(slot);
    });

    document.getElementById("cmp-play").addEventListener("click", () => compare.playPause());
    document.getElementById("cmp-restart").addEventListener("click", () => compare.restart());
    view.querySelectorAll(".rate").forEach((b) => b.addEventListener("click", () => {
      view.querySelectorAll(".rate").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      compare.setRate(Number(b.dataset.r));
    }));
    view.querySelectorAll(".cmp-nudge .btn").forEach((b) => b.addEventListener("click", () => {
      compare.nudge(b.dataset.slot, Number(b.dataset.f));
    }));
  }

  // ---------- 設定 ----------
  function renderSettings() {
    topTitle.textContent = "設定";
    const m = Data.cached();
    view.innerHTML = `
      <section class="settings">
        <h2>目録URL（gist raw URL）</h2>
        <input type="url" id="set-url" placeholder="https://gist.githubusercontent.com/…/raw/…"
               value="${esc(Data.getUrl())}" autocapitalize="off" autocorrect="off">
        <button class="btn primary" id="set-save">保存して取得</button>
        <p id="set-status" class="hint"></p>
        <h2>目録の状態</h2>
        <p class="hint" id="set-info">${m
          ? `更新: ${esc(m.generatedAt)}<br>レッスン ${m.lessons.length} 日 / 動画 ${m.lessons.reduce((s, l) => s + l.clips.length, 0)} 本 / ドリル ${m.drills.length} 本`
          : "未取得"}</p>
        <button class="btn" id="set-refresh" ${m ? "" : "disabled"}>目録を再取得</button>
        <button class="btn danger" id="set-clear" ${Data.getUrl() ? "" : "disabled"}>URLと目録を削除</button>
      </section>`;
    const status = document.getElementById("set-status");
    document.getElementById("set-save").addEventListener("click", async () => {
      status.textContent = "取得中…";
      try {
        await Data.setUrl(document.getElementById("set-url").value);
        status.textContent = "取得しました";
        location.hash = "#/lessons";
      } catch (e) {
        status.textContent = "取得に失敗: " + e.message;
      }
    });
    document.getElementById("set-refresh").addEventListener("click", async () => {
      status.textContent = "再取得中…";
      const updated = await Data.refresh();
      status.textContent = updated ? "更新を取り込みました" : "変更はありません（または通信不可）";
      if (updated) renderSettings();
    });
    document.getElementById("set-clear").addEventListener("click", () => {
      if (confirm("目録URLと保存済みデータを削除しますか？")) {
        Data.clear();
        renderSettings();
      }
    });
  }

  // ---------- ルーター ----------
  function route() {
    if (compare) { compare.pause(); compare = null; }
    const hash = location.hash || "#/lessons";
    const m = hash.match(/^#\/lesson\/(\d{4}-\d{2}-\d{2})$/);
    document.querySelectorAll("#tabbar a").forEach((a) => {
      const tab = a.dataset.tab;
      const active = hash.startsWith("#/" + tab) || (tab === "lessons" && m);
      a.classList.toggle("active", !!active);
    });
    view.scrollTop = 0;
    window.scrollTo(0, 0);
    if (m) return renderLesson(m[1]);
    if (hash.startsWith("#/drills")) return renderDrills();
    if (hash.startsWith("#/compare")) return renderCompare();
    if (hash.startsWith("#/settings")) return renderSettings();
    return renderLessons();
  }

  window.addEventListener("hashchange", route);
  route();

  // 裏で目録更新を確認(更新があれば一覧を再描画)
  Data.refresh().then((updated) => {
    if (updated && (location.hash === "" || location.hash.startsWith("#/lessons"))) route();
  });

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
