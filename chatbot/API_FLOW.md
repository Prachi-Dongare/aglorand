# API Interaction Flow - AI Agent Application

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    Browser (http://localhost:5174)              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              React Frontend (App.tsx)                    │   │
│  │  - Message Input Component                              │   │
│  │  - Chat Bubble Display                                  │   │
│  │  - Activity Panel (5-step workflow)                     │   │
│  │  - Header with Dark/Light Theme                         │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                      │                          │
│                                      │ HTTP Requests           │
│                                      │                          │
│  ┌──────────────────────────────────┼──────────────────────┐   │
│  │   agentService.ts (API Client)   │                      │   │
│  │  - sendMessage(sessionId, msg)   │                      │   │
│  │  - checkHealth()                 │                      │   │
│  │  - getSession(sessionId)         │                      │   │
│  └──────────────────────────────────┼──────────────────────┘   │
│                                      │                          │
└──────────────────────────────────────┼──────────────────────────┘
                                       │
                                       │ CORS Enabled
                                       │ JSON over HTTP
                                       │
          ┌────────────────────────────┴─────────────────────┐
          │                                                   │
          ▼                                                   ▼
    ┌──────────────────────────────────────────────────────────────┐
    │        FastAPI Backend (http://localhost:4022)              │
    ├──────────────────────────────────────────────────────────────┤
    │                                                              │
    │  ┌────────────────────────────────────────────────────────┐ │
    │  │         api/chat.py - Chat Endpoints                  │ │
    │  │                                                        │ │
    │  │  POST /agent/chat                                     │ │
    │  │  - Receives: {session_id, message}                   │ │
    │  │  - Validates request with ChatRequest schema         │ │
    │  │  - Calls NLP service for intent detection            │ │
    │  │  - Stores message in session                         │ │
    │  │  - Returns: ChatResponse with intent & provider      │ │
    │  │                                                       │ │
    │  │  GET /agent/sessions/{session_id}                    │ │
    │  │  - Returns: Session history and messages             │ │
    │  │                                                       │ │
    │  │  GET /agent/health                                   │ │
    │  │  - Returns: {"status": "ok", ...}                    │ │
    │  └────────────────────────────────────────────────────────┘ │
    │                          │                                  │
    │                          ▼                                  │
    │  ┌────────────────────────────────────────────────────────┐ │
    │  │    services/nlp.py - NLP Intent Detection             │ │
    │  │                                                        │ │
    │  │  detect_intent(message):                              │ │
    │  │  1. Convert message to lowercase                      │ │
    │  │  2. Check keywords against INTENT_MAPPING             │ │
    │  │  3. Find best matching intent                         │ │
    │  │  4. Extract parameters (city, symbol, etc)           │ │
    │  │  5. Return IntentMatch object                         │ │
    │  │                                                       │ │
    │  │  INTENT_MAPPING:                                      │ │
    │  │  - weather → premium-weather-api                      │ │
    │  │  - market_data → market-data-api                      │ │
    │  │  - compute → gpu-compute-api                          │ │
    │  │  - image → image-generation-api                       │ │
    │  └────────────────────────────────────────────────────────┘ │
    │                                                              │
    └──────────────────────────────────────────────────────────────┘
```

## Complete Request/Response Flow

### 1. Health Check

```
USER ACTION: Frontend loads
             ↓
FRONTEND:    checkHealth() 
             ↓
REQUEST:     GET http://localhost:4022/agent/health
             ↓
BACKEND:     main.py → @app.get("/agent/health")
             ↓
RESPONSE:    {
               "status": "ok",
               "service": "AI Agent Backend",
               "version": "1.0.0"
             }
             ↓
FRONTEND:    Display health status
```

### 2. Send Chat Message (Main Flow)

```
┌─────────────────────────────────────────────────────────────────┐
│ USER TYPES MESSAGE: "Get the latest weather in Mumbai"         │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ FRONTEND: App.tsx onSend()                                      │
│ 1. Create ChatMessage {id, role, text}                         │
│ 2. Add to messages state                                       │
│ 3. Set isLoading = true                                        │
│ 4. Start activity progress (5 steps)                           │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ FRONTEND: sendMessage(sessionId, message)                       │
│ Constructs payload:                                             │
│ {                                                               │
│   "session_id": "S1629817473000",                              │
│   "message": "Get the latest weather in Mumbai"                │
│ }                                                               │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ HTTP REQUEST                                                    │
│ POST http://localhost:4022/agent/chat                           │
│ Headers: Content-Type: application/json                         │
│ Body: {"session_id": "S1629817473000", ...}                    │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ BACKEND: api/chat.py → @router.post("/chat")                   │
│ 1. Validate request with ChatRequest schema                    │
│ 2. Generate request_id: REQ-7782BDB6                           │
│ 3. Get/create session in sessions dict                         │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ BACKEND: services/nlp.py → nlp_service.detect_intent()         │
│ Input: "Get the latest weather in Mumbai"                      │
│                                                                 │
│ Processing:                                                     │
│ 1. message_lower = "get the latest weather in mumbai"         │
│ 2. Check keywords against INTENT_MAPPING:                     │
│    - "weather" found in "weather"  ✓                          │
│    - forecast: no, temperature: no, climate: no               │
│    - Match score for weather: 1                               │
│ 3. Select best match: weather intent                          │
│ 4. Extract parameters:                                         │
│    - Look for "city" or "location" keywords                  │
│    - Find "in" (location keyword) at position 4              │
│    - Next word: "mumbai" → "Mumbai"                          │
│ 5. Return IntentMatch:                                         │
│    {intent: "weather",                                         │
│     provider_id: "premium-weather-api",                       │
│     parameters: {"city": "Mumbai"}}                           │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ BACKEND: Build ChatResponse                                     │
│ {                                                               │
│   "request_id": "REQ-7782BDB6",                               │
│   "status": "intent_detected",                                │
│   "intent": "weather",                                         │
│   "provider": "premium-weather-api",                          │
│   "parameters": {"city": "Mumbai"},                           │
│   "session_id": "S1629817473000",                             │
│   "message": "Detected intent: weather"                       │
│ }                                                               │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ HTTP RESPONSE (200 OK)                                          │
│ Content-Type: application/json                                  │
│ Body: {response as above}                                       │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ FRONTEND: Process Response                                      │
│ 1. Parse JSON response                                          │
│ 2. Format assistant message:                                   │
│    "🔍 **Intent Detected**: weather                           │
│     🏢 **Provider**: premium-weather-api                      │
│     📋 **Request ID**: REQ-7782BDB6                           │
│     📊 **Parameters**:                                         │
│       • city: Mumbai"                                          │
│ 3. Add to messages state                                       │
│ 4. Update activity progress to complete                        │
│ 5. Set isLoading = false                                       │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│ UI UPDATES:                                                     │
│ - User message appears in chat bubble (left)                  │
│ - Activity panel shows all 5 steps complete                   │
│ - Assistant response appears in chat bubble (right)           │
│ - Input field re-enabled for next message                     │
└─────────────────────────────────────────────────────────────────┘
```

## Data Flow Examples

### Example 1: Weather Query

```
INPUT:
User message: "Get the latest weather in Mumbai"

PROCESSING:
1. Keyword matching finds: "weather"
2. Provider mapping: "weather" → "premium-weather-api"
3. Location extraction: "in Mumbai" → city: "Mumbai"

OUTPUT:
{
  "request_id": "REQ-7782BDB6",
  "status": "intent_detected",
  "intent": "weather",
  "provider": "premium-weather-api",
  "parameters": {"city": "Mumbai"},
  "session_id": "S1"
}

FRONTEND DISPLAY:
🔍 **Intent Detected**: weather
🏢 **Provider**: premium-weather-api
📋 **Request ID**: REQ-7782BDB6
📊 **Parameters**:
  • city: Mumbai
```

### Example 2: Market Data Query

```
INPUT:
User message: "What's the current Bitcoin price?"

PROCESSING:
1. Keyword matching finds: "price"
2. Provider mapping: "market_data" → "market-data-api"
3. No parameters extracted (no location/symbol keywords)

OUTPUT:
{
  "request_id": "REQ-7CBB6B14",
  "status": "intent_detected",
  "intent": "market_data",
  "provider": "market-data-api",
  "parameters": {},
  "session_id": "S1"
}

FRONTEND DISPLAY:
🔍 **Intent Detected**: market_data
🏢 **Provider**: market-data-api
📋 **Request ID**: REQ-7CBB6B14
```

### Example 3: Image Generation Query

```
INPUT:
User message: "Generate an image of a sunset"

PROCESSING:
1. Keyword matching finds: "generate", "image"
2. Provider mapping: "image" → "image-generation-api"
3. No specific parameters extracted

OUTPUT:
{
  "request_id": "REQ-86A34C24",
  "status": "intent_detected",
  "intent": "image",
  "provider": "image-generation-api",
  "parameters": {},
  "session_id": "S1"
}

FRONTEND DISPLAY:
🔍 **Intent Detected**: image
🏢 **Provider**: image-generation-api
📋 **Request ID**: REQ-86A34C24
```

## Session Management

### Session Lifecycle

```
Session Created:
1. First message arrives with session_id "S1"
2. Backend creates session entry with:
   - created_at: ISO timestamp
   - messages: []

Message Stored:
1. Each message adds entry to session.messages:
   {
     request_id: "REQ-7782BDB6",
     timestamp: ISO timestamp,
     message: "Get the latest weather in Mumbai",
     intent: "weather",
     provider: "premium-weather-api"
   }

Session Retrieval:
GET /agent/sessions/S1 returns:
{
  "session_id": "S1",
  "session": {
    "created_at": "2024-01-15T10:30:45.123456",
    "messages": [
      {request_id, timestamp, message, intent, provider},
      ...
    ]
  }
}
```

## Error Handling Flow

### API Error Response

```
FRONTEND SENDS: POST /agent/chat with invalid data

BACKEND:
1. Pydantic validates against ChatRequest schema
2. Validation fails (missing required field)
3. FastAPI returns 422 Unprocessable Entity

FRONTEND RECEIVES:
{
  "detail": [
    {
      "loc": ["body", "message"],
      "msg": "field required",
      "type": "value_error.missing"
    }
  ]
}

FRONTEND HANDLES:
1. Catch exception in onSend()
2. Display error message to user:
   "❌ Error communicating with backend"
3. Log error to console
```

## Performance Timing

```
User Types Message: "Get weather in Mumbai"
            ↓
Frontend calls sendMessage(): ~2ms
            ↓
HTTP Request sent: ~5ms
            ↓
Backend validates request: ~3ms
            ↓
NLP detect_intent(): ~1ms
            ↓
Generate response: ~2ms
            ↓
HTTP Response sent: ~5ms
            ↓
Frontend parses JSON: ~1ms
            ↓
Frontend updates UI: ~50ms
            ↓
TOTAL: ~69ms (typical)
```

## Concurrent Users Flow

```
User 1 creates Session S1:
POST /agent/chat {session_id: "S1", message: "..."}
                    ↓
                Backend stores in sessions["S1"]

User 2 creates Session S2:
POST /agent/chat {session_id: "S2", message: "..."}
                    ↓
                Backend stores in sessions["S2"]

Both sessions coexist in memory independently:
sessions = {
  "S1": {created_at: "...", messages: [...]},
  "S2": {created_at: "...", messages: [...]}
}

Each user can retrieve their own session:
GET /agent/sessions/S1 → Returns only S1 data
GET /agent/sessions/S2 → Returns only S2 data
```

## CORS Validation Flow

```
Browser Request to http://localhost:5174

1. Browser includes:
   Origin: http://localhost:5174

2. Backend receives request
   Checks CORS middleware

3. Is origin in CORS_ORIGINS?
   "http://localhost:5174" in [
     "http://localhost:5174",    ✓ MATCH
     "http://localhost:3000",
     "http://127.0.0.1:5174"
   ]

4. Response includes:
   Access-Control-Allow-Origin: http://localhost:5174
   Access-Control-Allow-Methods: *
   Access-Control-Allow-Headers: *

5. Browser allows response to be accessed by JavaScript ✓
```

## Summary

The AI Agent application uses a clean request/response flow:
1. **Frontend** (React) → User types message
2. **Frontend** (agentService) → HTTP POST to backend
3. **Backend** (FastAPI) → Validates and routes to NLP
4. **NLP Service** → Detects intent and provider
5. **Backend** → Builds response
6. **Frontend** → Displays results to user

All requests include session tracking and request IDs for future audit logging and blockchain integration in Part 3.
