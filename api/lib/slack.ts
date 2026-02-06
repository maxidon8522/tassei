/**
 * Slack通知モジュール
 * アクション追加/完了、承認依頼などの通知を送信
 * 
 * ========================================
 * 🔧 必要な環境変数（Vercelで設定）
 * ========================================
 * 
 * 1. SLACK_BOT_TOKEN (必須)
 *    - Slack AppのBot User OAuth Token (xoxb-で始まる)
 *    - 取得方法:
 *      1) https://api.slack.com/apps で対象Appを選択
 *      2) 左メニュー「OAuth & Permissions」をクリック
 *      3) 「Bot User OAuth Token」をコピー
 * 
 * 2. SLACK_CHANNEL_ID (必須)
 *    - 通知先チャンネルのID (Cで始まる英数字)
 *    - 取得方法:
 *      方法A) Slackアプリでチャンネル名クリック → 「チャンネル詳細」→「チャンネルID」をコピー
 *      方法B) ブラウザでチャンネルを開いてURLから取得
 *             例: https://app.slack.com/client/TXXXXXX/C0123456789
 *                                                        ↑この部分
 * 
 * 3. SLACK_MANAGER_CHANNEL (オプション)
 *    - 承認依頼などマネージャー向け通知の専用チャンネルID
 *    - 未設定の場合は SLACK_CHANNEL_ID と同じチャンネルに送信
 * 
 * ========================================
 * 🤖 Botをチャンネルに招待（重要）
 * ========================================
 * Slackで通知先チャンネルを開いて以下を実行:
 *   /invite @YourBotName
 * 
 * ※ Botがチャンネルに参加していないと投稿できません
 * ========================================
 */

import { WebClient } from "@slack/web-api";

// Slack クライアント (環境変数が設定されている場合のみ初期化)
const slackToken = process.env.SLACK_BOT_TOKEN;
const slack = slackToken ? new WebClient(slackToken) : null;

// デフォルトチャンネル
const DEFAULT_CHANNEL = process.env.SLACK_CHANNEL_ID || "";
const MANAGER_CHANNEL = process.env.SLACK_MANAGER_CHANNEL || DEFAULT_CHANNEL;

// 営業時間チェック (9:00-18:00 JST)
function isBusinessHours(): boolean {
  const now = new Date();
  const jstHour = (now.getUTCHours() + 9) % 24;
  const day = now.getUTCDay();
  return day >= 1 && day <= 5 && jstHour >= 9 && jstHour < 18;
}

// Slack通知が有効かチェック
export function isSlackEnabled(): boolean {
  return !!slack && !!DEFAULT_CHANNEL;
}

// 基本的なメッセージ送信
export async function sendSlackMessage(options: {
  channel?: string;
  text: string;
  blocks?: any[];
  threadTs?: string;
}): Promise<boolean> {
  if (!slack) {
    console.log("[Slack] Not configured, skipping notification");
    return false;
  }

  try {
    await slack.chat.postMessage({
      channel: options.channel || DEFAULT_CHANNEL,
      text: options.text,
      blocks: options.blocks,
      thread_ts: options.threadTs,
    });
    return true;
  } catch (error) {
    console.error("[Slack] Error sending message:", error);
    return false;
  }
}

// ========================================
// アクション関連の通知
// ========================================

interface ActionNotifyOptions {
  actionId: number;
  actionTitle?: string | null;  // アクションのタイトル
  actionContent: string;
  userName: string;
  userId: number;
  userSlackId?: string | null;  // Slack IDがあればメンション可能
  userSlackUsername?: string | null;  // Slackメンション時の表示名
  collaborators?: Array<{  // 共同作業者の情報
    name: string;
    slackId?: string | null;
    slackUsername?: string | null;
  }>;
  goalTitle?: string;
  deadline?: Date | null;
  priority?: string;
  appUrl?: string;
}

