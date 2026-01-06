import webPush from 'web-push';
import { getDb } from './db';
import { pushSubscriptions, PushSubscription } from '../drizzle/schema';
import { eq, and } from 'drizzle-orm';

// VAPID keys for web push
const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || 'BDc6CCGS_GKymA1gt6sDJfwminiH5wuj8qp3EwdDmwFBShsTXqe2uoArHqbjFEGKYWpiJmr1fvg-VCMxzRY-kmQ';
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || '5Rt0h6BybSyUNEBtupts33oUR8ut538s-HEtyIM-SYk';
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:support@tassei.app';

// Configure web-push
webPush.setVapidDetails(
  VAPID_SUBJECT,
  VAPID_PUBLIC_KEY,
  VAPID_PRIVATE_KEY
);

export { VAPID_PUBLIC_KEY };

export interface PushPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  data?: {
    url?: string;
    actionId?: number;
    type?: string;
  };
  actions?: Array<{
    action: string;
    title: string;
  }>;
  requireInteraction?: boolean;
}

/**
 * Save a push subscription for a user
 */
export async function savePushSubscription(
  userId: number,
  subscription: {
    endpoint: string;
    keys: {
      p256dh: string;
      auth: string;
    };
  },
  deviceInfo?: string,
  userAgent?: string
): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;

  try {
    // Check if subscription already exists
    const existing = await db
      .select()
      .from(pushSubscriptions)
      .where(eq(pushSubscriptions.endpoint, subscription.endpoint))
      .limit(1);

    if (existing.length > 0) {
      // Update existing subscription
      await db
        .update(pushSubscriptions)
        .set({
          userId,
          p256dh: subscription.keys.p256dh,
          auth: subscription.keys.auth,
          deviceInfo,
          userAgent,
          isActive: 'yes',
        })
        .where(eq(pushSubscriptions.endpoint, subscription.endpoint));
    } else {
      // Create new subscription
      await db.insert(pushSubscriptions).values({
        userId,
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
        deviceInfo,
        userAgent,
        isActive: 'yes',
      });
    }
    return true;
  } catch (error) {
    console.error('[Push] Failed to save subscription:', error);
    return false;
  }
}

/**
 * Remove a push subscription
 */
export async function removePushSubscription(endpoint: string): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;

  try {
    await db
      .update(pushSubscriptions)
      .set({ isActive: 'no' })
      .where(eq(pushSubscriptions.endpoint, endpoint));
    return true;
  } catch (error) {
    console.error('[Push] Failed to remove subscription:', error);
    return false;
  }
}

/**
 * Send push notification to a specific user
 */
export async function sendPushToUser(
  userId: number,
  payload: PushPayload
): Promise<{ success: number; failed: number }> {
  const result = { success: 0, failed: 0 };
  const db = await getDb();
  if (!db) return result;

  try {
    // Get all active subscriptions for the user
    const subscriptions = await db
      .select()
      .from(pushSubscriptions)
      .where(
        and(
          eq(pushSubscriptions.userId, userId),
          eq(pushSubscriptions.isActive, 'yes')
        )
      );

    if (subscriptions.length === 0) {
      console.log(`[Push] No active subscriptions for user ${userId}`);
      return result;
    }

    // Send to all subscriptions
    const sendPromises = subscriptions.map(async (sub: PushSubscription) => {
      try {
        await webPush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh,
              auth: sub.auth,
            },
          },
          JSON.stringify(payload)
        );
        result.success++;
      } catch (error: any) {
        console.error(`[Push] Failed to send to subscription ${sub.id}:`, error.message);
        
        // If subscription is invalid, mark it as inactive
        if (error.statusCode === 404 || error.statusCode === 410) {
          await db
            .update(pushSubscriptions)
            .set({ isActive: 'no' })
            .where(eq(pushSubscriptions.id, sub.id));
        }
        result.failed++;
      }
    });

    await Promise.all(sendPromises);
  } catch (error) {
    console.error('[Push] Error sending push notifications:', error);
  }

  return result;
}

