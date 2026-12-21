# ホーム画面 Webアプリ（PWA）

Museの外で使える、雪の部屋＋幽霊娘のホーム画面です。iPhoneのホーム画面に追加すると、アプリのように全画面で開きます。期限はありません。

## 入っているもの

- 雪の部屋背景（変更なし）、幽霊娘立ち絵（正面／横向き、タップで切替・セリフ）
- レベルバー、歩数バッジ、時刻・日付、天気（Open-Meteo、初期値 横浜）
- 吹き出し、チャット入力、AI担当チップ（自動／Qwen思考／Qwen軽作業／外部AI／オフライン）
- 音声読み上げ（ブラウザ標準TTS）、音声入力、連続会話（📞）
- メニュー: 健康（歩数手入力）・株価（TradingView約20分遅延価格、保有・候補は端末内保存）・SNS・メール・音楽・カレンダー・ログ・設定
- 会話ログと設定は端末の localStorage に保存（直近500件）。オフラインでも画面とログは開きます（Service Worker）

## 公開手順（GitHub Pages）

1. GitHubで新しいリポジトリを作る（例: `home-app`）。**公開リポジトリにAPIキーを入れないこと**（キーは設定画面から端末にだけ保存されます）。
2. このフォルダの中身（`index.html` など）をリポジトリのルートにアップロードする。
3. リポジトリの Settings → Pages → Source を「Deploy from a branch」、Branch を `main` / `(root)` にして Save。
4. 数分後、`https://<ユーザー名>.github.io/home-app/` で開けるようになります。

他の選択肢: Netlify / Vercel / Cloudflare Pages にフォルダをドラッグ＆ドロップでも公開できます。

## iPhoneホーム画面に追加

1. 公開URLを **Safari** で開く（Chrome等では追加できません）。
2. 共有ボタン（□に↑）→「ホーム画面に追加」→「追加」。
3. ホーム画面のアイコンから開くと全画面になります。

## ローカルQwen接続

設定画面でURLを入れます。例: `http://100.x.x.x:1235`（TailscaleのIP）。

- デスクトップ（Qwen3.5-4B・思考オン）とMac（Qwen3.5-2B・思考オフ）の2つを設定でき、自動振り分けもします。
- Bionic＋ローカルAPIサーバー（ポート1235）が起動していること。Macは `mac-bridge.py` も必要。PC/Macのスリープ中は接続できません。
- iPhoneにもTailscaleアプリを入れて、同じアカウントで接続してください。
- **重要**: httpsで公開したPWAから `http://` のQwenへは、ブラウザの混在コンテンツ制限で接続できません。対処はどれか:
  - Tailscale Serve でQwenをhttps化して、そのURLを設定する（推奨）
  - 自宅LAN/Tailscale内のhttpサーバーでこのPWA自体を配信する
  - 外部AI（https）を使う
- Bionic側でCORSが無効だとブラウザから読めない場合があります。設定画面の「Qwen接続テスト」で確認してください。

## 外部AI

設定画面にOpenAI互換のBase URL・モデル・APIキーを入れます。キーは端末のlocalStorageにのみ保存されます。ブラウザ版ChatGPT Plus等の契約とは別課金です。

## Web版の制限（正直な一覧）

- HealthKit・EventKitには直接アクセスできません。歩数は手入力、カレンダーは月表示・予定の追加/編集/削除（端末内保存）と、GoogleカレンダーのiCal URL読み込み／.ics取り込み・書き出しに対応します（Google側への直接書き込みはできません）。Xは注目トピック表示（ニュース話題カテゴリから取得、6時間ごと）＋トレンドへのリンク、Instagram／Threadsは自分のアカウントへの直接リンクです。メール／音楽は各Webサービスを開きます。
- 音声入力はブラウザ対応に依存します（iPhoneはSafari推奨）。読み上げの声は端末標準です（chibi-ttsは未搭載）。
- 株価はTradingViewスキャナーAPIの約20分遅延価格をブラウザから直接取得します（CORS対応・プロキシ不要）。保有・候補データは端末のlocalStorageだけに保存されます。
- プッシュ通知・定期実行・ウィジェットはありません。
- Muse自体への接続はありません（公開APIがないため）。ローカルQwen／外部AIが代替です。

## ローカルで試す

```sh
cd web-home-app
python3 -m http.server 8000
# ブラウザで http://localhost:8000
```

Service Workerとホーム画面追加は、https または localhost でのみ有効です。
