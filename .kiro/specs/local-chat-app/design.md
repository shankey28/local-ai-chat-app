# Design Document

## Overview

The Local Chat Application is a single-page web application that provides a ChatGPT-like interface for interacting with locally-running Large Language Models via Ollama. The system consists of a static HTML/CSS/JavaScript frontend that communicates with the Ollama API running on localhost. All data is stored locally using browser localStorage, and no external network connections are required after initial setup.

The application is designed to be lightweight, requiring no backend server or build process. Users can simply open the HTML file in a browser while Ollama is running to start chatting with their local LLM.

## Architecture

### System Components

```
┌─────────────────────────────────────────┐
│         Browser (Chat Interface)        │
│  ┌───────────────────────────────────┐  │
│  │   HTML/CSS/JavaScript Frontend    │  │
│  │  - Message UI                     │  │
│  │  - Input handling                 │  │
│  │  - History management             │  │
│  └───────────────┬───────────────────┘  │
│                  │ HTTP (localhost)      │
│                  │                       │
└──────────────────┼───────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────┐
│      Ollama Service (Local Runtime)     │
│  - LLM execution                        │
│  - API endpoint (port 11434)            │
│  - Model management                     │
└─────────────────────────────────────────┘
```

### Communication Flow

1. User types message in Chat Interface
2. JavaScript sends HTTP POST to `http://localhost:11434/api/generate`
3. Ollama processes the message using the loaded LLM
4. Response is returned to Chat Interface
5. Message and response are displayed and saved to localStorage

### Technology Stack

- **Frontend**: Pure HTML5, CSS3, JavaScript (ES6+)
- **LLM Runtime**: Ollama
- **Storage**: Browser localStorage API
- **Communication**: Fetch API for HTTP requests

## Components and Interfaces

### 1. Chat Interface (Frontend)

The main user interface component responsible for rendering messages, handling user input, and managing the conversation flow.

**Key Functions:**
- `sendMessage()`: Handles message submission and API communication
- `addMessage(text, sender, className)`: Adds a message to the conversation display
- `loadHistory()`: Retrieves and displays stored conversation history
- `saveMessage(message)`: Persists a message to localStorage
- `cleanOldMessages()`: Removes messages older than 30 days

**State Management:**
- Current conversation stored in DOM
- Historical conversations stored in localStorage
- UI state (loading, disabled buttons) managed via DOM manipulation

### 2. Storage Manager

Handles all localStorage operations for persisting conversation history.

**Data Structure:**
```javascript
{
  messages: [
    {
      id: "uuid",
      text: "message content",
      sender: "user" | "assistant",
      timestamp: 1234567890,
      model: "llama3.2:3b"
    }
  ]
}
```

**Key Functions:**
- `getMessages()`: Retrieves all messages from localStorage
- `addMessage(message)`: Adds a new message to storage
- `cleanOldMessages(daysToKeep)`: Removes messages older than specified days
- `validateStorageData(data)`: Validates structure of stored data

### 3. Ollama API Client

Manages communication with the Ollama service.

**API Endpoint:**
- URL: `http://localhost:11434/api/generate`
- Method: POST
- Content-Type: application/json

**Request Format:**
```javascript
{
  model: "llama3.2:3b",
  prompt: "user message",
  stream: false
}
```

**Response Format:**
```javascript
{
  model: "llama3.2:3b",
  response: "assistant response",
  done: true
}
```

**Error Handling:**
- Network errors (Ollama not running)
- HTTP errors (4xx, 5xx)
- Timeout handling
- Invalid response format

## Data Models

### Message

Represents a single message in the conversation.

```javascript
{
  id: string,           // Unique identifier (UUID)
  text: string,         // Message content
  sender: string,       // "user" or "assistant"
  timestamp: number,    // Unix timestamp in milliseconds
  model: string         // LLM model used (for assistant messages)
}
```

**Validation Rules:**
- `id`: Must be a valid UUID v4
- `text`: Non-empty string, max 10,000 characters
- `sender`: Must be "user" or "assistant"
- `timestamp`: Valid Unix timestamp
- `model`: Optional for user messages, required for assistant messages

### ConversationHistory

Container for all stored messages.

