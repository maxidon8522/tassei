# TASSEI - Vercelデプロイガイド 🚀

## 📋 前提条件

1. [Vercel](https://vercel.com) アカウント
2. [Neon](https://neon.tech) アカウント（無料枠あり）
3. GitHubリポジトリにコードがプッシュされていること

---

## 🗄️ Step 1: Neon PostgreSQLデータベースの作成

### 1.1 Neonにサインアップ
1. https://neon.tech にアクセス
2. GitHubアカウントでサインアップ

### 1.2 プロジェクト作成
1. 「New Project」をクリック
2. プロジェクト名: `tassei`
3. リージョン: `Asia Pacific (Singapore)` を推奨
4. 「Create Project」をクリック

### 1.3 接続文字列をコピー
1. プロジェクトダッシュボードで「Connection Details」を開く
2. 「Pooled connection」の接続文字列をコピー
   ```
   postgresql://username:password@ep-xxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
   ```

---

## 🗃️ Step 2: データベーススキーマの作成

### 2.1 ローカルで環境変数を設定
```bash
# .envファイルを編集
echo 'DATABASE_URL=postgresql://username:password@ep-xxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require' >> .env
```

### 2.2 マイグレーションファイルを生成
```bash
npm run db:generate
```

### 2.3 データベースにスキーマをプッシュ
```bash
npm run db:push
```

### 2.4 （オプション）Drizzle Studioで確認
```bash
npm run db:studio
```

---

## 🌐 Step 3: Vercelへのデプロイ

### 3.1 Vercelにインポート
1. https://vercel.com/new にアクセス
2. 「Import Git Repository」からGitHubリポジトリを選択
3. `tassei` リポジトリを選択

### 3.2 環境変数を設定
「Environment Variables」セクションで以下を追加:

| Key | Value |
|-----|-------|
| `DATABASE_URL` | `postgresql://...` (Neonの接続文字列) |
| `JWT_SECRET` | `your-super-secret-jwt-key-32chars-minimum` |
| `NODE_ENV` | `production` |

### 3.3 ビルド設定を確認
- **Framework Preset**: Other
- **Build Command**: `npm run vercel-build`
- **Output Directory**: `dist`
- **Install Command**: `npm install`

### 3.4 デプロイ
「Deploy」をクリック！

---

## ✅ Step 4: 動作確認

1. デプロイが完了したらURLにアクセス
2. ログイン画面が表示されることを確認
3. 「はじめる」ボタンをクリック

---

## 🔧 トラブルシューティング

### ビルドエラーの場合
```bash
# ローカルでビルドテスト
npm run build
```

### データベース接続エラーの場合
1. Neonダッシュボードで接続プーリングが有効か確認
2. `?sslmode=require` が接続文字列に含まれているか確認

### API呼び出しエラーの場合
1. Vercelダッシュボードの「Functions」タブでログを確認
2. 環境変数が正しく設定されているか確認

---

## 📝 環境変数一覧

| 変数名 | 説明 | 必須 |
|--------|------|------|
| `DATABASE_URL` | Neon PostgreSQL接続文字列 | ✅ |
| `JWT_SECRET` | JWT署名用シークレットキー | ✅ |
| `NODE_ENV` | `production` | ✅ |
| `GOOGLE_CLIENT_ID` | Google OAuth Client ID | ❌ |
| `GOOGLE_CLIENT_SECRET` | Google OAuth Secret | ❌ |

---

## 🎉 完了！

デプロイが成功すると、以下のURLでアプリにアクセスできます:
- **本番**: `https://your-project.vercel.app`
- **プレビュー**: PRごとに自動生成

---

## 📚 参考リンク

- [Vercel Documentation](https://vercel.com/docs)
- [Neon Documentation](https://neon.tech/docs)
- [Drizzle ORM Documentation](https://orm.drizzle.team/docs/overview)
