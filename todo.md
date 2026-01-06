# Sensemaking Project TODO

## Phase 1: Database Schema & Setup
- [x] Goals table (id, title, description, level, parent_goal_id, team_id, created_by, timestamps)
- [x] Actions table (id, user_id, goal_id, content, ai_meaning, timestamp)
- [x] Feedbacks table (id, from_user_id, to_user_id, action_id, content, ai_generated, timestamp)
- [x] Teams table (id, name, organization_id, timestamps)
- [x] User table with team_id field for team membership

## Phase 2: Backend API Implementation
- [x] Goal management API (CRUD for goals, hierarchy management)
- [x] Action registration API (create, list, link to goals)
- [x] Feedback API (create, list, get by user)
- [x] Team management API (CRUD for teams, member management)
- [x] User management API (role management, team assignment)

## Phase 3: Frontend Implementation
- [x] Dashboard layout with sidebar navigation
- [x] Personal dashboard (action history, contribution stats, feedback history)
- [x] Goal tree management page (3-level hierarchy view, CRUD operations)
- [x] Action input form (quick entry, goal linking)
- [x] Progress visualization (charts, metrics)

## Phase 4: AI Features
- [x] AI meaning generation (translate actions to business impact)
- [x] AI praise text generation (template suggestions for managers)
- [x] Stagnation detection (detect inactive users)
- [x] Next action suggestions

## Phase 5: Admin Features
- [x] Admin dashboard (team action totals, goal distribution)
- [x] Team management UI
- [x] User role management
- [x] Stagnant user alerts

## Phase 6: Testing & Polish
- [x] Unit tests for API endpoints (23 tests passing)
- [x] UI polish and responsive design
- [x] Dark theme implementation


## Phase 7: UI Redesign & Branding
- [x] Change theme from dark to light (white-based)
- [x] Make UI more pop and engaging ("つい入力したくなる" design)
- [x] Change product name from "Sensemaking" to "TASSEI"
- [x] Update all branding elements (logo, sidebar, login page)


## Phase 8: Action Delete Feature
- [x] Add delete API endpoint for actions
- [x] Add delete button to action list items
- [x] Add confirmation dialog before deletion
- [x] Update stats after deletion
- [x] Add unit tests for delete functionality


## Phase 9: Invitation & Organization Features
- [x] Create invitation_codes table in database
- [x] Add invitation code generation API
- [x] Add invitation code validation API
- [x] Create team-specific invitation codes
- [x] Add email invitation functionality
- [x] Create organization chart visualization
- [x] Add invitation management UI for admins
- [x] Add team member list with hierarchy display
- [x] Add unit tests for invitation features


## Phase 10: Role Layers, Real-time Notifications & Quick Reactions

### Role Layers (Executive/Manager/Member)
- [x] Add position field to users table (executive, manager, member)
- [x] Create role-based permission system
- [x] Implement executive dashboard (view all company actions)
- [x] Implement manager dashboard (view team actions)
- [x] Implement member dashboard (personal actions only)
- [x] Add role management UI for admins

### Real-time Notifications
- [x] Create notifications table in database
- [x] Add notification API endpoints
- [x] Implement real-time notification feed on dashboard
- [x] Notify executives/managers when new actions are created
- [x] Add notification bell icon with unread count
- [x] Mark notifications as read functionality

### Quick Reactions
- [x] Create reactions table in database
- [x] Add reaction API endpoints (add/remove reactions)
- [x] Implement emoji reaction buttons on action cards
- [x] Show reaction counts and who reacted
- [x] One-click praise sending from reactions

### Unit Tests
- [x] Add tests for role-based permissions
- [x] Add tests for notification system
- [x] Add tests for reaction system


## Phase 11: Points System, Time Tracking & Permission Improvements

### Contribution Points System
- [x] Define point calculation rules (task type, difficulty, impact)
- [x] Add difficulty/impact fields to actions table
- [x] Implement automatic point calculation based on criteria
- [x] Display point breakdown on dashboard

### Time Tracking
- [x] Add duration field to actions table
- [x] Add time input/selection UI on action form
- [x] Display time spent on dashboard and action list

### Action Visibility Improvements
- [x] Allow executives/managers to view all member actions
- [x] Create action feed page showing all team/company actions
- [x] Add filtering by user/team on action list

### Praise/Feedback Improvements
- [x] Allow all members to send praise (not just executives)
- [x] Make all praise visible to everyone (cross-department)
- [x] Add praise feed showing all company praise

### Goal Permission Management
- [x] Restrict goal creation/editing to executives only
- [x] Allow all members to view goals (read-only)
- [x] Update UI to hide edit buttons for non-executives

### Unit Tests
- [x] Add tests for point calculation
- [x] Add tests for permission restrictions
- [x] Add tests for praise visibility


## Phase 12: Action Feed Enhancement & Praise Reply Feature

### Action Feed Improvements
- [x] Create dedicated action feed page showing all members' actions
- [x] Display action details (user name, team, content, time, points)
- [x] Add reaction buttons to each action in the feed
- [x] Add quick praise button to each action
- [x] Allow all members to view all actions (not just their own)

