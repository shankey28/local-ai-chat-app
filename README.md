# Local ChatGPT Application

A simple ChatGPT-like application that runs 100% locally on your machine with no internet connection required after initial setup. Chat with Large Language Models (LLMs) privately and offline using Ollama.

## Features

- 100% offline operation after setup
- Private conversations stored locally
- No data sent to external servers
- Automatic 30-day conversation history
- Clean, distraction-free interface
- Works on macOS, Linux, and Windows

## Prerequisites

- A modern web browser (Chrome, Firefox, Safari, or Edge)
- At least 8GB RAM (16GB recommended for larger models)
- 5-10GB free disk space for models

## Installation

### Step 1: Install Ollama

Ollama is the local runtime that executes LLMs on your machine.

#### macOS

Using Homebrew:
```bash
brew install ollama
```

Or download the installer from [ollama.ai](https://ollama.ai)

#### Linux

```bash
curl -fsSL https://ollama.ai/install.sh | sh
```

#### Windows

Download the installer from [ollama.ai](https://ollama.ai)

### Step 2: Download an LLM Model

After installing Ollama, download a model to use. Models vary in size and capability:

#### Recommended Models

**For most users (3B-7B parameters):**
```bash
# Fast and efficient - great for most tasks
ollama pull llama3.2:3b

# Alternative: Microsoft's Phi-3
ollama pull phi3:mini

# Alternative: Mistral 7B (more capable, slower)
ollama pull mistral:7b
```

**For powerful machines (13B+ parameters):**
```bash
# More capable but requires more RAM
ollama pull llama3.2:13b

# High-quality responses
ollama pull mixtral:8x7b
```

**View all available models:**
```bash
ollama search llama
```

**List downloaded models:**
```bash
ollama list
```

### Step 3: Download the Chat Interface

Download the `local-chat.html` file from this repository to your computer. No other files are needed - it's a single, self-contained HTML file.

## Usage

### Starting the Application

1. **Start the Ollama service** in a terminal:
   ```bash
   ollama serve
   ```
   Keep this terminal window open while using the chat. You should see output like:
   ```
   Listening on 127.0.0.1:11434
   ```

2. **Open the chat interface** by double-clicking `local-chat.html` or opening it in your browser:
   ```bash
   # macOS
   open local-chat.html
   
   # Linux
   xdg-open local-chat.html
   
   # Windows
   start local-chat.html
   ```

3. **Start chatting!** Type your message in the input field and press Enter or click Send.

### Stopping the Application

1. Close the browser tab with the chat interface
2. Stop Ollama by pressing `Ctrl+C` in the terminal where it's running

### Changing Models

To use a different model, edit the `local-chat.html` file:

1. Open `local-chat.html` in a text editor
2. Find the line (around line 95):
   ```javascript
   const MODEL = 'llama3.2:3b';
   ```
3. Change it to any model you've downloaded:
   ```javascript
   const MODEL = 'mistral:7b';  // or any other model
   ```
4. Save the file and refresh your browser

## Chat History

- Conversations are automatically saved to your browser's local storage
- History is retained for 30 days
- Old messages are automatically cleaned up on page load
- History is private and never leaves your machine
- To clear history, use your browser's "Clear browsing data" feature and select "Local storage"

## Troubleshooting

### "Ollama is not running" Error

**Problem:** The chat interface shows an error that Ollama is not running.

**Solutions:**
1. Make sure you started Ollama with `ollama serve` in a terminal
2. Check that the terminal shows "Listening on 127.0.0.1:11434"
3. Verify Ollama is running:
   ```bash
   curl http://localhost:11434/api/version
   ```
   You should see version information if it's running.

### Model Not Found Error

**Problem:** Error message says the model doesn't exist.

**Solutions:**
1. Check which models you have downloaded:
   ```bash
   ollama list
   ```
2. Download the model if it's missing:
   ```bash
   ollama pull llama3.2:3b
   ```
3. Make sure the model name in `local-chat.html` matches exactly (including the tag like `:3b`)

### Slow or No Response

**Problem:** The LLM takes a very long time to respond (30+ seconds) or doesn't respond at all.

**Root Causes:**
- Model is being loaded fresh each time (not kept in memory)
- System is low on RAM and swapping to disk
- CPU is being throttled or shared with other processes
- Model is too large for your hardware

**Solutions:**

**1. Keep the model loaded in memory (Recommended)**

Pre-load the model so it stays in memory between requests:

```bash
# In a separate terminal, run this once:
ollama run llama3.2:3b

# Type /bye to exit the interactive mode, but keep the terminal open
# The model will stay loaded in memory
```

Or use the API to keep it loaded:
```bash
curl http://localhost:11434/api/generate -d '{"model": "llama3.2:3b", "keep_alive": -1}'
```

**2. Check if the model is loaded**

```bash
# See which models are currently in memory
ollama ps
```

**3. Monitor system resources**

```bash
# Check CPU and memory usage
top -o cpu

# Or use Activity Monitor on macOS
```

**4. Test Ollama performance directly**

```bash
# Time a simple request to see where the slowness is
time curl -X POST http://localhost:11434/api/generate \
  -d '{"model": "llama3.2:3b", "prompt": "Hi", "stream": false}' \
  -H "Content-Type: application/json"
```

Look at the timing breakdown in the response:
- `load_duration`: Time to load model (should be ~0 if already loaded)
- `prompt_eval_duration`: Time to process your prompt
- `eval_duration`: Time to generate response

**5. Try a smaller/faster model**

```bash
# Phi-3 is often faster on limited hardware
ollama pull phi3:mini
```

Then update `local-chat.html` to use `phi3:mini`

**6. Adjust Ollama settings**

```bash
# Increase context window (may help with performance)
OLLAMA_NUM_PARALLEL=1 ollama serve

# Or reduce GPU layers if using GPU
OLLAMA_NUM_GPU=0 ollama serve  # Force CPU only
```

**7. Check for background processes**

Close other applications, especially:
- Web browsers with many tabs
- Docker containers
- Other AI/ML tools
- Video editing software

### Browser Shows "Loading..." Forever

**Problem:** The loading indicator never disappears.

**Solutions:**
1. Check the browser console for errors (F12 → Console tab)
2. Verify Ollama is running on port 11434
3. Try refreshing the page
4. Check if your firewall is blocking localhost connections

### Chat History Not Loading

**Problem:** Previous conversations don't appear when reopening the chat.

**Solutions:**
1. Make sure you're opening the same HTML file in the same browser
2. Check if you're in private/incognito mode (history won't persist)
3. Verify browser local storage is enabled
4. Check browser storage quota hasn't been exceeded

### Port Already in Use

**Problem:** Ollama won't start because port 11434 is already in use.

**Solutions:**
1. Check if Ollama is already running:
   ```bash
   # macOS/Linux
   ps aux | grep ollama
   
   # Windows
   tasklist | findstr ollama
   ```
2. Kill the existing process or use a different port:
   ```bash
   OLLAMA_HOST=127.0.0.1:11435 ollama serve
   ```
   Then update the URL in `local-chat.html` to match.

### Out of Memory Errors

**Problem:** Ollama crashes or system becomes unresponsive.

**Solutions:**
1. Use a smaller model (3B instead of 7B or 13B)
2. Close other applications to free up RAM
3. Restart Ollama
4. Check system requirements for your chosen model

### Messages Not Sending

**Problem:** Clicking Send or pressing Enter doesn't send the message.

**Solutions:**
1. Make sure the message isn't empty or only whitespace
2. Check if the Send button is disabled (indicates processing)
3. Look for error messages in the chat
4. Verify Ollama is running and responsive

### CORS Error in Browser Console

**Problem:** Browser console shows "CORS policy" or "Cross-Origin" error when trying to send messages.

**Solutions:**

**Option 1: Use a Local Web Server (Recommended)**

The easiest way to avoid CORS issues is to serve the HTML file through a local web server instead of opening it directly:

```bash
# Using Python 3 (built into macOS/Linux)
python3 -m http.server 8000

# Using Python 2
python -m SimpleHTTPServer 8000

# Using Node.js (if installed)
npx http-server -p 8000

# Using PHP (if installed)
php -S localhost:8000
```

Then open `http://localhost:8000/local-chat.html` in your browser.

**Option 2: Configure Ollama CORS Settings**

Set Ollama to allow CORS from file:// protocol:

```bash
# macOS/Linux - set environment variable before starting Ollama
OLLAMA_ORIGINS="*" ollama serve

# Or add to your shell profile (~/.zshrc or ~/.bashrc)
export OLLAMA_ORIGINS="*"
```

Then restart Ollama.

**Option 3: Use Browser Extensions**

Install a CORS-unblocking extension for your browser (development only):
- Chrome: "CORS Unblock" or "Allow CORS"
- Firefox: "CORS Everywhere"

**Note:** Only use this for local development, not for production applications.

**Option 4: Check the Port Number**

Make sure the port in `local-chat.html` matches your Ollama port (default is 11434):

```javascript
const OLLAMA_BASE_URL = 'http://localhost:11434';  // Check this line
```

## Performance Optimization for Intel Macs

If you're on an Intel Mac and experiencing slow responses (30+ seconds), here are your options:

### Option 1: Use Smaller, Faster Models (Recommended)

Some models are optimized for speed over quality:

```bash
# Try these faster alternatives:
ollama pull phi3:mini        # Microsoft's efficient 3.8B model
ollama pull tinyllama        # Very fast 1.1B model
ollama pull qwen2:1.5b       # Fast 1.5B model
```

Update `local-chat.html` to use the faster model:
```javascript
const MODEL = 'tinyllama';  // or 'phi3:mini' or 'qwen2:1.5b'
```

### Option 2: Reduce Context Window

Smaller context = faster processing:

```bash
# Start Ollama with reduced context
OLLAMA_NUM_CTX=2048 ollama serve
```

### Option 3: Limit CPU Cores

Prevent Ollama from using all cores (keeps system responsive):

```bash
# Use only 2 cores
OLLAMA_NUM_PARALLEL=1 OLLAMA_NUM_THREAD=2 ollama serve
```

### Option 4: Accept the Slowness

For Intel Macs with CPU-only inference:
- 10-30 seconds per response is normal for 3B models
- 30-60 seconds for 7B models
- High CPU usage (200-400%) is expected
- Consider this "thinking time" - the model is working hard!

### Option 5: Use Cloud Services Instead

If local performance is too slow, consider:
- ChatGPT (requires internet)
- Claude (requires internet)
- GitHub Copilot Chat (requires internet)

The trade-off is privacy vs. speed.

## Advanced Configuration

### Running Ollama as a Background Service

#### macOS/Linux

Create a systemd service or launchd plist to run Ollama automatically on startup.

#### Windows

Use Task Scheduler to run Ollama on login.

### Using Different Models for Different Tasks

You can create multiple copies of `local-chat.html` with different model configurations:
- `local-chat-fast.html` → `llama3.2:3b` for quick responses
- `local-chat-quality.html` → `mixtral:8x7b` for high-quality responses

### Customizing the Interface

The HTML file contains embedded CSS that you can modify:
- Change colors by editing the CSS variables
- Adjust font sizes for better readability
- Modify the layout to suit your preferences

## System Requirements by Model Size

| Model Size | RAM Required | Response Time (GPU) | Response Time (CPU) | Quality |
|------------|--------------|---------------------|---------------------|---------|
| 3B params  | 8GB          | Fast (1-3s)         | Slow (10-30s)       | Good    |
| 7B params  | 16GB         | Medium (3-8s)       | Very Slow (30-60s)  | Better  |
| 13B params | 32GB         | Slow (8-15s)        | Extremely Slow      | Best    |
| 70B+ params| 64GB+        | Very slow           | Not Recommended     | Excellent |

**Note:** Apple Silicon Macs (M1/M2/M3) use GPU acceleration and are much faster. Intel Macs use CPU only and will be significantly slower.

## Understanding CPU Usage

**High CPU usage (100-400%) is completely normal** when running LLMs locally:
- LLMs are computationally intensive
- Ollama will use multiple CPU cores (200% = 2 cores at 100%)
- This is expected behavior, not a bug
- Your fans may spin up and the laptop may get warm

**On Intel Macs:**
- Expect 10-30 seconds for responses with 3B models
- CPU usage will spike to 200-400% during generation
- This is normal - Ollama is working hard to generate responses

**On Apple Silicon Macs (M1/M2/M3):**
- Much faster (1-5 seconds) due to GPU acceleration
- Lower CPU usage as GPU handles most work
- More efficient and cooler operation

## Privacy & Security

- All conversations stay on your machine
- No data is sent to external servers
- No telemetry or analytics
- No cookies or tracking
- Conversations stored in browser local storage only
- You have complete control over your data

## Available Models

View the full list of available models at [ollama.ai/library](https://ollama.ai/library)

Popular options:
- **Llama 3.2** - Meta's latest, excellent general purpose
- **Phi-3** - Microsoft's efficient small model
- **Mistral** - High quality open model
- **Gemma** - Google's open model
- **CodeLlama** - Specialized for coding tasks

## Development

### Running Tests

This project uses Vitest for unit testing and fast-check for property-based testing.

Install dependencies:
```bash
npm install
```

Run tests:
```bash
npm test
```

Run tests in watch mode:
```bash
npm run test:watch
```

Run tests with UI:
```bash
npm run test:ui
```
