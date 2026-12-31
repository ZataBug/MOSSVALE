# Mossvale — GitHub Codespaces Edition

Minibloxを使わない、独立したブラウザ向け3Dボクセルゲームです。GitHub Codespacesで実行することを前提にしているため、手元のPCにNode.jsやRustをインストールする必要はありません。

## GitHubだけで起動する方法

1. GitHubで新しいリポジトリを作成します（例: `mossvale-game`）。
2. このZIPを解凍し、中にあるファイルとフォルダをすべてリポジトリの一番上にアップロードして `Commit changes` します。`.devcontainer` フォルダも必ず含めてください。
3. リポジトリの `Code` → `Codespaces` → `Create codespace on main` を選びます。
4. Codespacesが開くと、`.devcontainer/devcontainer.json` により依存関係を自動インストールし、ゲームサーバーを起動します。
5. 自動で開かなければ、下部の `Ports` タブから `3000` の `Open in Browser` を押します。

**手元のPCでNode.js / Rust / Linuxを設定する必要はありません。** 実行環境はGitHub Codespacesのクラウド側に用意されます。

## 友達と遊ぶ

Codespacesの `Ports` タブでポート `3000` のVisibilityを `Public` にすると、そのCodespaceのURLを知っている人がブラウザから参加できます。全員が同じURLを開き、同じワールド名を入力してください。

- 参加中はCodespaceが起動している必要があります。
- Codespaceを停止するとゲームサーバーも停止します。
- ワールドの変更内容とプレイヤー情報はサーバーのメモリ上にあり、Codespace再起動時にはリセットされます。
- 公開ポートのURLを知っている人はアクセスできるので、共有先に注意してください。

## 操作

| キー / 操作 | 動作 |
|---|---|
| W / A / S / D | 移動 |
| Space | ジャンプ |
| Shift | 走る |
| マウス | 視点操作 |
| 左クリック | ブロックを壊す |
| 右クリック | 選択中のブロックを置く |
| 1〜7 | ブロック選択 |
| Esc | マウス操作を解除 |

## テクスチャ変更

ゲーム内の歯車ボタンから `Meadow` / `Ember` を切り替えられます。画像を差し替えるときは、次のフォルダにあるPNGを編集してください。

- `public/textures/meadow/`
- `public/textures/ember/`

画像名は `stone.png`, `dirt.png`, `grass_top.png`, `grass_side.png`, `sand.png`, `planks.png`, `moss_stone.png`, `crystal.png` です。既存ファイルを同じ名前で置き換えるだけで反映できます。

## リポジトリ構成

```text
mossvale-game/
├── .devcontainer/
│   ├── devcontainer.json   # Codespacesの自動セットアップ
│   └── start.sh            # ゲームの自動起動
├── public/textures/        # 差し替え可能なPNGテクスチャ
├── src/
│   ├── main.js             # 3Dワールド・操作・同期クライアント
│   └── style.css           # HUD / メニュー
├── index.html
├── server.mjs              # HTTP + WebSocketサーバー
├── package.json
└── vite.config.js
```

## 技術

- Three.js: 3D描画、ブロック、テクスチャ、カメラ
- Node.js + WebSocket (`ws`): ルーム、チャット、プレイヤー座標、ブロック変更同期
- Vite: ブラウザ側モジュールの配信
- GitHub Codespaces: クラウド実行環境

## 補足

GitHub Pagesは静的ファイルの配信サービスなので、このゲームのWebSocketマルチプレイサーバーは動かせません。そのため、このパッケージはGitHub Codespacesを利用します。Codespacesの個人アカウントには月ごとの無料利用枠がありますが、上限や料金はプラン・利用状況で変わるため、利用前にGitHubの課金画面で確認してください。