### Praise Reply & Reaction Feature
- [x] Create feedback_replies table for praise replies
- [x] Create feedback_reactions table for praise reactions
- [x] Add reply API endpoint for praise
- [x] Add reaction API endpoint for praise
- [x] Add reply UI to praise cards
- [x] Add reaction buttons to praise cards
- [x] Notify sender when praise is replied/reacted to

### Unit Tests
- [x] Add tests for praise reply functionality
- [x] Add tests for praise reaction functionality


## Phase 13: AI Point Evaluation, Filtering & Weekly Summary

### AI Point Evaluation System (1-10 scale)
- [x] Add aiImpactScore field to actions table (1-10 scale)
- [x] Add aiImpactReason field to store AI's reasoning
- [x] Implement AI evaluation API that scores action impact on department/company goals
- [x] Auto-evaluate actions when created
- [x] Display AI impact score on action cards
- [x] Show score breakdown (how it affects department vs company goals)

### Action Filtering & Company-wide Sharing
- [x] Add filter UI to action feed (by user, team, date range)
- [x] Implement filtered action list API
- [x] Allow all employees to view all actions company-wide
- [x] Add quick praise button directly on action cards in feed
- [x] Show team-grouped action view

### Ranking System
- [x] Create weekly/monthly ranking API based on AI impact scores
- [x] Create ranking page showing top contributors
- [x] Show ranking by individual and by team
- [x] Display trend indicators (up/down from previous period)

### Weekly Summary Email
- [x] Create weekly_summaries table to store generated summaries
- [x] Implement AI-powered weekly analysis:
  - [x] Company-wide action impact analysis
  - [x] Team retrospective and next week suggestions
  - [x] Individual retrospective and next week suggestions
- [x] Create weekly summary page with AI-generated analysis
- [ ] Schedule weekly summary generation (every Monday)
- [x] Add preview/generate functionality for admins

### Unit Tests
- [x] Add tests for AI evaluation
- [x] Add tests for filtering
- [x] Add tests for ranking
- [x] Add tests for weekly summary


## Phase 14: Bug Fix - Sidebar Not Displaying
- [x] Investigate sidebar not showing issue
- [x] Fix sidebar navigation display (added DashboardLayout to all main pages)


## Phase 15: アクションページ改善 - 他メンバーアクション閲覧・称賛機能

### 他メンバーアクション閲覧機能
- [x] アクションページに「他メンバーのアクションを閲覧」セクションを追加
- [x] 全メンバーのアクション一覧を表示
- [x] フィルタリング機能（チーム別、メンバー別、期間別）
- [x] 新しい順でソート

### アクションからの称賛機能
- [x] 各アクションカードに称賛ボタンを追加
- [x] 称賛ダイアログでアクション内容を表示
- [x] 称賛送信後の通知


## Phase 16: 称賛機能の改善

### 称賛送信時の絞り込み
- [x] 称賛送信ダイアログにチーム選択フィルターを追加
- [x] 称賛送信ダイアログにメンバー選択フィルターを追加
- [x] 選択したメンバーのアクション一覧を新しい順で表示
- [x] アクションを選択して称賛を送れるUI


## Phase 17: 期限設定・承認機能

### 期限設定機能
- [x] 目標テーブルに期限フィールドを追加
- [x] アクションテーブルに期限フィールドを追加
- [x] 目標作成・編集UIに期限入力を追加
- [x] アクション作成UIに期限入力を追加
- [x] 期限が近づいた時の通知機能

### 期限編集権限
- [x] 経営陣・マネージャーによる期限編集権限を実装
- [x] メンバーの期限を編集できるUI

### アクション承認機能
- [x] アクションテーブルに承認ステータスフィールドを追加（pending/approved/rejected）
- [x] 経営陣・マネージャー向け承認待ちアクション一覧
- [x] 承認・却下ボタンとコメント機能
- [x] 承認時に称賛・リアクションを同時に送れる機能
- [x] メンバーへの承認結果通知


## Phase 18: 達成バッジ機能

### バッジシステム
- [x] バッジテーブルを作成（id, name, description, icon, criteria）
- [x] ユーザーバッジテーブルを作成（user_id, badge_id, earned_at）
- [x] バッジ獲得条件の定義（ポイント達成、連続アクション、称賛数など）
- [x] バッジ獲得時の自動付与ロジック
- [x] バッジ獲得通知

### バッジ表示UI
- [x] ユーザープロフィールにバッジ表示
- [x] ダッシュボードにバッジコレクション表示
- [x] バッジ一覧ページ（獲得済み・未獲得）



## Phase 19: 目標管理の権限改善

### 目標作成ボタンの復活
- [x] メンバー・マネージャー向けに「+新しい目標」ボタンを復活
- [x] UXを意識した配置（右上または中央）