```javascript
{
  messages: Message[],  // Array of message objects
  version: string       // Schema version for future compatibility
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*


### Property 1: Message submission and display

*For any* valid non-empty message, when a user submits it, the message should appear in the conversation history with the correct sender type.

**Validates: Requirements 1.1**

### Property 2: Empty message rejection

*For any* string composed entirely of whitespace characters, attempting to submit it should be prevented and the conversation state should remain unchanged.

**Validates: Requirements 1.3**

### Property 3: Loading indicator presence

*For any* message being processed, a loading indicator should be visible in the UI until the response is received or an error occurs.

**Validates: Requirements 1.4**

### Property 4: Localhost-only communication

*For any* API request made by the Chat Interface, the request URL should use localhost as the hostname.

**Validates: Requirements 2.1, 2.2, 2.3**

### Property 5: Error message display on API failure

*For any* network error when communicating with the Local Runtime, an error message should be displayed in the conversation with distinct styling.

**Validates: Requirements 3.3, 5.2, 5.3**

### Property 6: Loading indicator cleanup on error

*For any* error that occurs during message processing, all loading indicators should be removed from the UI.

**Validates: Requirements 5.4**

### Property 7: Message sender visual distinction

*For any* displayed message, user messages and assistant messages should have different CSS classes applied to visually distinguish them.

**Validates: Requirements 4.1**

### Property 8: Auto-scroll to latest message

*For any* new message added to the conversation, the chat container should automatically scroll to show the most recent message.

**Validates: Requirements 4.2**

### Property 9: Message persistence

*For any* message sent or received, the message should be immediately persisted to localStorage with a valid timestamp.

**Validates: Requirements 7.1**

### Property 10: History loading with date filtering

*For any* set of messages in localStorage, when the Chat Interface loads, only messages from the previous 30 days should be displayed.

**Validates: Requirements 7.2**

### Property 11: Old message cleanup

*For any* message with a timestamp older than 30 days, the cleanup function should remove it from localStorage.

**Validates: Requirements 7.3**

### Property 12: Chronological message ordering

*For any* set of messages displayed in the conversation history, they should appear in chronological order based on their timestamps.

**Validates: Requirements 7.4**

### Property 13: Storage data validation

*For any* data retrieved from localStorage, the system should validate its structure before attempting to display it, handling invalid data gracefully.

**Validates: Requirements 7.5**

## Error Handling

### Error Categories

1. **Network Errors**
   - Ollama service not running
   - Connection timeout
   - Network unavailable

2. **API Errors**
   - Invalid response format
   - HTTP error codes (4xx, 5xx)
   - Model not found

3. **Storage Errors**
   - localStorage quota exceeded
   - Corrupted data in localStorage
   - localStorage unavailable (private browsing)

4. **Validation Errors**
   - Invalid message format
   - Empty or whitespace-only input
   - Invalid timestamp data

### Error Handling Strategy

**Network Errors:**
- Display user-friendly error message in conversation
- Provide actionable instructions (e.g., "Start Ollama with: ollama serve")
- Remove loading indicators
- Keep input field enabled for retry

**API Errors:**
- Log error details to console for debugging
- Display generic error message to user
- Preserve user's input for easy retry
- Suggest checking Ollama status

**Storage Errors:**
- Gracefully degrade to session-only mode
- Warn user that history won't persist
- Continue allowing chat functionality
- Log error for debugging

**Validation Errors:**
- Prevent invalid operations silently
- Maintain current state
- Provide visual feedback (e.g., disabled button)
- No error messages for expected validation (empty input)

### Error Recovery

- All errors should be recoverable without page reload
- User input should be preserved when possible
- System should return to ready state after error display
- No errors should leave the UI in an inconsistent state

## Testing Strategy

### Unit Testing

The application will use a lightweight testing approach with manual testing for UI interactions and automated tests for core logic functions.

**Unit Test Coverage:**
- Storage manager functions (save, load, clean, validate)
- Message validation logic
- Date/time calculations for 30-day filtering
- Data structure validation
- Error handling paths

**Testing Framework:**
- Jest or Vitest for JavaScript unit tests
- Tests co-located with source in `.test.js` files

### Property-Based Testing

Property-based testing will verify universal properties across many randomly generated inputs using fast-check library.

**Configuration:**
- Minimum 100 iterations per property test
- Each property test tagged with: `Feature: local-chat-app, Property {number}: {property_text}`
- Each correctness property implemented as a single property-based test

**Property Test Coverage:**
- Message submission with random valid inputs (Property 1)
- Whitespace rejection with random whitespace strings (Property 2)
- URL validation for localhost-only (Property 4)
- Message persistence with random messages (Property 9)
- Date filtering with random timestamps (Property 10, 11)
- Chronological ordering with random message sets (Property 12)
- Storage validation with random data structures (Property 13)

**Test Generators:**
- Random valid messages (1-1000 characters)
- Random whitespace strings (spaces, tabs, newlines)
- Random timestamps (past 60 days)
- Random message arrays (0-100 messages)
- Random malformed storage data

### Integration Testing

Manual integration testing will verify:
- End-to-end message flow with real Ollama instance
- Browser localStorage persistence across sessions
- UI responsiveness and visual feedback
- Error scenarios (Ollama not running, network issues)
- Cross-browser compatibility (Chrome, Firefox, Safari)

### Testing Tools

- **Unit Tests**: Jest or Vitest
- **Property-Based Tests**: fast-check
- **Manual Testing**: Browser developer tools
- **API Testing**: Ollama running locally with test models

## Performance Considerations

### Response Time
- Target: Display user message immediately (<100ms)
- LLM response time depends on model size and hardware (3-15 seconds expected)
- Loading indicator provides feedback during processing

### Storage Limits
- localStorage typically limited to 5-10MB per domain
- Estimated capacity: ~10,000 messages before hitting limits
- 30-day retention prevents unbounded growth
- Cleanup runs on each page load

### Memory Usage
- Minimal JavaScript memory footprint
- DOM elements created dynamically as needed
- No memory leaks from event listeners
- Conversation history loaded once on startup

### Optimization Strategies
- Lazy load old messages if history is very large
- Debounce cleanup operations
- Use efficient DOM manipulation
- Minimize reflows and repaints

## Security Considerations

### Data Privacy
- All data stays on user's machine
- No external network calls
- No telemetry or analytics
- No cookies or tracking

### Input Sanitization
- Escape HTML in user messages to prevent XSS
- Validate all data from localStorage
- Limit message length to prevent DoS
- Sanitize error messages before display

### API Security
- Localhost-only communication
- No authentication required (local trust model)
- No sensitive data transmitted
- CORS not applicable (same-origin)

## Deployment

### Distribution
- Single HTML file with embedded CSS and JavaScript
- No build process required
- No dependencies to install
- Works offline after initial download

### Installation
1. User downloads HTML file
2. User installs Ollama separately
3. User downloads desired LLM model
4. User opens HTML file in browser

### Updates
- Users download new HTML file version
- localStorage schema versioning for compatibility
- Graceful handling of old data formats

## Future Enhancements

Potential features for future iterations:
- Multiple conversation threads
- Export/import conversation history
- Markdown rendering for code blocks
- Model selection UI
- Conversation search
- Dark mode theme
- Streaming responses for faster perceived performance
- Voice input/output
