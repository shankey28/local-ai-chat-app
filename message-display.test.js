import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { JSDOM } from 'jsdom';

describe('Message Display and Ordering', () => {
    let dom;
    let document;
    let window;
    let chatContainer;
    let escapeHtml;
    let addMessage;

    beforeEach(() => {
        // Create a DOM environment
        dom = new JSDOM(`
            <!DOCTYPE html>
            <html>
            <body>
                <div class="chat-container" id="chatContainer"></div>
            </body>
            </html>
        `, { runScripts: 'dangerously' });
        
        document = dom.window.document;
        window = dom.window;
        chatContainer = document.getElementById('chatContainer');

        // Define the functions in the test environment
        escapeHtml = (text) => {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        };

        addMessage = (text, sender, className = '') => {
            const messageDiv = document.createElement('div');
            
            // Apply CSS classes for styling
            const senderClass = sender === 'user' ? 'user-message' : 'assistant-message';
            messageDiv.className = `message ${senderClass} ${className}`.trim();
            
            // Escape HTML to prevent XSS
            messageDiv.innerHTML = escapeHtml(text);
            
            // Find the correct position to insert (chronological order)
            // For now, we append to the end since messages are added in order
            chatContainer.appendChild(messageDiv);
            
            // Auto-scroll to the latest message
            chatContainer.scrollTop = chatContainer.scrollHeight;
            
            return messageDiv;
        };
    });

    afterEach(() => {
        dom.window.close();
    });

    describe('HTML Escaping (XSS Prevention)', () => {
        it('should escape HTML tags in user messages', () => {
            const maliciousInput = '<script>alert("XSS")</script>';
            const element = addMessage(maliciousInput, 'user');
            
            // The innerHTML should contain escaped HTML
            expect(element.innerHTML).not.toContain('<script>');
            expect(element.innerHTML).toContain('&lt;script&gt;');
        });

        it('should escape HTML tags in assistant messages', () => {
            const maliciousInput = '<img src=x onerror="alert(1)">';
            const element = addMessage(maliciousInput, 'assistant');
            
            // The innerHTML should contain escaped HTML
            expect(element.innerHTML).not.toContain('<img');
            expect(element.innerHTML).toContain('&lt;img');
        });

        it('should handle special characters correctly', () => {
            const input = 'Test & "quotes" and <brackets>';
            const element = addMessage(input, 'user');
            
            // textContent escapes &, <, > but not quotes (which is still safe)
            expect(element.innerHTML).toContain('&amp;');
            expect(element.innerHTML).toContain('&lt;');
            expect(element.innerHTML).toContain('&gt;');
            // Quotes are preserved as-is when using textContent, which is safe
            expect(element.innerHTML).toContain('"quotes"');
        });
    });

    describe('CSS Classes for Visual Distinction', () => {
        it('should apply user-message class for user messages', () => {
            const element = addMessage('Hello', 'user');
            
            expect(element.classList.contains('message')).toBe(true);
            expect(element.classList.contains('user-message')).toBe(true);
            expect(element.classList.contains('assistant-message')).toBe(false);
        });

        it('should apply assistant-message class for assistant messages', () => {
            const element = addMessage('Hi there', 'assistant');
            
            expect(element.classList.contains('message')).toBe(true);
            expect(element.classList.contains('assistant-message')).toBe(true);
            expect(element.classList.contains('user-message')).toBe(false);
        });

        it('should apply additional CSS classes when provided', () => {
            const element = addMessage('Loading...', 'assistant', 'loading');
            
            expect(element.classList.contains('message')).toBe(true);
            expect(element.classList.contains('assistant-message')).toBe(true);
            expect(element.classList.contains('loading')).toBe(true);
        });
    });

    describe('Chronological Ordering', () => {
        it('should append messages in chronological order', () => {
            addMessage('First message', 'user');
            addMessage('Second message', 'assistant');
            addMessage('Third message', 'user');
            
            const messages = chatContainer.querySelectorAll('.message');
            expect(messages.length).toBe(3);
            expect(messages[0].innerHTML).toContain('First message');
            expect(messages[1].innerHTML).toContain('Second message');
            expect(messages[2].innerHTML).toContain('Third message');
        });

        it('should maintain order when adding multiple messages', () => {
            const messageTexts = ['Msg 1', 'Msg 2', 'Msg 3', 'Msg 4', 'Msg 5'];
            
            messageTexts.forEach((text, index) => {
                const sender = index % 2 === 0 ? 'user' : 'assistant';
                addMessage(text, sender);
            });
            
            const messages = chatContainer.querySelectorAll('.message');
            expect(messages.length).toBe(5);
            
            messages.forEach((msg, index) => {
                expect(msg.innerHTML).toContain(messageTexts[index]);
            });
        });
    });

    describe('DOM Manipulation', () => {
        it('should add message to the chat container', () => {
            expect(chatContainer.children.length).toBe(0);
            
            addMessage('Test message', 'user');
            
            expect(chatContainer.children.length).toBe(1);
        });

        it('should return the created message element', () => {
            const element = addMessage('Test', 'user');
            
            expect(element).toBeInstanceOf(window.HTMLDivElement);
            expect(element.parentElement).toBe(chatContainer);
        });
    });
});
