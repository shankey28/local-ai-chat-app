// Storage Manager Module
const STORAGE_KEY = 'local-chat-messages';
const STORAGE_VERSION = '1.0';

/**
 * Generate a UUID v4
 * @returns {string} UUID string
 */
export function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

/**
 * Validate storage data structure
 * @param {any} data - Data to validate
 * @param {boolean} strictTimestamp - If true, validates timestamps strictly (default: true)
 * @returns {boolean} True if valid, false otherwise
 */
export function validateStorageData(data, strictTimestamp = true) {
    if (!data || typeof data !== 'object') {
        return false;
    }
    
    if (!Array.isArray(data.messages)) {
        return false;
    }
    
    // Validate each message
    for (const message of data.messages) {
        if (!message || typeof message !== 'object') {
            return false;
        }
        
        // Check required fields
        if (typeof message.id !== 'string' || !message.id) {
            return false;
        }
        
        if (typeof message.text !== 'string' || !message.text) {
            return false;
        }
        
        if (message.sender !== 'user' && message.sender !== 'assistant') {
            return false;
        }
        
        // Basic timestamp check - must be a positive number
        if (typeof message.timestamp !== 'number' || message.timestamp <= 0) {
            return false;
        }
        
        // Strict timestamp validation if requested
        if (strictTimestamp && !validateTimestamp(message.timestamp)) {
            return false;
        }
        
        // Model is optional for user messages, required for assistant
        if (message.sender === 'assistant' && typeof message.model !== 'string') {
            return false;
        }
    }
    
    return true;
}

/**
 * Get all messages from localStorage
 * @param {boolean} strictValidation - If true, validates timestamps strictly (default: false)
 * @returns {Array} Array of message objects
 */
export function getMessages(strictValidation = false) {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        
        if (!stored) {
            return [];
        }
        
        const data = JSON.parse(stored);
        
        if (!validateStorageData(data, strictValidation)) {
            console.warn('Invalid storage data, returning empty array');
            return [];
        }
        
        return data.messages;
    } catch (error) {
        console.error('Error reading from localStorage:', error);
        return [];
    }
}

/**
 * Add a message to localStorage
 * @param {Object} message - Message object to add
 * @param {string} message.text - Message text
 * @param {string} message.sender - 'user' or 'assistant'
 * @param {string} [message.model] - Model name (for assistant messages)
 * @returns {boolean} True if successful, false otherwise
 */
export function addMessage(message) {
    try {
        const messages = getMessages();
        
        // Create message object with all required fields
        const newMessage = {
            id: generateUUID(),
            text: message.text,
            sender: message.sender,
            timestamp: Date.now(),
            model: message.model || undefined
        };
        
        messages.push(newMessage);
        
        const data = {
            messages: messages,
            version: STORAGE_VERSION
        };
        
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        return true;
    } catch (error) {
        console.error('Error writing to localStorage:', error);
        return false;
    }
}

/**
 * Validate timestamp for a message object
 * @param {number} timestamp - Timestamp to validate
 * @returns {boolean} True if valid, false otherwise
 */
export function validateTimestamp(timestamp) {
    // Check if timestamp is a number
    if (typeof timestamp !== 'number') {
        return false;
    }
    
    // Check if timestamp is positive
    if (timestamp <= 0) {
        return false;
    }
    
    // Check if timestamp is not in the future (with 1 minute tolerance for clock skew)
    const now = Date.now();
    const oneMinute = 60 * 1000;
    if (timestamp > now + oneMinute) {
        return false;
    }
    
    // Check if timestamp is reasonable (not before year 2000)
    const year2000 = new Date('2000-01-01').getTime();
    if (timestamp < year2000) {
        return false;
    }
    
    return true;
}

/**
 * Clean old messages from localStorage
 * @param {number} daysToKeep - Number of days to keep messages (default: 30)
 * @returns {number} Number of messages removed
 */
export function cleanOldMessages(daysToKeep = 30) {
    try {
        // Use non-strict validation to access messages with invalid timestamps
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
        
        // Filter out messages older than the cutoff
        const filteredMessages = messages.filter(message => {
            // Validate timestamp before comparing
            if (!validateTimestamp(message.timestamp)) {
                return false; // Remove messages with invalid timestamps
            }
            return message.timestamp >= cutoffTime;
        });
        
        const removedCount = messages.length - filteredMessages.length;
        
        // Only update storage if we removed messages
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

/**
 * Get messages filtered by date range
 * @param {number} daysToLoad - Number of days to load messages from (default: 30)
 * @returns {Array} Array of message objects within the date range
 */
export function getMessagesWithDateFilter(daysToLoad = 30) {
    try {
        // Use non-strict validation to access messages with invalid timestamps
        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) {
            return [];
        }
        
        const data = JSON.parse(stored);
        if (!data || !Array.isArray(data.messages)) {
            return [];
        }
        
        const allMessages = data.messages;
        const now = Date.now();
        const cutoffTime = now - (daysToLoad * 24 * 60 * 60 * 1000);
        
        // Filter messages within the date range
        return allMessages.filter(message => {
            // Validate timestamp
            if (!validateTimestamp(message.timestamp)) {
                return false;
            }
            return message.timestamp >= cutoffTime;
        });
    } catch (error) {
        console.error('Error filtering messages by date:', error);
        return [];
    }
}
