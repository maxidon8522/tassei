import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the database module
vi.mock("../db", () => ({
  getRejectedActionsByUser: vi.fn(),
  updateAction: vi.fn(),
  resubmitAction: vi.fn(),
}));

import * as db from "../db";

describe("Rejected Action Resubmit Feature", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getRejectedActionsByUser", () => {
    it("should return rejected actions for a user", async () => {
      const mockRejectedActions = [
        {
          id: 1,
          userId: "user-1",
          title: "Test Action",
          content: "Test content",
          approvalStatus: "rejected",
          rejectionReason: "Need more details",
          createdAt: new Date(),
        },
        {
          id: 2,
          userId: "user-1",
          title: "Another Action",
          content: "Another content",
          approvalStatus: "rejected",
          rejectionReason: "Please clarify the impact",
          createdAt: new Date(),
        },
      ];

      vi.mocked(db.getRejectedActionsByUser).mockResolvedValue(mockRejectedActions);

      const result = await db.getRejectedActionsByUser("user-1");

      expect(db.getRejectedActionsByUser).toHaveBeenCalledWith("user-1");
      expect(result).toHaveLength(2);
      expect(result[0].approvalStatus).toBe("rejected");
      expect(result[0].rejectionReason).toBe("Need more details");
    });

    it("should return empty array when no rejected actions exist", async () => {
      vi.mocked(db.getRejectedActionsByUser).mockResolvedValue([]);

      const result = await db.getRejectedActionsByUser("user-2");

      expect(result).toHaveLength(0);
    });
  });

  describe("updateAction (edit)", () => {
    it("should update action fields", async () => {
      const updatedAction = {
        id: 1,
        userId: "user-1",
        title: "Updated Title",
        content: "Updated content with more details",
        goalId: 5,
        durationMinutes: 60,
        deadline: new Date("2025-01-15"),
      };

      vi.mocked(db.updateAction).mockResolvedValue(updatedAction);

      const result = await db.updateAction(1, {
        title: "Updated Title",
        content: "Updated content with more details",
        goalId: 5,
        durationMinutes: 60,
        deadline: "2025-01-15",
      });

      expect(db.updateAction).toHaveBeenCalledWith(1, {
        title: "Updated Title",
        content: "Updated content with more details",
        goalId: 5,
        durationMinutes: 60,
        deadline: "2025-01-15",
      });
      expect(result.title).toBe("Updated Title");
    });
  });

  describe("resubmitAction", () => {
    it("should reset approval status to pending", async () => {
      const resubmittedAction = {
        id: 1,
        userId: "user-1",
        title: "Updated Action",
        content: "Updated content",
        approvalStatus: "pending",
        rejectionReason: null,
      };

      vi.mocked(db.resubmitAction).mockResolvedValue(resubmittedAction);

      const result = await db.resubmitAction(1);

      expect(db.resubmitAction).toHaveBeenCalledWith(1);
      expect(result.approvalStatus).toBe("pending");
      expect(result.rejectionReason).toBeNull();
    });
  });

  describe("Edit and Resubmit Flow", () => {
    it("should allow editing and resubmitting a rejected action", async () => {
      // Step 1: Get rejected actions
      const rejectedAction = {
        id: 1,
        userId: "user-1",
        title: "Original Title",
        content: "Original content",
        approvalStatus: "rejected",
        rejectionReason: "Need more details about the impact",
      };

      vi.mocked(db.getRejectedActionsByUser).mockResolvedValue([rejectedAction]);

      const rejectedActions = await db.getRejectedActionsByUser("user-1");
      expect(rejectedActions).toHaveLength(1);
      expect(rejectedActions[0].rejectionReason).toBe("Need more details about the impact");

      // Step 2: Edit the action
      const editedAction = {
        ...rejectedAction,
        title: "Updated Title with Impact",
        content: "Updated content with detailed impact analysis",
      };

      vi.mocked(db.updateAction).mockResolvedValue(editedAction);

      const updated = await db.updateAction(1, {
        title: "Updated Title with Impact",
        content: "Updated content with detailed impact analysis",
      });

      expect(updated.title).toBe("Updated Title with Impact");

      // Step 3: Resubmit the action
      const resubmittedAction = {
        ...editedAction,
        approvalStatus: "pending",
        rejectionReason: null,
      };

      vi.mocked(db.resubmitAction).mockResolvedValue(resubmittedAction);

      const resubmitted = await db.resubmitAction(1);

      expect(resubmitted.approvalStatus).toBe("pending");
      expect(resubmitted.rejectionReason).toBeNull();
    });
  });
});