### 目標レベル制限
- [x] メンバー：部署目標と個人目標のみ作成可能
- [x] マネージャー：部署目標と個人目標のみ作成可能
- [x] 経営メンバー：全社目標・部署目標・個人目標すべて作成可能
- [x] 目標作成UIでレベル選択肢を権限に応じて制限


## Phase 20: アクションのメンション・確認機能

### メンション機能
- [x] アクションテーブルにメンションフィールドを追加
- [x] アクション作成時に「確認して欲しい人」を選択できるUI
- [x] メンションされた人への通知機能

### 確認機能
- [x] アクション確認テーブルを作成（action_id, user_id, confirmed_at）
- [x] メンションされた人向け「確認しました」ボタン
- [x] 確認状況の表示（誰が確認済みか）
- [x] 承認制（マネージャー・経営）とは別の仕組みとして実装

### 共同アクション機能
- [x] アクションに共同メンバーを追加できる機能
- [x] 共同メンバーの貢献度表示



## Phase 21: 次のアクション提案の更新機能

- [x] ダッシュボードの「次のアクション提案」に「別の提案を見る」ボタンを追加
- [x] ボタンクリックで新しい提案を取得できるようにする

## Phase 22: アクション記録の改善

### タイトル・内容の分離
- [x] アクションテーブルに「title」フィールドを追加
- [x] 既存の「content」フィールドを詳細内容用に変更
- [x] アクション作成UIを「タイトル」と「内容」に分離
- [x] タイトル：定量的な成果を含む一言要約
- [x] 内容：背景、行動内容、関係者、成果などの詳細

### 主観的評価項目の削除
- [x] アクション作成UIから「難易度」選択を削除
- [x] アクション作成UIから「インパクト」選択を削除
- [x] 記録時の入力をシンプルに（タイトル、内容、作業時間、目標、メンション、コラボレーター）

## Phase 23: ポイント計算の改善

### AI後評価システム
- [x] アクション登録後にAIが自動で難易度・インパクトを評価
- [x] タイトルと内容の両方を分析して評価精度を向上
- [x] 目標との関連性も評価に反映

### ポイント計算の新ロジック
- [x] 基本ポイント：作業時間ベース（15分で1ポイント）
- [x] AI評価ボーナス：難易度・インパクトスコアに応じて加算
- [x] 承認ボーナス：マネージャー承認時に+2ポイント
- [x] 称賛ボーナス：受けた称賛ごとに+1ポイント


## Phase 24: バグ修正 - アクション記録ダイアログ

- [x] アクション記録ダイアログの「記録する」ボタンが画面からはみ出ている問題を修正
- [x] ダイアログのスクロール可能エリアを調整


## Phase 25: 却下されたアクションの修正・再申請機能

### バックエンドAPI
- [x] アクション編集APIを追加（却下されたアクションのみ編集可能）
- [x] 再申請APIを追加（ステータスをpendingに戻す）
- [x] 却下理由をアクションテーブルに保存

### フロントエンドUI
- [x] アクションページに「差し戻されたアクション」タブを追加
- [x] 差し戻し理由の表示
- [x] 「修正して再申請」ボタンと編集ダイアログ
- [x] 再申請後の通知


## Phase 26: アクションステータス管理・承認履歴・リアクション改善

### ステータス別タブ表示
- [x] アクションページに「承認済み」タブを追加
- [x] アクションページに「承認待ち」タブを追加
- [x] アクションページに「却下」タブを追加（差し戻されたアクションと統合）
- [x] 各アクションにステータスバッジを表示

### 承認・却下履歴機能
- [x] 承認履歴テーブルを作成（action_id, status, reviewer_id, comment, version, created_at）
- [x] 再申請後も以前の却下履歴を保持
- [x] 承認・却下時に履歴を自動記録
- [x] 承認履歴取得APIを追加

### 報連相フィードバック機能
- [x] 却下時にコミュニケーションフィードバック欄を追加
- [x] 具体的な改善アドバイスを記録できる機能
- [x] 却下通知にフィードバックを含める

### リアクション者表示改善（Slack風）
- [x] リアクションアイコンにホバーで誰がリアクションしたか表示
- [x] リアクション者の名前一覧をツールチップで表示
- [x] 複数人がリアクションした場合の表示形式を改善（「田中、鈴木 と 佐藤」形式）
- [x] ユーザー情報付きリアクション取得APIを追加

### ユニットテスト
- [x] 承認履歴機能のテストを追加
- [x] リアクションユーザー表示のテストを追加


## Phase 27: 機能改善（投稿者表示・編集削除・アカウント設定・貢献度評価）

### ①他メンバーアクションに投稿者名表示
- [x] 他メンバーのアクション一覧に投稿者名を表示
- [x] 投稿者のチーム名・役職も表示
- [x] 投稿者のアバターを表示
- [x] 投稿者の部署名を表示

### ②アクション編集・削除機能
- [x] 自分のアクションを編集できる機能
- [x] 自分のアクションを削除できる機能
- [x] 編集・削除ボタンをアクションカードに追加
- [x] 編集ダイアログの実装
- [x] 削除確認ダイアログの実装
- [x] 編集・削除の権限チェック（自分のアクションのみ）

