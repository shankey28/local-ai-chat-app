import { describe, it, expect, beforeEach } from 'vitest';
import { generateUUID, validateStorageData, getMessages, addMessage, validateTimestamp, cleanOldMessages, getMessagesWithDateFilter } from './storage-manager.js';

describe('Storage Manager', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('generateUUID', () => {
    it('should generate a valid UUID format', () => {
      const uuid = generateUUID();
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      expect(uuidRegex.test(uuid)).toBe(true);
    });

    it('should generate unique UUIDs', () => {
      const uuid1 = generateUUID();
      const uuid2 = generateUUID();
      expect(uuid1).not.toBe(uuid2);
    });
  });

  describe('validateStorageData', () => {
    it('should return false for null or undefined', () => {
      expect(validateStorageData(null)).toBe(false);
      expect(validateStorageData(undefined)).toBe(false);
    });

    it('should return false for non-object data', () => {
      expect(validateStorageData('string')).toBe(false);
      expect(validateStorageData(123)).toBe(false);
      expect(validateStorageData([])).toBe(false);
    });

    it('should return false if messages is not an array', () => {
      expect(validateStorageData({ messages: 'not an array' })).toBe(false);
      expect(validateStorageData({ messages: {} })).toBe(false);
    });

    it('should return true for valid empty messages array', () => {
      expect(validateStorageData({ messages: [] })).toBe(true);
    });

    it('should return true for valid user message', () => {
      const data = {
        messages: [{
          id: 'test-id',
          text: 'Hello',
          sender: 'user',
          timestamp: Date.now()
        }]
      };
      expect(validateStorageData(data)).toBe(true);
    });

    it('should return true for valid assistant message with model', () => {
      const data = {
        messages: [{
          id: 'test-id',
          text: 'Hello',
          sender: 'assistant',
          timestamp: Date.now(),
          model: 'llama3.2:3b'
        }]
      };
      expect(validateStorageData(data)).toBe(true);
    });

    it('should return false for assistant message without model', () => {
      const data = {
        messages: [{
          id: 'test-id',
          text: 'Hello',
          sender: 'assistant',
          timestamp: 1234567890
        }]
      };
      expect(validateStorageData(data)).toBe(false);
    });

    it('should return false for message with invalid sender', () => {
      const data = {
        messages: [{
          id: 'test-id',
          text: 'Hello',
          sender: 'invalid',
          timestamp: 1234567890
        }]
      };
      expect(validateStorageData(data)).toBe(false);
    });

    it('should return false for message with missing required fields', () => {
      expect(validateStorageData({ messages: [{ text: 'Hello' }] })).toBe(false);
      expect(validateStorageData({ messages: [{ id: 'test', sender: 'user' }] })).toBe(false);
    });

    it('should return false for message with invalid timestamp', () => {
      const data = {
        messages: [{
          id: 'test-id',
          text: 'Hello',
          sender: 'user',
          timestamp: 0
        }]
      };
      expect(validateStorageData(data)).toBe(false);
    });
  });

  describe('getMessages', () => {
    it('should return empty array when localStorage is empty', () => {
      const messages = getMessages();
      expect(messages).toEqual([]);
    });

    it('should return messages from localStorage', () => {
      const testData = {
        messages: [{
          id: 'test-id',
          text: 'Hello',
          sender: 'user',
          timestamp: Date.now()
        }],
        version: '1.0'
      };
      localStorage.setItem('local-chat-messages', JSON.stringify(testData));
      
      const messages = getMessages();
      expect(messages).toEqual(testData.messages);
    });

    it('should return empty array for invalid data', () => {
      localStorage.setItem('local-chat-messages', 'invalid json');
      const messages = getMessages();
      expect(messages).toEqual([]);
    });

    it('should return empty array for data that fails validation', () => {
      const invalidData = {
        messages: [{ invalid: 'structure' }]
      };
      localStorage.setItem('local-chat-messages', JSON.stringify(invalidData));
      
      const messages = getMessages();
      expect(messages).toEqual([]);
    });
  });

  describe('addMessage', () => {
    it('should add a user message to localStorage', () => {
      const result = addMessage({
        text: 'Hello',
        sender: 'user'
      });
      
      expect(result).toBe(true);
      
      const messages = getMessages();
      expect(messages).toHaveLength(1);
      expect(messages[0].text).toBe('Hello');
      expect(messages[0].sender).toBe('user');
      expect(messages[0].id).toBeDefined();
      expect(messages[0].timestamp).toBeGreaterThan(0);
    });

    it('should add an assistant message with model to localStorage', () => {
      const result = addMessage({
        text: 'Hi there',
        sender: 'assistant',
        model: 'llama3.2:3b'
      });
      
      expect(result).toBe(true);
      
      const messages = getMessages();
      expect(messages).toHaveLength(1);
      expect(messages[0].text).toBe('Hi there');
      expect(messages[0].sender).toBe('assistant');
      expect(messages[0].model).toBe('llama3.2:3b');
    });

    it('should append messages to existing messages', () => {
      addMessage({ text: 'First', sender: 'user' });
      addMessage({ text: 'Second', sender: 'user' });
      
      const messages = getMessages();
      expect(messages).toHaveLength(2);
      expect(messages[0].text).toBe('First');
      expect(messages[1].text).toBe('Second');
    });

    it('should generate unique IDs for each message', () => {
      addMessage({ text: 'First', sender: 'user' });
      addMessage({ text: 'Second', sender: 'user' });
      
      const messages = getMessages();
      expect(messages[0].id).not.toBe(messages[1].id);
    });

    it('should add timestamps to messages', () => {
      const before = Date.now();
      addMessage({ text: 'Test', sender: 'user' });
      const after = Date.now();
      
      const messages = getMessages();
      expect(messages[0].timestamp).toBeGreaterThanOrEqual(before);
      expect(messages[0].timestamp).toBeLessThanOrEqual(after);
    });
  });
});

  describe('validateTimestamp', () => {
    it('should return false for non-number values', () => {
      expect(validateTimestamp('string')).toBe(false);
      expect(validateTimestamp(null)).toBe(false);
      expect(validateTimestamp(undefined)).toBe(false);
      expect(validateTimestamp({})).toBe(false);
    });

    it('should return false for zero or negative timestamps', () => {
      expect(validateTimestamp(0)).toBe(false);
      expect(validateTimestamp(-1)).toBe(false);
      expect(validateTimestamp(-1000)).toBe(false);
    });

    it('should return false for timestamps before year 2000', () => {
      const before2000 = new Date('1999-12-31').getTime();
      expect(validateTimestamp(before2000)).toBe(false);
    });

    it('should return false for timestamps in the future', () => {
      const futureTime = Date.now() + (2 * 60 * 1000); // 2 minutes in future
      expect(validateTimestamp(futureTime)).toBe(false);
    });

    it('should return true for valid current timestamp', () => {
      const now = Date.now();
      expect(validateTimestamp(now)).toBe(true);
    });

    it('should return true for valid past timestamp', () => {
      const pastTime = Date.now() - (10 * 24 * 60 * 60 * 1000); // 10 days ago
      expect(validateTimestamp(pastTime)).toBe(true);
    });

    it('should allow small clock skew (within 1 minute)', () => {
      const slightlyFuture = Date.now() + (30 * 1000); // 30 seconds in future
      expect(validateTimestamp(slightlyFuture)).toBe(true);
    });
  });

  describe('cleanOldMessages', () => {
    it('should remove messages older than 30 days by default', () => {
      const now = Date.now();
      const thirtyOneDaysAgo = now - (31 * 24 * 60 * 60 * 1000);
      const twentyDaysAgo = now - (20 * 24 * 60 * 60 * 1000);
      
      // Manually add messages with specific timestamps
      const data = {
        messages: [
          { id: '1', text: 'Old', sender: 'user', timestamp: thirtyOneDaysAgo },
          { id: '2', text: 'Recent', sender: 'user', timestamp: twentyDaysAgo }
        ],
        version: '1.0'
      };
      localStorage.setItem('local-chat-messages', JSON.stringify(data));
      
      const removedCount = cleanOldMessages();
      
      expect(removedCount).toBe(1);
      const messages = getMessages();
      expect(messages).toHaveLength(1);
      expect(messages[0].text).toBe('Recent');
    });

    it('should accept custom days to keep parameter', () => {
      const now = Date.now();
      const sixDaysAgo = now - (6 * 24 * 60 * 60 * 1000);
      const fourDaysAgo = now - (4 * 24 * 60 * 60 * 1000);
      
      const data = {
        messages: [
          { id: '1', text: 'Old', sender: 'user', timestamp: sixDaysAgo },
          { id: '2', text: 'Recent', sender: 'user', timestamp: fourDaysAgo }
        ],
        version: '1.0'
      };
      localStorage.setItem('local-chat-messages', JSON.stringify(data));
      
      const removedCount = cleanOldMessages(5);
      
      expect(removedCount).toBe(1);
      const messages = getMessages();
      expect(messages).toHaveLength(1);
      expect(messages[0].text).toBe('Recent');
    });

    it('should return 0 when no messages are removed', () => {
      addMessage({ text: 'Recent', sender: 'user' });
      
      const removedCount = cleanOldMessages();
      
      expect(removedCount).toBe(0);
      expect(getMessages()).toHaveLength(1);
    });

    it('should remove messages with invalid timestamps', () => {
      const data = {
        messages: [
          { id: '1', text: 'Invalid', sender: 'user', timestamp: -1 },
          { id: '2', text: 'Valid', sender: 'user', timestamp: Date.now() }
        ],
        version: '1.0'
      };
      localStorage.setItem('local-chat-messages', JSON.stringify(data));
      
      const removedCount = cleanOldMessages();
      
      expect(removedCount).toBe(1);
      const messages = getMessages();
      expect(messages).toHaveLength(1);
      expect(messages[0].text).toBe('Valid');
    });

    it('should handle empty message list', () => {
      const removedCount = cleanOldMessages();
      expect(removedCount).toBe(0);
    });
  });

  describe('getMessagesWithDateFilter', () => {
    it('should return only messages from the last 30 days by default', () => {
      const now = Date.now();
      const thirtyOneDaysAgo = now - (31 * 24 * 60 * 60 * 1000);
      const twentyDaysAgo = now - (20 * 24 * 60 * 60 * 1000);
      
      const data = {
        messages: [
          { id: '1', text: 'Old', sender: 'user', timestamp: thirtyOneDaysAgo },
          { id: '2', text: 'Recent', sender: 'user', timestamp: twentyDaysAgo }
        ],
        version: '1.0'
      };
      localStorage.setItem('local-chat-messages', JSON.stringify(data));
      
      const messages = getMessagesWithDateFilter();
      
      expect(messages).toHaveLength(1);
      expect(messages[0].text).toBe('Recent');
    });

    it('should accept custom days to load parameter', () => {
      const now = Date.now();
      const sixDaysAgo = now - (6 * 24 * 60 * 60 * 1000);
      const fourDaysAgo = now - (4 * 24 * 60 * 60 * 1000);
      
      const data = {
        messages: [
          { id: '1', text: 'Old', sender: 'user', timestamp: sixDaysAgo },
          { id: '2', text: 'Recent', sender: 'user', timestamp: fourDaysAgo }
        ],
        version: '1.0'
      };
      localStorage.setItem('local-chat-messages', JSON.stringify(data));
      
      const messages = getMessagesWithDateFilter(5);
      
      expect(messages).toHaveLength(1);
      expect(messages[0].text).toBe('Recent');
    });

    it('should filter out messages with invalid timestamps', () => {
      const data = {
        messages: [
          { id: '1', text: 'Invalid', sender: 'user', timestamp: -1 },
          { id: '2', text: 'Valid', sender: 'user', timestamp: Date.now() }
        ],
        version: '1.0'
      };
      localStorage.setItem('local-chat-messages', JSON.stringify(data));
      
      const messages = getMessagesWithDateFilter();
      
      expect(messages).toHaveLength(1);
      expect(messages[0].text).toBe('Valid');
    });

    it('should return empty array when no messages match filter', () => {
      const now = Date.now();
      const fortyDaysAgo = now - (40 * 24 * 60 * 60 * 1000);
      
      const data = {
        messages: [
          { id: '1', text: 'Very old', sender: 'user', timestamp: fortyDaysAgo }
        ],
        version: '1.0'
      };
      localStorage.setItem('local-chat-messages', JSON.stringify(data));
      
      const messages = getMessagesWithDateFilter();
      
      expect(messages).toHaveLength(0);
    });

    it('should return empty array when localStorage is empty', () => {
      const messages = getMessagesWithDateFilter();
      expect(messages).toEqual([]);
    });
  });
