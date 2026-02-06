-- approval_requested_to_id カラムを actions テーブルに追加
-- このカラムで承認依頼先のユーザーIDを管理します

ALTER TABLE actions 
ADD COLUMN IF NOT EXISTS approval_requested_to_id INTEGER;

-- インデックス追加（承認待ちアクションを効率的に検索）
CREATE INDEX IF NOT EXISTS idx_actions_approval_requested_to_id 
ON actions(approval_requested_to_id) 
WHERE approval_requested_to_id IS NOT NULL;

-- 確認
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'actions' AND column_name = 'approval_requested_to_id';