### ③アカウント設定機能
- [x] ユーザーテーブルにプロフィールフィールドを追加（アイコンURL、実名、部署名、役職名、自己紹介）
- [x] アカウント設定ページを作成
- [x] プロフィール画像URL入力機能
- [x] プロフィール情報の編集・保存機能
- [x] サイドバーにアカウント設定リンクを追加
- [x] 活動統計の表示（総アクション数、総ポイント、受けた称賛、送った称賛）

### ④定量的貢献度評価（1-10ポイント制）
- [x] アクションテーブルに総合貢献度スコアフィールドを追加
- [x] AI評価ロジックの改善（全社目標・部署目標への定量的貢献度を分析）
- [x] マネージャーからの称賛コメントも評価に反映
- [x] 1-10ポイントの総合貢献度スコアを表示
- [x] スコア算出理由の表示


## Phase 28: 機能追加とバグ修正

### ①プロフィール画像アップロード機能
- [x] S3へのファイルアップロードAPIを追加
- [x] アカウント設定ページに画像アップロードUIを追加
- [x] アップロード後に自動でavatarUrlを更新

### ②総合貢献度の自動評価トリガー
- [x] アクション承認時に自動で総合貢献度を再評価（称賛コメントがある場合）
- [x] 非同期で評価を実行（レスポンスをブロックしない）

### ③アクション履歴エクスポート機能
- [x] CSV形式でのエクスポート機能
- [x] PDF形式でのエクスポート機能（印刷用ページを開く）
- [x] アクションページにエクスポートボタンを追加

### ④チーム表示バグ修正
- [x] メンバークラスのチーム表示が0になる問題を調査
- [x] チーム統計の計算ロジックを修正（全ユーザーに表示）

### ⑤経営陣チームと役職名変更
- [x] 「経営陣」チームを追加
- [x] 役職の「executive」を「CEO」に変更


## Phase 29: 機能改善と新機能追加

### ①CEOタスク編集・削除機能の修正
- [x] CEOが自分のタスクを編集できない問題を調査
- [x] CEOが自分のタスクを削除できない問題を修正
- [x] 権限チェックロジックの修正（所有者確認を改善）

### ②カスタムアイコン・表示名のUI反映
- [x] アクションカードに投稿者のカスタムアバターを表示
- [x] アクションカードに投稿者のカスタム表示名を表示
- [x] サイドバーにカスタムアバター・表示名を反映
- [x] チームメンバー一覧にカスタムアバター・表示名を反映
- [x] チームメンバー一覧に部署・役職を表示

### ③チーム別ダッシュボード
- [x] チーム別ダッシュボードページを作成
- [x] チームごとの貢献度を比較表示
- [x] チームごとの目標達成状況を表示
- [x] チーム間のランキング表示（トロフィー付き）
- [x] チームMVP表示
- [x] サイドバーにチーム比較メニューを追加

### ④週次レポート自動配信機能
- [x] 週次サマリーの通知配信APIを追加
- [x] 全メンバーへの通知配信機能
- [x] 週次サマリーページに「全員に配信」ボタンを追加

### ⑤チームメンバー一覧の部署表示
- [x] チームメンバー一覧に部署名を表示
- [x] メンバーの役職をバッジで表示（CEO/マネージャー/メンバー）
- [x] メンバーの所属チームを表示


## Phase 30: アクション管理の大幅改善

### ①全メンバーにアクション修正・削除機能
- [x] 全メンバーが自分のアクションを修正できる機能
- [x] 全メンバーが自分のアクションを削除できる機能
- [x] 修正時は再承認対象として再申請扱いにする
- [x] 修正・削除ボタンをアクションカードに表示

### ②アクションの予定/達成状態管理
- [x] アクションに状態フィールドを追加（planned/in_progress/pending_completion/completed/approved/rejected）
- [x] アクション作成時に「予定」として登録可能
- [x] 期限設定機能を追加
- [x] 達成申請機能（requestCompletion API）

### ③TASSEI演出
- [x] 承認後に「TASSEI！」ポップアニメーションを表示
- [x] 紙吹雪アニメーション（framer-motion使用）
- [x] TasseiCelebrationコンポーネントを作成

### ④マネージャー・経営メンバーからのアクション依頼機能
- [x] アクション依頼テーブルを作成
- [x] TO（担当者）指定機能
- [x] メンション機能（確認してほしい人を指定）
- [x] 期限設定機能
- [x] 優先度設定機能（low/medium/high/urgent）
- [x] タイトルと内容の入力
- [x] 依頼受信・送信一覧ページ
- [x] 依頼の受諾・辞退機能
- [x] サイドバーにアクション依頼メニューを追加

### ⑤期限アラート機能
- [x] 3日前アラート
- [x] 1日前アラート
- [x] 12時間前アラート
- [x] 3時間前アラート
- [x] 1時間前アラート
- [x] 30分前アラート
- [x] 5分前アラート
- [x] 期限アラートテーブルを作成
- [x] アラート送信API

