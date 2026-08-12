# AI Agent Application - Quick Start Guide

## Overview

This is a full-stack AI Agent application with:
- **Frontend**: React + TypeScript (Port 5174)
- **Backend**: FastAPI + Python (Port 4022)

The frontend sends natural language messages to the backend, which uses NLP to detect intents and match appropriate service providers.

## Prerequisites

- Node.js 18+ (for frontend)
- Python 3.8+ (for backend)
- npm or yarn

## Installation

### 1. Install Frontend Dependencies

```bash
cd c:\chatbot
npm install
```

### 2. Install Backend Dependencies

```bash
cd c:\chatbot\backend
pip install -r requirements.txt
```

## Running the Application

### Start Backend (Terminal 1)

```bash
cd c:\chatbot\backend
python main.py
```

Expected output:
```
INFO:     Uvicorn running on http://0.0.0.0:4022 (Press CTRL+C to quit)
INFO:     Started server process [XXXX]
INFO:     Application startup complete.
```

### Start Frontend (Terminal 2)

```bash
cd c:\chatbot
npm run dev
```

Expected output:
```
  VITE v5.4.21  ready in XXX ms
  ➜  Local:   http://localhost:5174/
```

### Access the Application

Open your browser and navigate to:
```
http://localhost:5174
```

## Using the Application

### 1. Send Messages to the Agent

Type natural language messages in the chat input field:

```
"Get the latest weather in Mumbai"
"What's the Bitcoin price?"
"Generate an image of a sunset"
"Run ML inference on GPU"
```

### 2. View Results

Each message will display:
- **Intent Detected**: The understood intent (weather, market_data, image, compute)
- **Provider**: The matched service provider
- **Request ID**: Unique identifier for tracking
- **Parameters**: Extracted data from the message

### 3. Activity Panel

The right panel shows workflow progress through 5 stages:
1. Understanding request
2. Finding provider
3. Payment required (Part 3)
4. Payment processing (Part 3)
5. Request completed

## Architecture

```
c:\chatbot/
├── frontend/                 # React application
│   ├── src/
│   │   ├── App.tsx          # Main component
│   │   ├── services/
│   │   │   └── agentService.ts   # Backend API client
│   │   ├── components/
│   │   ├── hooks/
│   │   └── types.ts
│   ├── package.json
│   └── vite.config.ts
│
└── backend/                  # FastAPI application
    ├── main.py              # Entry point
    ├── config.py            # Configuration
    ├── schemas.py           # Data models
    ├── api/
    │   └── chat.py          # Chat endpoints
    ├── services/
    │   └── nlp.py           # Intent detection
    ├── requirements.txt
    ├── .env
    └── README.md            # Detailed backend docs
```

## Supported Intents & Providers

| Intent | Example Message | Provider |
|--------|-----------------|----------|
| **weather** | "Get weather in Mumbai" | premium-weather-api |
| **market_data** | "Bitcoin price?" | market-data-api |
| **image** | "Generate sunset image" | image-generation-api |
| **compute** | "ML inference on GPU" | gpu-compute-api |

## API Reference

### Health Check
```bash
GET http://localhost:4022/agent/health
```

### Chat / Intent Detection
```bash
POST http://localhost:4022/agent/chat
{
  "session_id": "S1",
  "message": "Get the latest weather in Mumbai"
}
```

Response:
```json
{
  "request_id": "REQ-7782BDB6",
  "status": "intent_detected",
  "intent": "weather",
  "provider": "premium-weather-api",
  "parameters": {"city": "Mumbai"},
  "session_id": "S1"
}
```

### Get Session
```bash
GET http://localhost:4022/agent/sessions/S1
```

## Testing

### Run Integration Tests

```bash
cd c:\chatbot\backend
python test_integration.py
```

This runs comprehensive tests for all intent types and API endpoints.

### Manual Testing with PowerShell

```powershell
$body = @{session_id="S1"; message="Get the latest weather in Mumbai"} | ConvertTo-Json
Invoke-WebRequest -Uri "http://localhost:4022/agent/chat" `
  -Method POST -Body $body -ContentType "application/json" `
  -UseBasicParsing | Select-Object -ExpandProperty Content | ConvertFrom-Json
```

## Configuration

### Backend .env

Edit `backend/.env` to customize:

```env
PORT=4022
HOST=0.0.0.0
DEBUG=True
FRONTEND_URL=http://localhost:5174
```

### Frontend Configuration

API URL is hardcoded in `src/services/agentService.ts`:
```typescript
const API_BASE_URL = 'http://localhost:4022';
```

## Development Features

### Hot Reload

Both frontend and backend support hot reload:
- **Frontend**: Changes to `.tsx` and `.css` files reload automatically
- **Backend**: Changes to `.py` files restart the server automatically

### Interactive API Documentation

FastAPI provides interactive docs:
- Swagger UI: http://localhost:4022/docs
- ReDoc: http://localhost:4022/redoc

### Logs

- **Frontend**: Check browser console (F12)
- **Backend**: Check terminal output

## Troubleshooting

### "Cannot connect to backend"

Error: `Error communicating with agent backend`

**Solution:**
1. Verify backend is running on port 4022
2. Check no firewall is blocking port 4022
3. Run: `curl http://localhost:4022/agent/health`

### "Port already in use"

Error: `Address already in use`

**Solution:**
1. Change port in `.env` (backend) or `package.json` (frontend)
2. Or kill existing process using the port

### Frontend not loading

Error: `Cannot GET /`

**Solution:**
1. Verify you're on http://localhost:5174 (not 4022)
2. Check `npm run dev` output for errors

## What's Next (Part 3)

The backend is designed to support:
- TrustLedger API integration
- Risk analysis and validation
- Payment processing
- Provider verification
- Transaction logging

Current implementation:
- ✅ Intent detection and provider matching
- ✅ NLP layer for message parsing
- ✅ Session management
- ⏳ Backend service calls (Part 3)
- ⏳ Blockchain integration (Part 3)
- ⏳ Payment processing (Part 3)

## Support

For issues or questions:
1. Check the logs in both terminals
2. Review the detailed README files:
   - `backend/README.md` - Backend documentation
   - `frontend` - Frontend source code and comments

## Clean Shutdown

To stop the application:

1. **Backend**: Press `Ctrl+C` in the backend terminal
2. **Frontend**: Press `Ctrl+C` in the frontend terminal

Both services will stop gracefully.
