// 目録(manifest)の取得・保存。データ実体は secret gist(URL は端末ローカルのみに保存)。
const Data = (() => {
  const KEY_URL = "swing.manifestUrl";
  const KEY_CACHE = "swing.manifestCache";
  let manifest = null;

  // gist raw URL の正規化: /raw/<40hex>/ を /raw/ に(リビジョン固定URL対策)
  function normalizeUrl(u) {
    return u.trim().replace(/\/raw\/[0-9a-f]{40}\//, "/raw/");
  }

  async function fetchManifest(url) {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const json = await res.json();
    if (!Array.isArray(json.lessons) || !Array.isArray(json.drills)) {
      throw new Error("目録の形式が不正です");
    }
    return json;
  }

  function getUrl() {
    return localStorage.getItem(KEY_URL) || "";
  }

  async function setUrl(u) {
    const url = normalizeUrl(u);
    const json = await fetchManifest(url);
    localStorage.setItem(KEY_URL, url);
    localStorage.setItem(KEY_CACHE, JSON.stringify(json));
    manifest = json;
    return json;
  }

  function clear() {
    localStorage.removeItem(KEY_URL);
    localStorage.removeItem(KEY_CACHE);
    manifest = null;
  }

  function cached() {
    if (manifest) return manifest;
    const raw = localStorage.getItem(KEY_CACHE);
    if (raw) {
      try { manifest = JSON.parse(raw); } catch (e) { /* 壊れていたら無視 */ }
    }
    return manifest;
  }

  // stale-while-revalidate: 更新があれば新しい manifest を返す(なければ null)
  async function refresh() {
    const url = getUrl();
    if (!url) return null;
    try {
      const json = await fetchManifest(url);
      const cur = cached();
      if (!cur || json.generatedAt !== cur.generatedAt) {
        manifest = json;
        localStorage.setItem(KEY_CACHE, JSON.stringify(json));
        return json;
      }
    } catch (e) { /* オフライン等は無視(キャッシュで動く) */ }
    return null;
  }

  return { getUrl, setUrl, clear, cached, refresh };
})();
