/**
 * Slack通知テスト
 * 実行: npx tsx scripts/test-slack.ts
 */
import 'dotenv/config';
import { WebClient } from '@slack/web-api';

const token = process.env.SLACK_BOT_TOKEN;
const channelId = process.env.SLACK_CHANNEL_ID;

console.log('=== Slack通知テスト ===');
console.log(`Token: ${token ? token.slice(0, 20) + '...' : '未設定'}`);
console.log(`Channel: ${channelId || '未設定'}`);

if (!token || !channelId) {
  console.error('❌ SLACK_BOT_TOKEN または SLACK_CHANNEL_ID が設定されていません');
  process.exit(1);
}

const slack = new WebClient(token);

async function testSlack() {
  try {
    // 1. 認証テスト
    console.log('\n1. 認証テスト中...');
    const authResult = await slack.auth.test();
    console.log(`✅ 認証OK: Bot名 = ${authResult.user}, チーム = ${authResult.team}`);

    // 2. メッセージ送信テスト
    console.log('\n2. テストメッセージ送信中...');
    const result = await slack.chat.postMessage({
      channel: channelId,
      text: '🎉 TASSEI Slack連携テスト成功！',
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: '✅ *TASSEI Slack連携テスト*\n\nこのメッセージが見えていれば、Slack通知は正常に動作しています！',
          },
        },
        {
          type: 'context',
          elements: [
            {
              type: 'mrkdwn',
              text: `📅 テスト実行: ${new Date().toLocaleString('ja-JP')}`,
            },
          ],
        },
      ],
    });

    console.log(`✅ メッセージ送信成功！ ts=${result.ts}`);
    console.log('\n🎉 Slack連携は正常に動作しています！');

  } catch (error: any) {
    console.error('\n❌ エラー発生:', error.message);
    if (error.data) {
      console.error('詳細:', error.data);
    }
    
    // よくあるエラーの対処法
    if (error.message.includes('invalid_auth')) {
      console.log('\n💡 対処法: Bot Tokenが無効です。正しいxoxb-で始まるトークンを確認してください。');
    } else if (error.message.includes('channel_not_found')) {
      console.log('\n💡 対処法: チャンネルIDが間違っているか、Botがそのチャンネルに参加していません。');
      console.log('   Slackで /invite @BotName を実行してBotを招待してください。');
    } else if (error.message.includes('not_in_channel')) {
      console.log('\n💡 対処法: Botがチャンネルに参加していません。');
      console.log('   Slackで /invite @BotName を実行してBotを招待してください。');
    }
    
    process.exit(1);
  }
}

testSlack();