### ⑥未達成アクション通知
- [x] 1日前からマネージャー/経営メンバーに通知
- [x] 未達成アクション一覧ページ
- [x] メンバー別の未達成状況表示
- [x] サイドバーに期限アラートメニューを追加


## Phase 31: UI改善と称賛ランキング機能

### ①サイドバーの修正
- [x] 「マネジメント」とバッジの文字被りを修正
- [x] フィードバックの絵文字を「💝」に変更

### ②アクションに優先度・重要度追加
- [x] アクションテーブルに優先度フィールドを追加（low/medium/high/urgent）
- [x] アクションテーブルに重要度フィールドを追加（low/medium/high/critical）
- [x] アクション記録UIに優先度・重要度選択を追加
- [x] アクション依頼UIに優先度・重要度選択を追加

### ③共同アクション・確認アクション一覧
- [x] 共同アクション一覧（メンションされたアクション）を作成
- [x] 確認アクション一覧を作成
- [x] サイドバーに共同アクション・確認アクションメニューを追加

### ④称賛ランキング機能
- [x] 称賛した人のランキング（称賛数・内容の濃さ）
- [x] 称賛された人のランキング（称賛数・内容の濃さ）
- [x] 称賛内容の濃さを評価するロジック
- [x] フィードバックページに称賛ランキングを追加

### ⑤チーム比較ランキングの改善
- [ ] 称賛活動（称賛数・内容の濃さ）をランキングに反映
- [ ] 互いを称賛し合うコンセプトを反映

### ⑥ポイントロジックの改善
- [x] 現在のポイント計算ロジックを確認
- [ ] 部署目標との関連性を考慮したポイント計算に改善
- [x] ポイント計算ロジックをユーザーに説明


## Phase 32: UI改善とポイント評価基準の見直し

### ①共同アクション・確認アクションをアクションページに統合
- [x] サイドバーから共同アクション・確認アクションメニューを削除
- [x] アクションページに「共同アクション」タブを追加
- [x] アクションページに「確認アクション」タブを追加

### ②ポイント評価基準の見直し
- [x] 「アクション達成までにかかった時間」を評価から削除
- [x] 称賛ボーナスの比重を調整（称賛数:30% + 称賛内容の濃さ:70%）
- [x] 承認ボーナスを削除（承認後に初めてポイント評価に含める）
- [x] 全社目標・部署目標との関連性を最重要評価基準として強調
- [x] ポイント計算の説明を更新

### ③チーム・組織図からメンバープロフィール閲覧機能
- [x] チームページでチームカードタップ時にチーム詳細ページへ遷移
- [x] チームページでメンバーカードタップ時にプロフィールページへ遷移
- [x] 組織図ページでメンバー名タップ時にプロフィール画面へ遷移
- [x] メンバープロフィールページを作成（アカウント設定のプロフィール情報を表示）
- [x] チーム詳細ページを作成（チームメンバー一覧を表示）


## Phase 33: 6つの改善点

### ①チーム比較ランキングに称賛活動を反映
- [x] チーム間の称賛数をランキングに組み込む
- [x] チーム間の称賛内容の濃さをランキングに組み込む
- [x] チーム比較ページに称賛活動指標を追加

### ②アクションの優先度・重要度の視覚的表示
- [x] アクション一覧でバッジで優先度を表示
- [x] アクション一覧でカラーで重要度を表示
- [x] 優先度・重要度の凡例を追加

### ③メンバープロフィールページの充実
- [x] 最近のアクション履歴を詳細表示
- [x] 称賛履歴（送った・受けた）を詳細表示
- [x] 活動統計のグラフ表示

### ④プロフィール画像トリミング機能
- [x] 画像選択後にトリミングUIを表示
- [x] react-image-cropライブラリを導入
- [x] トリミング後の画像をS3にアップロード

### ⑤ポイント数の統一
- [x] 全ページで最新のポイント計算ロジックを適用
- [x] ダッシュボード、チーム、ランキング等のポイント表示を統一
- [x] 承認済みアクションのみをポイント計算に含める

### ⑥CEOアクション削除機能の修正
- [x] CEOが自分のアクションを削除できない問題を調査・修正
- [x] 「大学4校への営業メール送信」アクションを削除
- [x] 権限チェックロジックの見直し


## Phase 34: ダッシュボード・通知・モバイル改善

### ①ダッシュボードウィジェット追加
- [x] 目標達成率グラフを追加
- [x] 週間アクション数グラフを追加
- [x] Rechartsでグラフ描画
- [x] ウィジェットのレイアウト調整

### ②通知設定カスタマイズ
- [x] 通知設定テーブルを作成（user_id, notification_type, enabled）
- [x] 通知種類の選択UI（承認通知、称賛通知、期限通知など）
- [x] プッシュ通知の実装（Service Worker）
- [x] PC・タブレット・スマホ対応のプッシュ通知
- [x] 通知許可リクエストUI
- [x] サイドバーに通知設定メニューを追加

