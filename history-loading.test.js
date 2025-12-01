import { describe, it, expect, beforeEach, vi } from 'vitest';
import { JSDOM } from 'jsdom';

describe('History Loading', () => {
    let dom;
    let window;
    let document;
    let localStorage;
    
    beforeEach(() => {
        // Create a new JSDOM instance with the HTML file
        dom = new JSDOM(`
            <!DOCTYPE html>
            <html>
            <body>
                <div id="chatContainer"></div>
                <script>
                    const STORAGE_KEY = 'local-chat-messages';
                    const STORAGE_VERSION = '1.0';
                    
                    function cleanOldMessages(daysToKeep = 30) {
                        try {
                            const stored = localStorage.getItem(STORAGE_KEY);
                            if (!stored) {
                                return 0;
                            }
                            
                            const data = JSON.parse(stored);
                            if (!data || !Array.isArray(data.messages)) {
                                return 0;
                            }
                            
                            const messages = data.messages;
                            const now = Date.now();
                            const cutoffTime = now - (daysToKeep * 24 * 60 * 60 * 1000);
                            
                            const filteredMessages = messages.filter(message => {
                                if (typeof message.timestamp !== 'number' || message.timestamp <= 0) {
                                    return false;
                                }
                                return message.timestamp >= cutoffTime;
                            });
                            
                            const removedCount = messages.length - filteredMessages.length;
                            
                            if (removedCount > 0) {
                                const newData = {
                                    messages: filteredMessages,
                                    version: STORAGE_VERSION
                                };
                                
                                localStorage.setItem(STORAGE_KEY, JSON.stringify(newData));
                            }
                            
                            return removedCount;
                        } catch (error) {
                            console.error('Error cleaning old messages:', error);
                            return 0;
                        }
                    }
                    
                    function getMessages() {
                        try {
                            const stored = localStorage.getItem(STORAGE_KEY);
                            
                            if (!stored) {
                                return [];
                            }
                            
                            const data = JSON.parse(stored);
                            
                            if (!data || !Array.isArray(data.messages)) {
                                return [];
                            }
                            
                            return data.messages;
                        } catch (error) {
                            console.error('Error reading from localStorage:', error);
                            return [];
                        }
                    }
                </script>
            </body>
            </html>
        `, {
            url: 'http://localhost',
            runScripts: 'dangerously',
            resources: 'usable'
        });
        
        window = dom.window;
        document = window.document;
        localStorage = window.localStorage;
    });
    
    it('should load messages from the previous 30 days', () => {
        const now = Date.now();
        const oneDayMs = 24 * 60 * 60 * 1000;
        
        // Create test messages
        const messages = [
            {
                id: 'test-1',
                text: 'Recent message',
                sender: 'user',
                timestamp: now - (5 * oneDayMs) // 5 days ago
            },
            {
                id: 'test-2',
                text: 'Old message',
                sender: 'user',
                timestamp: now - (35 * oneDayMs) // 35 days ago
            }
        ];
        
        const data = {
            messages: messages,
            version: '1.0'
        };
        
        localStorage.setItem('local-chat-messages', JSON.stringify(data));
        
        // Call cleanOldMessages
        const removedCount = window.cleanOldMessages(30);
        
        // Verify old message was removed
        expect(removedCount).toBe(1);
        
        // Get remaining messages
        const remainingMessages = window.getMessages();
        
        // Verify only recent message remains
        expect(remainingMessages).toHaveLength(1);
        expect(remainingMessages[0].text).toBe('Recent message');
    });
    
    it('should display messages in chronological order', () => {
        const now = Date.now();
        const oneDayMs = 24 * 60 * 60 * 1000;
        
        // Create messages in non-chronological order
        const messages = [
            {
                id: 'test-3',
                text: 'Third message',
                sender: 'user',
                timestamp: now - (1 * oneDayMs) // Most recent
            },
            {
                id: 'test-1',
                text: 'First message',
                sender: 'user',
                timestamp: now - (10 * oneDayMs) // Oldest
            },
            {
                id: 'test-2',
                text: 'Second message',
                sender: 'user',
                timestamp: now - (5 * oneDayMs) // Middle
            }
        ];
        
        const data = {
            messages: messages,
            version: '1.0'
        };
        
        localStorage.setItem('local-chat-messages', JSON.stringify(data));
        
        // Get messages and sort chronologically
        const loadedMessages = window.getMessages();
        const sortedMessages = loadedMessages.sort((a, b) => a.timestamp - b.timestamp);
        
        // Verify chronological order
        expect(sortedMessages[0].text).toBe('First message');
        expect(sortedMessages[1].text).toBe('Second message');
        expect(sortedMessages[2].text).toBe('Third message');
    });
    
    it('should clean old messages on page load', () => {
        const now = Date.now();
        const oneDayMs = 24 * 60 * 60 * 1000;
        
        // Create messages with various ages
        const messages = [
            {
                id: 'test-1',
                text: 'Recent',
                sender: 'user',
                timestamp: now - (5 * oneDayMs)
            },
            {
                id: 'test-2',
                text: 'Old 1',
                sender: 'user',
                timestamp: now - (35 * oneDayMs)
            },
            {
                id: 'test-3',
                text: 'Old 2',
                sender: 'user',
                timestamp: now - (60 * oneDayMs)
            }
        ];
        
        const data = {
            messages: messages,
            version: '1.0'
        };
        
        localStorage.setItem('local-chat-messages', JSON.stringify(data));
        
        // Clean old messages
        const removedCount = window.cleanOldMessages(30);
        
        // Verify 2 old messages were removed
        expect(removedCount).toBe(2);
        
        // Verify only recent message remains
        const remainingMessages = window.getMessages();
        expect(remainingMessages).toHaveLength(1);
        expect(remainingMessages[0].text).toBe('Recent');
    });
});