// ユーザー名をSlackメンション形式に変換
// slackUsername があれば "@Yu Shibasaki" 形式で、slackId があれば "<@U123>" 形式
function formatUserMention(userName: string, slackId?: string | null, slackUsername?: string | null): string {
  if (slackId) {
    // SlackのメンションはID形式（<@U123>）で送ると自動でSlackが名前に変換してくれる
    // slackUsername はブロック表示用の名前として使う
    return `<@${slackId}>`; // Slackメンション形式
  }
  return userName;
}

// ブロック表示用の名前（Slack名があればそれを使う）
function getDisplayName(userName: string, slackUsername?: string | null): string {
  return slackUsername || userName;
}

/**
 * アクション作成通知
 */
export async function notifyActionCreated(options: ActionNotifyOptions): Promise<boolean> {
  if (!isSlackEnabled()) return false;

  const appUrl = options.appUrl || "https://tassei.vercel.app";
  // メンション形式（<@U123>）
  const userMention = formatUserMention(options.userName, options.userSlackId);
  // 表示用の名前（Slack名があればそれを使う）
  const userDisplayName = options.userSlackUsername || options.userName;
  
  const deadlineText = options.deadline 
    ? new Date(options.deadline).toLocaleDateString("ja-JP")
    : "";
  const priorityEmoji = {
    urgent: "🔴",
    high: "🟠",
    medium: "🟡",
    low: "🟢",
  }[options.priority || "medium"] || "🟡";

  // タイトルがあればタイトル、なければ内容の先頭を表示
  const displayTitle = options.actionTitle || options.actionContent.slice(0, 50);

  // 共同作業者のメンション
  const collaboratorMentions = options.collaborators?.length
    ? options.collaborators
        .map(c => formatUserMention(c.name, c.slackId, c.slackUsername))
        .join(" ")
    : "";

  const blocks: any[] = [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `✨ *新しいアクションが追加されました*\n\n${userMention} さんがアクションを登録しました${collaboratorMentions ? `\n👥 共同作業者: ${collaboratorMentions}` : ""}`,
      },
    },
    {
      type: "divider",
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*📌 タイトル*\n${displayTitle}`,
      },
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*📝 内容*\n${options.actionContent.slice(0, 300)}${options.actionContent.length > 300 ? "..." : ""}`,
      },
    },
    {
      type: "section",
      fields: [
        {
          type: "mrkdwn",
          text: `*👤 担当者*\n${userMention}`,
        },
        {
          type: "mrkdwn",
          text: `*⚡ 優先度*\n${priorityEmoji} ${options.priority || "medium"}`,
        },
      ],
    },
  ];

  // 目標と期限を追加
  if (options.goalTitle || deadlineText) {
    const fields: any[] = [];
    if (options.goalTitle) {
      fields.push({
        type: "mrkdwn",
        text: `*🎯 目標*\n${options.goalTitle}`,
      });
    }
    if (deadlineText) {
      fields.push({
        type: "mrkdwn",
        text: `*📅 期限*\n${deadlineText}`,
      });
    }
    blocks.push({
      type: "section",
      fields,
    });
  }

  blocks.push({
    type: "divider",
  });

  blocks.push({
    type: "actions",
    elements: [
      {
        type: "button",
        text: {
          type: "plain_text",
          text: "📋 詳細を見る",
          emoji: true,
        },
        url: `${appUrl}/actions?highlight=${options.actionId}`,
        style: "primary",
      },
    ],
  });

  return sendSlackMessage({
    text: `✨ ${userDisplayName} さんが新しいアクションを追加しました: ${displayTitle}`,
    blocks,
  });
}

/**
 * アクション完了通知
 */
