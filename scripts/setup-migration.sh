#!/bin/bash
# ============================================
# Manus → TASSEI データ移行セットアップ
# ============================================

echo "📦 移行に必要なパッケージをインストール中..."
npm install mysql2 postgres

echo ""
echo "✅ セットアップ完了！"
echo ""
echo "📝 次のステップ:"
echo "1. .env.migration を編集してDB接続情報を入力"
echo "2. npx tsx scripts/migrate-from-manus.ts --dry-run  (テスト実行)"
echo "3. npx tsx scripts/migrate-from-manus.ts            (本番実行)"
echo ""