### ③モバイル対応強化
- [x] サイドバーのモバイル表示改善
- [x] ダッシュボードのレスポンシブ改善
- [x] タッチターゲットの最小サイズ設定
- [x] セーフエリアパディングの追加
- [ ] アクション一覧のモバイル表示改善
- [ ] フォーム・ダイアログのモバイル対応
- [ ] タッチ操作の最適化


## Phase 35: 目標・ダッシュボード・ポイント改善

### ①目標設定画面の改善
- [x] 目標値フィールドは既に削除済み（前フェーズで対応）
- [x] 期限フィールドは既に追加済み（Phase 17で対応）
- [x] 経営メンバー（CEO/マネージャー）が全メンバーの目標を編集・削除できるように

### ②ダッシュボードの全社・部署進捗表示
- [x] 週間アクション数グラフに全社・部署タブを追加
- [x] 目標達成率に全社・部署タブを追加
- [x] 経営メンバーはデフォルトで全社表示
- [x] その他メンバーはデフォルトで個人表示

### ③ポイント計算の修正（最高10ポイント制）
- [x] 基本ポイント（難易度ベース: easy=1, medium=1, hard=2, critical=3）
- [x] インパクトポイント（AI評価 0-3ポイント）
- [x] 意義ポイント（AI評価 0-3ポイント）
- [x] 称賛ボーナス（最大3ポイント: 称賛数×0.3 + 内容の濃さ×0.7）
- [x] ポイント説明を更新

### ④ダッシュボードウィジェットのカスタマイズ
- [x] ウィジェットの表示/非表示設定UI（ダッシュボードに設定ダイアログ追加）
- [x] ローカルストレージで設定を保存
- [ ] ウィジェットの並び替え機能（将来対応）

### ⑤アクションのリマインダー機能
- [x] リマインダーテーブルを作成（actionReminders）
- [x] リマインダーAPIを実装（CRUD + トグル）
- [x] リマインダー設定UI（設定ページに追加）
- [x] 毎日/週次/カスタムリマインダー対応
- [x] リマインダー通知送信ロジック


## Phase 36: UI改善・機能強化

### ①目標UIの改善
- [x] 部署目標にどの部署の目標か表示
- [x] 個人目標に誰の目標か表示
- [x] 目標一覧での所属情報の視認性向上

### ②ダッシュボードの部署選択機能
- [x] 経営メンバーはデフォルトで全社表示
- [x] 部署選択ドロップダウンを追加
- [x] 各部署と個人を選択可能に

### ③データクリア
- [x] 既存のアクションを全削除
- [x] 既存の称賛（フィードバック）を全削除

### ④リマインダー通知の送信処理
- [x] スケジューラーとの連携実装（サーバー起動時に1分ごとにチェック）
- [x] 設定された時刻に通知を送信

### ⑤ウィジェットのドラッグ&ドロップ並び替え
- [x] @dnd-kitライブラリの導入
- [x] ウィジェット順序の保存機能（localStorage）
- [x] ドラッグハンドル付きの順序変更UI

### ⑥モバイル対応の強化
- [x] アクション一覧のモバイル表示改善（カードレイアウト、バッジサイズ）
- [x] タブリストのモバイル対応（コンパクト表示）
- [x] ポイント表示のモバイル最適化


#### Phase 37: 表示名・アクションステータス・閲覧制限・提案削除

### ①表示名の修正
- [x] OAuth名ではなく表示名（実名）を全画面で使用
- [x] ユーザー選択ドロップダウンでも表示名を使用

### ②アクションステータスの追加
- [x] 「実行中」ステータスを追加
- [x] タブ順序を「実行中→承認待ち→承認済み→却下→共同→確認→他メンバー」に変更
- [x] 実行中アクションの一覧表示

### ③アクション記録時の選択肢
- [x] 「実行する（実行中）」と「完了（承認待ち）」の選択UI
- [x] 実行中から完了への状態遷移機能

### ④経営メンバーのアクション閲覧制限
- [x] マネージャー・メンバーは経営メンバーのアクション詳細を閲覧不可
- [x] 統計（アクション数・目標達成率）には経営メンバーのデータも反映
- [x] 経営メンバーは全員のアクションを閲覧可能

### ⑤次のアクション提案の削除機能
- [x] 提案を削除できるボタンを追加
- [x] 削除後のUI更新


## Phase 38: ロゴSVG化・ローディング画面

### ①ロゴのSVG化
- [x] アイコンロゴをSVG形式に変換
- [x] フルロゴ（アイコン+文字）をSVG形式に変換
- [x] ライトモード/ダークモード両方のSVGを作成
- [x] サイドバー・ログイン画面のロゴをSVGに差し替え

### ②ローディング画面（スプラッシュスクリーン）
- [x] アプリ起動時のスプラッシュスクリーンを作成
- [x] TASSEIロゴをアニメーション付きで表示（パルスアニメーション）
- [x] ローディング完了後にメイン画面へ遷移（フェードアウト）


## Phase 39: ロゴデザイン修正

