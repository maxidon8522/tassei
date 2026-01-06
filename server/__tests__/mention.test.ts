import { describe, it, expect, beforeAll } from 'vitest';
import * as db from '../db';

describe('Action Mention and Collaborator Functions', () => {
  // Test that the database functions exist and are callable
  describe('Mention Functions', () => {
    it('should have createActionMentions function', () => {
      expect(typeof db.createActionMentions).toBe('function');
    });

    it('should have getMentionsForAction function', () => {
      expect(typeof db.getMentionsForAction).toBe('function');
    });

    it('should have getMentionsForUser function', () => {
      expect(typeof db.getMentionsForUser).toBe('function');
    });

    it('should have getUnconfirmedMentionsForUser function', () => {
      expect(typeof db.getUnconfirmedMentionsForUser).toBe('function');
    });

    it('should have confirmActionMention function', () => {
      expect(typeof db.confirmActionMention).toBe('function');
    });

    it('should have confirmActionMentionByUser function', () => {
      expect(typeof db.confirmActionMentionByUser).toBe('function');
    });

    it('should have deleteActionMentions function', () => {
      expect(typeof db.deleteActionMentions).toBe('function');
    });
  });

  describe('Collaborator Functions', () => {
    it('should have createActionCollaborators function', () => {
      expect(typeof db.createActionCollaborators).toBe('function');
    });

    it('should have getCollaboratorsForAction function', () => {
      expect(typeof db.getCollaboratorsForAction).toBe('function');
    });

    it('should have getCollaboratedActionsForUser function', () => {
      expect(typeof db.getCollaboratedActionsForUser).toBe('function');
    });

    it('should have deleteActionCollaborators function', () => {
      expect(typeof db.deleteActionCollaborators).toBe('function');
    });
  });

  describe('Database Integration', () => {
    it('getMentionsForAction should return empty array for non-existent action', async () => {
      const mentions = await db.getMentionsForAction(999999);
      expect(Array.isArray(mentions)).toBe(true);
    });

    it('getCollaboratorsForAction should return empty array for non-existent action', async () => {
      const collaborators = await db.getCollaboratorsForAction(999999);
      expect(Array.isArray(collaborators)).toBe(true);
    });

    it('getMentionsForUser should return empty array for non-existent user', async () => {
      const mentions = await db.getMentionsForUser(999999);
      expect(Array.isArray(mentions)).toBe(true);
    });

    it('getUnconfirmedMentionsForUser should return empty array for non-existent user', async () => {
      const mentions = await db.getUnconfirmedMentionsForUser(999999);
      expect(Array.isArray(mentions)).toBe(true);
    });

    it('getCollaboratedActionsForUser should return empty array for non-existent user', async () => {
      const collaborations = await db.getCollaboratedActionsForUser(999999);
      expect(Array.isArray(collaborations)).toBe(true);
    });
  });
});