export async function notifyActionCompleted(options: ActionNotifyOptions): Promise<boolean> {
  if (!isSlackEnabled()) return false;

  const appUrl = options.appUrl || "https://tassei.vercel.app";
  // メンション形式（<@U123>）
  const userMention = formatUserMention(options.userName, options.userSlackId);
  // 表示用の名前（Slack名があればそれを使う）
  const userDisplayName = options.userSlackUsername || options.userName;
  const displayTitle = options.actionTitle || options.actionContent.slice(0, 50);

  const blocks: any[] = [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `🎉 *アクションが完了しました！*\n\n${userMention} さんがアクションを完了しました`,
      },
    },
    {
      type: "divider",
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*📌 タイトル*\n${displayTitle}`,
      },
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*📝 内容*\n${options.actionContent.slice(0, 300)}${options.actionContent.length > 300 ? "..." : ""}`,
      },
    },
  ];

  if (options.goalTitle) {
    blocks.push({
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*🎯 目標*\n${options.goalTitle}`,
      },
    });
  }

  blocks.push({
    type: "divider",
  });

  blocks.push({
    type: "actions",
    elements: [
      {
        type: "button",
        text: {
          type: "plain_text",
          text: "👏 称賛を送る",
          emoji: true,
        },
        url: `${appUrl}/feedback?userId=${options.userId}`,
        style: "primary",
      },
      {
        type: "button",
        text: {
          type: "plain_text",
          text: "📋 詳細を見る",
          emoji: true,
        },
        url: `${appUrl}/actions?highlight=${options.actionId}`,
      },
    ],
  });

  return sendSlackMessage({
    text: `🎉 ${userDisplayName} さんがアクションを完了しました: ${displayTitle}`,
    blocks,
  });
}

// ========================================
// 承認関連の通知
// ========================================

interface ApprovalNotifyOptions {
  actionId: number;
  actionTitle?: string | null;  // アクションのタイトル
  actionContent: string;
  requesterName: string;
  requesterId: number;
  requesterSlackId?: string | null;  // 申請者のSlack ID
  requesterSlackUsername?: string | null;  // 申請者のSlack表示名
  approverName?: string;  // 承認者の名前
  approverId?: number;  // 承認者のID
  approverSlackId?: string | null;  // 承認者のSlack ID（メンション用）
  approverSlackUsername?: string | null;  // 承認者のSlack表示名
  goalTitle?: string;
  deadline?: Date | null;
  priority?: string;
  appUrl?: string;
}

/**
 * 承認依頼通知（マネージャー向け）
 * 承認者が指定されている場合は、その人のDMに送信
 */
export async function notifyApprovalRequest(options: ApprovalNotifyOptions): Promise<boolean> {
  if (!isSlackEnabled()) return false;

  const appUrl = options.appUrl || "https://tassei.vercel.app";
  
  // 申請者の表示名（Slack名があればそれを使う、メンション形式）
  const requesterMention = formatUserMention(options.requesterName, options.requesterSlackId);
  // 申請者の表示用名前（Slack名があればそれを使う）
  const requesterDisplayName = options.requesterSlackUsername || options.requesterName;
  
  // 承認者のメンション
  const approverMention = options.approverSlackId 
    ? formatUserMention(options.approverName || "承認者", options.approverSlackId)
    : null;
  
  const priorityEmoji = {
    urgent: "🔴",
    high: "🟠",
    medium: "🟡",
    low: "🟢",
  }[options.priority || "medium"] || "🟡";
  const deadlineText = options.deadline 
    ? new Date(options.deadline).toLocaleDateString("ja-JP")
    : "";
  const displayTitle = options.actionTitle || options.actionContent.slice(0, 50);

  // 承認者が指定されている場合、その人にDMでメンション
  const headerText = approverMention
    ? `📬 ${approverMention} *承認依頼が届きました*`
    : `📬 *承認依頼が届きました*`;

  const blocks: any[] = [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `${headerText}\n\n${requesterMention} さんから承認依頼が届きました`,
      },
    },
    {
      type: "divider",
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*📌 タイトル*\n${displayTitle}`,
      },
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*📝 内容*\n${options.actionContent.slice(0, 300)}${options.actionContent.length > 300 ? "..." : ""}`,
      },
    },
    {
      type: "section",
      fields: [
        {
          type: "mrkdwn",
          text: `*👤 申請者*\n${requesterMention}`,
        },
        {
          type: "mrkdwn",
          text: `*⚡ 優先度*\n${priorityEmoji} ${options.priority || "medium"}`,
        },
      ],
    },
  ];

  // 目標と期限を追加
  if (options.goalTitle || deadlineText) {
    const fields: any[] = [];
    if (options.goalTitle) {
      fields.push({
        type: "mrkdwn",
        text: `*🎯 目標*\n${options.goalTitle}`,
      });
    }
    if (deadlineText) {
      fields.push({
        type: "mrkdwn",
        text: `*📅 期限*\n${deadlineText}`,
      });
    }
    blocks.push({
      type: "section",
      fields,
    });
  }

  blocks.push({
    type: "divider",
  });

  blocks.push({
    type: "actions",
    elements: [
      {
        type: "button",
        text: {
          type: "plain_text",
          text: "✅ 承認する",
          emoji: true,
        },
        url: `${appUrl}/approvals?action=${options.actionId}&do=approve`,
        style: "primary",
      },
      {
        type: "button",
        text: {
          type: "plain_text",
          text: "❌ 却下する",
          emoji: true,
        },
        url: `${appUrl}/approvals?action=${options.actionId}&do=reject`,
        style: "danger",
      },
      {
        type: "button",
        text: {
          type: "plain_text",
          text: "📋 詳細を見る",
          emoji: true,
        },
        url: `${appUrl}/actions?highlight=${options.actionId}`,
      },
    ],
  });

  // 通知テキスト（Slack名を使用）
  const notifyText = `📬 ${requesterDisplayName} さんから承認依頼: ${displayTitle}`;
  
  // 承認者のSlack IDがある場合のみ、その人のDMに送信
  // 承認者が指定されていない、またはSlack連携されていない場合は送信しない
  if (!options.approverSlackId) {
    console.log("[Slack] 承認依頼: 承認者のSlack IDがないため送信スキップ");
    return false;
  }
    
  return sendSlackMessage({
    channel: options.approverSlackId,  // 承認者のDMに送信
    text: notifyText,
    blocks,
  });
}

/**
 * 承認完了通知（申請者向け）
 */
export async function notifyApprovalResult(options: {
  actionId: number;
  actionContent: string;
  requesterSlackId?: string;
  requesterUserId?: number;
  approverName: string;
  approved: boolean;
  comment?: string;
  appUrl?: string;
}): Promise<boolean> {
  if (!isSlackEnabled()) return false;

  const appUrl = options.appUrl || "https://tassei.vercel.app";
  const resultEmoji = options.approved ? "✅" : "❌";
  const resultText = options.approved ? "承認されました" : "却下されました";

  const blocks = [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `${resultEmoji} *アクションが${resultText}*`,
      },
    },
    {
      type: "section",
      fields: [
        {
          type: "mrkdwn",
          text: `*承認者*\n${options.approverName}`,
        },
      ],
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `📝 *アクション*\n${options.actionContent.slice(0, 200)}${options.actionContent.length > 200 ? "..." : ""}`,
      },
    },
  ];

  if (options.comment) {
    blocks.push({
      type: "section",
      text: {
        type: "mrkdwn",
        text: `💬 *コメント*\n${options.comment}`,
      },
    } as any);
  }

  blocks.push({
    type: "actions",
    elements: [
      {
        type: "button",
        text: {
          type: "plain_text",
          text: "📋 詳細を見る",
        },
        url: `${appUrl}/actions/${options.actionId}`,
      },
    ],
  } as any);

  // DMで送信するか、デフォルトチャンネルに送信
  // 将来的にはrequesterUserIdからSlack IDを取得する処理を追加
  return sendSlackMessage({
    channel: options.requesterSlackId || DEFAULT_CHANNEL,
    text: `${resultEmoji} あなたのアクションが${resultText}: ${options.actionContent.slice(0, 50)}...`,
    blocks,
  });
}

// ========================================
// ヘルパー関数
// ========================================

/**
 * Slack連携状態を取得
 */
export function getSlackStatus(): {
  enabled: boolean;
  hasToken: boolean;
  hasChannel: boolean;
  hasManagerChannel: boolean;
} {
  return {
    enabled: isSlackEnabled(),
    hasToken: !!slackToken,
    hasChannel: !!DEFAULT_CHANNEL,
    hasManagerChannel: !!MANAGER_CHANNEL,
  };
}
