# Greg Factory

GregTech 風の段階制ブラウザ自動化ゲームです。掘って、加工して、回路を作って時代を上げて、最後に核融合炉を建設してヘリウムプラズマを 10 個作ると全クリです。

## 遊び方

`index.html` をブラウザで開くだけで遊べます。

## GitHub Pages で公開する

1. このリポジトリの Settings → Pages を開く
2. Build and deployment の Source を「Deploy from a branch」にする
3. Branch を `main` / `(root)` にして Save する
4. 数分後に `https://tamakg6.github.io/greg-factory/` で公開されます

## 構成

- `index.html` — 画面の構造
- `style.css` — 見た目
- `game.js` — ゲームの仕組み（資源・機械・時代・核融合炉）

セーブはブラウザの localStorage に保存されます。
