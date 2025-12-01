/**
 * Integration tests for complete chat flow
 * Tests that all components work together end-to-end
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import fs from 'fs';
import path from 'path';

describe('Complete Chat Flow Integration', () => {
    let dom;
    let window;
    let document;
    let localStorage;

    beforeEach(() => {
        // Load the HTML file
        const html = fs.readFileSync(path.resolve(__dirname, 'local-chat.html'), 'utf8');
        
        // Create a new JSDOM instance
        dom = new JSDOM(html, {
            url: 'http://localhost',
            runScripts: 'dangerously',
            resources: 'usable'
        });
        
        window = dom.window;
        document = window.document;
        localStorage = window.localStorage;
        
        // Clear localStorage before each test
        localStorage.clear();
        
        // Mock fetch for API calls
        window.fetch = vi.fn();
    });

    it('should integrate message submission with API client and storage', async () => {
        // Wait for DOM to be ready
        await new Promise(resolve => {
            if (document.readyState === 'complete') {
                resolve();
            } else {
                window.addEventListener('DOMContentLoaded', resolve);
            }
        });

        const userInput = document.getElementById('userInput');
        const sendBtn = document.getElementById('sendBtn');
        const chatContainer = document.getElementById('chatContainer');

        // Mock successful API response
        window.fetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                model: 'llama3.2:3b',
                response: 'Hello! How can I help you?',
                done: true
            })
        });

        // Simulate user input
        userInput.value = 'Hello';
        
        // Trigger sendMessage
        await window.sendMessage();

        // Verify API was called with correct parameters
        expect(window.fetch).toHaveBeenCalledWith(
            'http://localhost:11434/api/generate',
            expect.objectContaining({
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    model: 'llama3.2:3b',
                    prompt: 'Hello',
                    stream: false
                })
            })
        );

        // Verify messages are displayed in DOM
        const messages = chatContainer.querySelectorAll('.message');
        expect(messages.length).toBeGreaterThanOrEqual(2); // User + Assistant messages

        // Verify messages are saved to localStorage
        const stored = JSON.parse(localStorage.getItem('local-chat-messages'));
        expect(stored).toBeTruthy();
        expect(stored.messages).toHaveLength(2);
        expect(stored.messages[0].text).toBe('Hello');
        expect(stored.messages[0].sender).toBe('user');
        expect(stored.messages[1].text).toBe('Hello! How can I help you?');
        expect(stored.messages[1].sender).toBe('assistant');
    });

    it('should handle API errors and preserve user input', async () => {
        await new Promise(resolve => {
            if (document.readyState === 'complete') {
                resolve();
            } else {
                window.addEventListener('DOMContentLoaded', resolve);
            }
        });

        const userInput = document.getElementById('userInput');
        const chatContainer = document.getElementById('chatContainer');

        // Mock API error
        window.fetch.mockRejectedValueOnce(new Error('fetch failed'));

        // Simulate user input
        userInput.value = 'Test message';
        
        // Trigger sendMessage
        await window.sendMessage();

        // Verify error message is displayed
        const errorMessages = chatContainer.querySelectorAll('.error');
        expect(errorMessages.length).toBeGreaterThan(0);

        // Verify user input is preserved for retry
        expect(userInput.value).toBe('Test message');
    });

    it('should load history on page load', async () => {
        // Pre-populate localStorage with messages
        const testMessages = {
            messages: [
                {
                    id: 'test-1',
                    text: 'Previous message',
                    sender: 'user',
                    timestamp: Date.now() - 1000,
                    model: undefined
                },
                {
                    id: 'test-2',
                    text: 'Previous response',
                    sender: 'assistant',
                    timestamp: Date.now(),
                    model: 'llama3.2:3b'
                }
            ],
            version: '1.0'
        };
        localStorage.setItem('local-chat-messages', JSON.stringify(testMessages));

        // Trigger DOMContentLoaded
        window.dispatchEvent(new window.Event('DOMContentLoaded'));

        // Wait a bit for loadHistory to execute
        await new Promise(resolve => setTimeout(resolve, 100));

        const chatContainer = document.getElementById('chatContainer');
        const messages = chatContainer.querySelectorAll('.message');

        // Verify messages are loaded and displayed
        expect(messages.length).toBeGreaterThanOrEqual(2);
    });
});
