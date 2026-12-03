# Greg Factory

GregTech 風の段階制ブラウザ自動化ゲームです。マップに機械を置いてベルトでつなぎ、素材が流れるラインを自分で組みます。ハブへの納品で時代が上がり、最後は核融合炉で作ったヘリウムプラズマを 5 個納品すると全クリです。

## 遊び方

`index.html` をブラウザで開くだけで遊べます。ベルトはマップをなぞるだけで引けて、なぞった方向に自動で向きます。「お手本ラインを置く」ボタンを押すと、鉄がハブまで流れるラインが組まれます。一時停止と ×2 / ×4 の倍速もあります。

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