### ①SVGロゴを元のPNGデザインに戻す
- [x] サイドバーのロゴを元のPNG（tassei_logo_full_white.png / tassei_logo_full_black.png）に戻す
- [x] ログイン画面のロゴを元のPNGに戻す
- [x] スプラッシュスクリーンのロゴを元のPNGに戻す


## Phase 40: ファビコン・透過PNG・PWAアイコン統一

### ①ファビコンの更新
- [x] 元のロゴからファビコン用アイコンを作成（16x16, 32x32）
- [x] favicon.icoを更新
- [x] index.htmlのファビコン参照を更新

### ②透過PNG作成
- [x] 元のロゴの白背景を透過処理（デザインは変更しない）
- [x] ライトモード用透過PNG作成
- [x] ダークモード用透過PNG作成

### ③PWAアイコン統一
- [x] Apple Touch Icon（180x180）を元のロゴで更新
- [x] Android Chrome Icon（192x192, 512x512）を元のロゴで更新
- [x] site.webmanifestを更新


## Phase 41: OGP画像・SVGロゴ・ダークモード検証

### ①ロゴのSVG化
- [x] 元のPNGロゴをトレースして透過SVGを作成（白版・黒版両方）
- [x] SVGファイルをpublicフォルダに配置
- [x] ユーザーにSVGファイルを提供

### ②OGP画像の設定
- [x] SNSシェア用のOGP画像を作成（1200x630px）
- [x] index.htmlにOGPメタタグを追加
- [x] Twitter Card用メタタグを追加

### ③ダークモード対応の検証
- [x] ダークモード時のロゴ表示を確認
- [x] 必要に応じて調整（調整不要 - 正常に表示）


## Phase 42: SVGサイズ最適化・PWAアイコンテーマ対応

### ①SVGサイズ最適化
- [x] SVGのviewBoxを適切なサイズに調整（幅300px程度）
- [x] 高画質を維持しつつファイルサイズを最適化
- [x] ユーザーにSVGファイルを提供

### ②PWAアイコンのライト/ダークモード対応
- [x] 💪腕アイコンのみを抽出（TASSEIテキストなし）
- [x] ライトモード用アイコン（黒い腕アイコン）を作成
- [x] ダークモード用アイコン（白い腕アイコン）を作成
- [x] Apple Touch Icon、Android Chrome Iconを更新

### ③site.webmanifest更新
- [x] テーマに応じたアイコン切り替え設定を追加


## Phase 43: PWA完全対応（アイコン修正・Service Worker・スプラッシュ）

### ①ホーム画面アイコンの修正
- [x] 現在のアイコン設定を確認（「T」が表示される原因を特定）
- [x] favicon.icoを💪ロゴに更新
- [x] Apple Touch Iconを💪ロゴに更新
- [x] site.webmanifestのアイコン参照を確認・修正
- [x] ライト/ダークモード対応を確認

### ②スプラッシュスクリーン画像
- [x] iOS用スプラッシュスクリーン画像を作成（各サイズ）
- [x] Android用スプラッシュスクリーン画像を作成
- [x] index.htmlにスプラッシュスクリーン設定を追加

### ③Service Worker追加
- [x] Service Workerファイルを作成
- [x] キャッシュ戦略を実装（Network First）
- [x] オフライン対応を実装（offline.html）
- [x] Service Workerの登録処理を追加


## Phase 44: iOSホーム画面アイコン「T」問題の修正

### ①問題の調査
- [x] 本番環境でのApple Touch Icon設定を確認
- [x] index.htmlのアイコン参照パスを確認
- [x] アイコンファイルが正しく配置されているか確認

### ②修正
- [x] Apple Touch Iconの設定を修正（apple-touch-icon-precomposed追加）
- [x] 各サイズのアイコンファイルを再生成（57x57から180x180まで）


## Phase 45: ホーム画面アイコンを大きく表示（全プラットフォーム対応）

### ①アイコンサイズの修正
- [x] 💪上腕二頭筋を四角いっぱいに表示するよう再作成（5%パディングで90%表示）
- [x] パディングを最小限に抑える
- [x] Apple Touch Icon（iOS Safari用）を更新
- [x] PWAアイコン（Chrome用）を更新
- [x] Androidアイコンを更新

### ②設定の更新
- [x] site.webmanifestを更新（Android Chrome対応強化）
- [x] site-dark.webmanifestを更新


## Phase 46: チームカレンダー機能と確認・共同アクション表示問題の修正

### ①確認・共同アクションの表示問題
- [x] 受けた側で確認・共同アクションの内容が表示されない問題を調査
- [x] 問題の原因を特定（getCollaboratedActionsForUserがアクション詳細を取得していなかった）
- [x] 修正を実装（JOINでアクション詳細と所有者情報を取得）

### ②チームカレンダー機能
- [x] チームカレンダーページを作成
- [x] 全メンバーのアクションを一覧表示
- [x] ガントチャート風UI（複数日にまたがるタスクは横断表示）
- [x] 日付・メンバー・タスク名を表示
- [x] サイドバーにナビゲーション追加


## Phase 46: チームカレンダー機能と確認・共同アクション表示問題の修正