/**
 * Send push notification for action approval
 */
export async function sendApprovalNotification(
  userId: number,
  actionTitle: string,
  approverName: string,
  actionId: number
): Promise<void> {
  await sendPushToUser(userId, {
    title: '🎉 アクションが承認されました',
    body: `「${actionTitle}」が${approverName}さんに承認されました`,
    icon: '/pwa-icon-light-192x192.png',
    badge: '/favicon-32x32.png',
    tag: `approval-${actionId}`,
    data: {
      url: `/actions/${actionId}`,
      actionId,
      type: 'approval',
    },
    actions: [
      { action: 'view', title: '確認する' },
    ],
  });
}

/**
 * Send push notification for action rejection
 */
export async function sendRejectionNotification(
  userId: number,
  actionTitle: string,
  reviewerName: string,
  actionId: number,
  feedback?: string
): Promise<void> {
  const body = feedback
    ? `「${actionTitle}」が却下されました。フィードバック: ${feedback.substring(0, 50)}...`
    : `「${actionTitle}」が${reviewerName}さんに却下されました`;

  await sendPushToUser(userId, {
    title: '📝 アクションにフィードバックがあります',
    body,
    icon: '/pwa-icon-light-192x192.png',
    badge: '/favicon-32x32.png',
    tag: `rejection-${actionId}`,
    data: {
      url: `/actions/${actionId}`,
      actionId,
      type: 'rejection',
    },
    requireInteraction: true,
  });
}

/**
 * Send push notification for praise/feedback received
 */
export async function sendPraiseNotification(
  userId: number,
  senderName: string,
  actionTitle: string,
  actionId: number,
  message?: string
): Promise<void> {
  await sendPushToUser(userId, {
    title: '💖 称賛を受け取りました',
    body: `${senderName}さんから「${actionTitle}」に称賛が届きました${message ? `: ${message.substring(0, 30)}...` : ''}`,
    icon: '/pwa-icon-light-192x192.png',
    badge: '/favicon-32x32.png',
    tag: `praise-${actionId}-${Date.now()}`,
    data: {
      url: `/actions/${actionId}`,
      actionId,
      type: 'praise',
    },
  });
}

/**
 * Send push notification for action mention
 */
export async function sendMentionNotification(
  userId: number,
  mentionerName: string,
  actionTitle: string,
  actionId: number
): Promise<void> {
  await sendPushToUser(userId, {
    title: '📣 アクションでメンションされました',
    body: `${mentionerName}さんが「${actionTitle}」であなたをメンションしました`,
    icon: '/pwa-icon-light-192x192.png',
    badge: '/favicon-32x32.png',
    tag: `mention-${actionId}`,
    data: {
      url: `/actions/${actionId}`,
      actionId,
      type: 'mention',
    },
  });
}

/**
 * Send push notification for action request
 */
export async function sendActionRequestNotification(
  userId: number,
  requesterName: string,
  requestTitle: string,
  requestId: number
): Promise<void> {
  await sendPushToUser(userId, {
    title: '📋 新しいアクション依頼',
    body: `${requesterName}さんから「${requestTitle}」の依頼が届きました`,
    icon: '/pwa-icon-light-192x192.png',
    badge: '/favicon-32x32.png',
    tag: `request-${requestId}`,
    data: {
      url: '/action-requests',
      type: 'request',
    },
    requireInteraction: true,
  });
}

/**
 * Get user's push subscription status
 */
export async function getUserPushStatus(userId: number): Promise<{
  hasSubscription: boolean;
  subscriptionCount: number;
}> {
  const db = await getDb();
  if (!db) return { hasSubscription: false, subscriptionCount: 0 };

  const subscriptions = await db
    .select()
    .from(pushSubscriptions)
    .where(
      and(
        eq(pushSubscriptions.userId, userId),
        eq(pushSubscriptions.isActive, 'yes')
      )
    );

  return {
    hasSubscription: subscriptions.length > 0,
    subscriptionCount: subscriptions.length,
  };
}
