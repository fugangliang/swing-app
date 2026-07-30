# CLAUDE.md — swing-app（スイングレッスン動画PWA）

GOLFTECレッスン動画・コーチメモ・ドリルをiPhoneで閲覧するPWA。
公開URL: https://fugangliang.github.io/swing-app/ （GitHub Pages, main:/docs）

## 構成と正

- **データ源は `~/Documents/Swing History/`（読むだけ・変更禁止）。**
  動画実体はGOLFTEC側の公開S3/CloudFrontから直接ストリーミング（自前ホストなし）。
  ローカルのmp4はGOLFTECが動画を消した場合の保険（アーカイブ）。
- **日付→lessonId対応表の正は `tools/build_manifest.py` の `LESSONS` 定数。**
  他の場所に複製しない。20210824のみ追加セグメント `swing0` がある。
- 目録（manifest.json）は secret gist で配信。アプリは初回にRFが貼るgist raw URLを
  localStorageに保存して取得する（PJ70と同方式）。

## 機密規則（最重要）

- **`publish_config.json`（gist_id）・`data/`・`tools/build_manifest.py` は絶対にコミットしない**
  （.gitignore済み）。公開リポジトリのため、gist_idが漏れると秘匿方式が破綻し、
  build_manifest.py の会員ID・lessonId対応表が漏れると全動画URLが復元可能になる。
  build_manifest.py の保全はTime Machine（大改訂前は日付付き複製）。
- gist raw URLはRFのiPhone（と必要ならMacのSafari）のlocalStorageにのみ存在させる。
- コーチメモ・会員ID入りURLはgist（secret）とローカルにのみ置く。

## レッスン追加手順（新しいレッスンを取り込んだら）

1. 動画・メモを `~/Documents/Swing History/` に保存
   （`YYYYMMDD_NN.mp4` / `YYYYMMDD_notes.txt`。手順の正は自動メモリ
   `golftec-swing-video-download.md`）
2. `tools/build_manifest.py` の `LESSONS` に1行追加（日付・lessonId・clip数）
3. `python3 tools/build_manifest.py --verify` を実行
   → validate通過・URL疎通・gist自動更新まで完了する
4. アプリは次回起動時（またはE設定→再取得）で新レッスンを表示。
   gist rawのCDNキャッシュで反映に最大5分程度かかることがある

## アプリ側を変更したら

- `docs/sw.js` の `CACHE` 定数を上げる（例: swing-app-v2026-07-30.1 → .2）
- commit → push → GitHub Pagesに1〜2分で反映
- ローカル確認: リポジトリルートで `python3 -m http.server 8000` →
  `http://localhost:8000/docs/`（設定に `http://localhost:8000/data/manifest.json` を貼る）

## 設計メモ

- ビルドレス（vanilla JS）。rf-tracker / wine-app と同じ型
- Service Workerはアプリシェルのみnetwork-firstでキャッシュ。
  **別オリジン（S3動画・CloudFront・gist）はSWを通さない**（iOS SafariのRange再生問題回避）
- 比較モードは常時muted+playsinline（iOS自動再生制限の回避に必須）。
  同期は「共有トランスポート」方式（同時play/pause＋速度共有＋スロット別コマ送り）で、
  時刻ロックはしない
