# KomeYomi の作り方メモ

- コードは短く、名前は中学生が考えそうな簡単なものにする。画面に絵文字は使わず、アイコンは `src/icons.js` のSVGを使う。
- `src/base.js` を最初に読みこむ。ファイルどうしで同じ名前の変数を作らない（全部同じ場所に入るので、かぶると動かなくなる）。
- 色は `src/style.css` の先頭の変数だけで決める。文字の色を変えたら、`src/back.js` の `findThick` が見る色にも入っているか確かめる（背景画像の上でも読めるようにするため）。
- 画面の言葉は `src/words.js` の日本語・英語・中国語を必ず3つとも直す。

## アップデートの出し方

1. コードを直して `node test.js`
2. `node make-files.js 1.0.1`（新しいバージョン）で `files.json` を作り直す
3. `main` にpushすると、みんなのアプリに届く。アプリは `files.json` を見て、変わったファイルだけを取る

`files.json` を作り直さずにpushすると、アプリは更新に気づかない。

## DMGを作り直すとき

`boot.js`、アイコン、Electronを変えたときだけ。`package.json` の `shell` を1つ増やして `files.json` を作り直し、`tools/dmg.sh` でDMGを作ってReleasesに置く。