### ①確認・共同アクションの表示問題
- [x] 受けた側で確認・共同アクションの内容が表示されない問題を調査
- [x] 問題の原因を特定（getCollaboratedActionsForUserがアクション詳細を取得していなかった）
- [x] 修正を実装（JOINでアクション詳細と所有者情報を取得）

### ②チームカレンダー機能
- [x] チームカレンダーページを作成
- [x] 全メンバーのアクションを一覧表示
- [x] ガントチャート風UI（複数日にまたがるタスクは横断表示）
- [x] 日付・メンバー・タスク名を表示
- [x] サイドバーにナビゲーション追加


## Phase 47: 7項目の修正・実装（必須）

### ①ホーム画面アイコンをさらに大きく
- [x] アイコン内の💪上腕二頭筋をさらに拡大（パディングを0%に）
- [x] 全サイズのアイコンを再生成

##### ②目標管理UIに部署名表示を追加
- [x] 目標カードに所属部署名を表示（既に実装済み）
- [x] 部署名がない場合は非表示
### ③部署目標の配置問題を修正
- [x] 部署目標が全社目標セクションに表示される問題を調査（既に修正済み）
- [x] 正しいセクションに表示されるよう修正
### ④部署目標作成時の部署選択機能を追加
- [x] 部署目標作成フォームに部署選択ドロップダウンを追加
- [x] 既存の部署一覧から選択できるようにする

### ⑤確認・共同アクションの内容表示を再修正
- [x] 受けた側で内容が表示されない問題を再調査
- [x] 確実に表示されるよう修正（前回のセッションでバックエンド修正済み）

### ⑥チームカレンダーに月表示モードを追加
- [x] 週表示に加えて月表示モードを追加
- [x] 表示切り替えボタンを追加

### ⑦プッシュ通知機能の調査・実装
- [x] PWAプッシュ通知の実装可否を調査
- [x] 調査結果: 実装可能。詳細はdocs/push-notification-research.mdを参照

## Phase 48: 3つの機能追加

### ①プッシュ通知の実装
- [x] Service Workerにpushイベントハンドラを追加
- [x] VAPID鍵を生成してサーバーに設定
- [x] 通知許可リクエストUIを追加（既存の通知設定画面に統合）
- [x] プッシュサブスクリプション管理（登録・解除）
- [x] アクション承認時にプッシュ通知を送信
- [x] 称賛受信時にプッシュ通知を送信
- [x] 通知設定画面を追加（既存）

### ②チームカレンダーのフィルタリング
- [x] チームでの絞り込み機能を追加
- [x] メンバーでの絞り込み機能を追加
- [x] フィルターUIをカレンダーヘッダーに追加

### ③モバイルUI最適化（チームカレンダー月表示）
- [x] スマートフォン向けレスポンシブデザイン改善
- [x] タッチ操作の最適化（active:opacity追加）
- [x] フィルターセクションのモバイル対応
- [x] カレンダーナビゲーションのモバイル対応
- [x] サマリーカードのモバイル対応
- [x] 日付セルのコンパクト表示

## Phase 49: アクション作成時の承認不要オプション追加

### 問題
- アクションを作成すると自動的に「承認待ち」になる
- ユーザーは「実行中」として自分のタスクを管理したい
- 承認プロセスを経ずに進捗管理したいニーズがある

### 改善内容
- [x] バックエンドに承認不要オプションを追加
- [x] アクション作成時に「承認を求める」か「自分のタスクとして開始」を選択可能に
- [x] 承認不要の場合は直接「進行中(in_progress)」ステータスで開始
- [x] フロントエンドUIを更新
- [x] テスト実施

## Phase 50: アクション作成ダイアログのUI修正と動作改善

### 問題
- 「完了する」ボタンがはみ出している
- 「承認不要」チェックボックスは不要
- 「実行する」ボタンの動作が期待と異なる

### 修正内容
- [x] ダイアログフッターのレイアウトを修正（ボタンがはみ出ないように）
- [x] 「承認不要」チェックボックスを削除
- [x] 「実行する」ボタン: 実行中タブに表示、承認依頼は行かない
- [x] 「完了する」ボタン: 完了後に承認依頼が行く
- [x] 他メンバー・マネージャー・経営メンバーも実行中アクションを閲覧可能（チームカレンダーで全アクション表示）
- [x] 期限アラート・確認・共同メンバー機能は実行中アクションにも適用（既に対応済み）
- [x] テスト実施（126件全てパス）

## Phase 51: 「実行する」ボタンのバグ修正

### 問題
- [x] 「実行する」ボタンを押しても「承認待ち」タブに表示されてしまう

### 原因
- setNewActionの後、setTimeoutでhandleCreateActionを呼んでいたが、Reactの状態更新が間に合わず古い値が使われていた

### 修正内容
- [x] 「実行する」ボタンのonClickで直接createAction.mutateに値を渡すように修正
- [x] 「完了する」ボタンも同様に修正
- [x] テスト実施（126件全てパス）

### 期待動作:
