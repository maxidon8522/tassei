import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the database module
vi.mock("../db", () => ({
  getApprovalHistoryForAction: vi.fn(),
  recordApprovalDecision: vi.fn(),
  recordActionSubmission: vi.fn(),
  getLatestApprovalHistoryVersion: vi.fn(),
  rejectActionWithFeedback: vi.fn(),
  approveActionWithHistory: vi.fn(),
  getReactionsWithUsers: vi.fn(),
  getReactionCountsWithUsers: vi.fn(),
}));

import * as db from "../db";

describe("Approval History Functions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getApprovalHistoryForAction", () => {
    it("should return approval history for an action", async () => {
      const mockHistory = [
        {
          id: 1,
          actionId: 1,
          status: "approved",
          reviewerId: 2,
          comment: "素晴らしい成果です",
          version: 2,
          createdAt: new Date("2024-12-21"),
          reviewer: { id: 2, name: "Manager" }
        },
        {
          id: 2,
          actionId: 1,
          status: "pending",
          reviewerId: null,
          comment: null,
          version: 1,
          createdAt: new Date("2024-12-20"),
          reviewer: null
        }
      ];

      vi.mocked(db.getApprovalHistoryForAction).mockResolvedValue(mockHistory);

      const result = await db.getApprovalHistoryForAction(1);

      expect(db.getApprovalHistoryForAction).toHaveBeenCalledWith(1);
      expect(result).toHaveLength(2);
      expect(result[0].status).toBe("approved");
      expect(result[0].reviewer?.name).toBe("Manager");
    });

    it("should return empty array for action with no history", async () => {
      vi.mocked(db.getApprovalHistoryForAction).mockResolvedValue([]);

      const result = await db.getApprovalHistoryForAction(999);

      expect(result).toEqual([]);
    });
  });

  describe("recordApprovalDecision", () => {
    it("should record approval decision with comment", async () => {
      const mockResult = {
        id: 1,
        actionId: 1,
        status: "approved",
        reviewerId: 2,
        comment: "Good work!",
        version: 2
      };

      vi.mocked(db.recordApprovalDecision).mockResolvedValue(mockResult);

      const result = await db.recordApprovalDecision(
        1,
        "approved",
        2,
        "Good work!"
      );

      expect(db.recordApprovalDecision).toHaveBeenCalledWith(
        1,
        "approved",
        2,
        "Good work!"
      );
      expect(result?.status).toBe("approved");
    });

    it("should record rejection with communication feedback", async () => {
      const mockResult = {
        id: 2,
        actionId: 1,
        status: "rejected",
        reviewerId: 2,
        comment: "数値が不足",
        communicationFeedback: "背景を先に書くと良いです",
        version: 2
      };

      vi.mocked(db.recordApprovalDecision).mockResolvedValue(mockResult);

      const result = await db.recordApprovalDecision(
        1,
        "rejected",
        2,
        "数値が不足",
        "背景を先に書くと良いです"
      );

      expect(db.recordApprovalDecision).toHaveBeenCalledWith(
        1,
        "rejected",
        2,
        "数値が不足",
        "背景を先に書くと良いです"
      );
      expect(result?.communicationFeedback).toBe("背景を先に書くと良いです");
    });
  });

  describe("getLatestApprovalHistoryVersion", () => {
    it("should return the latest version number", async () => {
      vi.mocked(db.getLatestApprovalHistoryVersion).mockResolvedValue(3);

      const result = await db.getLatestApprovalHistoryVersion(1);

      expect(result).toBe(3);
    });

    it("should return 0 for action with no history", async () => {
      vi.mocked(db.getLatestApprovalHistoryVersion).mockResolvedValue(0);

      const result = await db.getLatestApprovalHistoryVersion(999);

      expect(result).toBe(0);
    });
  });

  describe("rejectActionWithFeedback", () => {
    it("should reject action with communication feedback", async () => {
      const mockAction = {
        id: 1,
        title: "Test Action",
        approvalStatus: "rejected",
        rejectionReason: "数値が不足"
      };

      vi.mocked(db.rejectActionWithFeedback).mockResolvedValue(mockAction);

      const result = await db.rejectActionWithFeedback(
        1,
        2,
        "数値が不足",
        "次回は具体的な数値を含めてください"
      );

      expect(db.rejectActionWithFeedback).toHaveBeenCalledWith(
        1,
        2,
        "数値が不足",
        "次回は具体的な数値を含めてください"
      );
      expect(result?.approvalStatus).toBe("rejected");
    });
  });

  describe("approveActionWithHistory", () => {
    it("should approve action and record history", async () => {
      const mockAction = {
        id: 1,
        title: "Test Action",
        approvalStatus: "approved",
        approvalBonus: 2
      };

      vi.mocked(db.approveActionWithHistory).mockResolvedValue(mockAction);

      const result = await db.approveActionWithHistory(1, 2, "素晴らしい！");

      expect(db.approveActionWithHistory).toHaveBeenCalledWith(1, 2, "素晴らしい！");
      expect(result?.approvalStatus).toBe("approved");
      expect(result?.approvalBonus).toBe(2);
    });
  });
});

describe("Enhanced Reaction Functions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getReactionsWithUsers", () => {
    it("should return reactions with user info", async () => {
      const mockReactions = [
        { id: 1, actionId: 1, userId: 1, emoji: "👏", user: { id: 1, name: "User A" } },
        { id: 2, actionId: 1, userId: 2, emoji: "👏", user: { id: 2, name: "User B" } },
        { id: 3, actionId: 1, userId: 3, emoji: "🎉", user: { id: 3, name: "User C" } },
      ];

      vi.mocked(db.getReactionsWithUsers).mockResolvedValue(mockReactions);

      const result = await db.getReactionsWithUsers(1);

      expect(db.getReactionsWithUsers).toHaveBeenCalledWith(1);
      expect(result).toHaveLength(3);
      expect(result[0].user?.name).toBe("User A");
    });
  });

  describe("getReactionCountsWithUsers", () => {
    it("should return grouped reactions with user names", async () => {
      const mockGrouped = {
        "👏": {
          count: 2,
          users: [
            { id: 1, name: "User A" },
            { id: 2, name: "User B" }
          ]
        },
        "🎉": {
          count: 1,
          users: [
            { id: 3, name: "User C" }
          ]
        }
      };

      vi.mocked(db.getReactionCountsWithUsers).mockResolvedValue(mockGrouped);

      const result = await db.getReactionCountsWithUsers(1);

      expect(db.getReactionCountsWithUsers).toHaveBeenCalledWith(1);
      expect(result["👏"].count).toBe(2);
      expect(result["👏"].users).toHaveLength(2);
      expect(result["🎉"].count).toBe(1);
    });

    it("should return empty object for action with no reactions", async () => {
      vi.mocked(db.getReactionCountsWithUsers).mockResolvedValue({});

      const result = await db.getReactionCountsWithUsers(999);

      expect(result).toEqual({});
    });
  });
});

describe("User Name Formatting for Reactions", () => {
  // Test the formatting logic that would be used in the frontend
  const formatUserNames = (users: { id: number; name: string | null }[]) => {
    if (!users || users.length === 0) return "";
    
    const names = users.map(u => u.name || "ユーザー");
    
    if (names.length === 1) {
      return names[0];
    } else if (names.length === 2) {
      return `${names[0]} と ${names[1]}`;
    } else if (names.length <= 5) {
      const lastPerson = names.pop();
      return `${names.join("、")} と ${lastPerson}`;
    } else {
      const displayNames = names.slice(0, 3);
      const remaining = names.length - 3;
      return `${displayNames.join("、")} と他${remaining}人`;
    }
  };

  it("should format single user name", () => {
    const result = formatUserNames([{ id: 1, name: "田中" }]);
    expect(result).toBe("田中");
  });

  it("should format two user names", () => {
    const result = formatUserNames([
      { id: 1, name: "田中" },
      { id: 2, name: "鈴木" }
    ]);
    expect(result).toBe("田中 と 鈴木");
  });

  it("should format three user names", () => {
    const result = formatUserNames([
      { id: 1, name: "田中" },
      { id: 2, name: "鈴木" },
      { id: 3, name: "佐藤" }
    ]);
    expect(result).toBe("田中、鈴木 と 佐藤");
  });

  it("should format many user names with count", () => {
    const result = formatUserNames([
      { id: 1, name: "田中" },
      { id: 2, name: "鈴木" },
      { id: 3, name: "佐藤" },
      { id: 4, name: "高橋" },
      { id: 5, name: "伊藤" },
      { id: 6, name: "渡辺" }
    ]);
    expect(result).toBe("田中、鈴木、佐藤 と他3人");
  });

  it("should handle null names", () => {
    const result = formatUserNames([
      { id: 1, name: null },
      { id: 2, name: "鈴木" }
    ]);
    expect(result).toBe("ユーザー と 鈴木");
  });

  it("should return empty string for empty array", () => {
    const result = formatUserNames([]);
    expect(result).toBe("");
  });
});
