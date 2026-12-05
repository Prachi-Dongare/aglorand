# AI Agent Backend - Part 2

FastAPI-based backend for the AI Agent application. Handles chat message processing, NLP intent detection, and provider matching.

## Features

✅ **Chat API** - Process natural language messages from the frontend
✅ **Intent Detection** - NLP-based intent recognition with keyword matching
✅ **Provider Matching** - Route requests to appropriate service providers
✅ **CORS Enabled** - Full support for frontend communication
✅ **Modular Architecture** - Clean separation of concerns for easy extension
✅ **Health Checks** - Service status monitoring

## Project Structure

```
backend/
├── main.py              # FastAPI application entry point
├── config.py            # Configuration and settings management
├── schemas.py           # Pydantic request/response models
├── requirements.txt     # Python dependencies
├── .env                 # Environment configuration
├── api/
│   ├── __init__.py
│   └── chat.py          # Chat endpoints
└── services/
    ├── __init__.py
    └── nlp.py           # NLP intent detection service
```

## Setup & Installation

### Prerequisites
- Python 3.8+
- pip or conda

### Installation

1. **Install dependencies:**
```bash
cd backend
pip install -r requirements.txt
```

2. **Start the server:**
```bash
python main.py
```

The backend will start on `http://localhost:4022`

## Configuration

Edit `.env` file to customize:

```env
PORT=4022                           # Server port
HOST=0.0.0.0                        # Server host
DEBUG=True                          # Debug mode
FRONTEND_URL=http://localhost:5174  # Frontend URL for CORS
```

## API Endpoints

### 1. Health Check

**GET** `/agent/health`

Check if the backend is running.

**Response:**
```json
{
  "status": "ok",
  "service": "AI Agent Backend",
  "version": "1.0.0"
}
```

### 2. Chat / Intent Detection

**POST** `/agent/chat`

Send a natural language message and receive intent detection results.

**Request:**
```json
{
  "session_id": "S1",
  "message": "Get the latest weather in Mumbai"
}
```

**Response:**
```json
{
  "request_id": "REQ-A1B2C3D4",
  "status": "intent_detected",
  "intent": "weather",
  "provider": "premium-weather-api",
  "parameters": {
    "city": "Mumbai"
  },
  "session_id": "S1",
  "message": "Detected intent: weather"
}
```

### 3. Get Session

**GET** `/agent/sessions/{session_id}`

Retrieve session history and message details.

**Response:**
```json
{
  "session_id": "S1",
  "session": {
    "created_at": "2024-01-15T10:30:45.123456",
    "messages": [
      {
        "request_id": "REQ-001",
        "timestamp": "2024-01-15T10:30:45.123456",
        "message": "Get the latest weather in Mumbai",
        "intent": "weather",
        "provider": "premium-weather-api"
      }
    ]
  }
}
```

## Intent Detection

The NLP service supports keyword-based intent matching:

| Intent | Keywords | Provider |
|--------|----------|----------|
| **weather** | weather, forecast, temperature, climate, rain, snow | premium-weather-api |
| **market_data** | market, price, stock, crypto, trading | market-data-api |
| **compute** | gpu, compute, processing, ml, inference | gpu-compute-api |
| **image** | image, generate, create, draw, picture | image-generation-api |

### Example Queries

```
"Get the latest weather in Mumbai"
→ Intent: weather | Provider: premium-weather-api | City: Mumbai

"What's the current Bitcoin price?"
→ Intent: market_data | Provider: market-data-api | Symbol: Bitcoin

"Generate an image of a sunset"
→ Intent: image | Provider: image-generation-api | Prompt: sunset

"Run ML inference on GPU"
→ Intent: compute | Provider: gpu-compute-api | Task: inference
```

## Testing

### Using cURL

```bash
# Health check
curl http://localhost:4022/agent/health

# Send chat message
curl -X POST http://localhost:4022/agent/chat \
  -H "Content-Type: application/json" \
  -d '{
    "session_id": "S1",
    "message": "Get the latest weather in Mumbai"
  }'

# Get session details
curl http://localhost:4022/agent/sessions/S1
```

### Using Python

```python
import requests

# Send message
response = requests.post(
    'http://localhost:4022/agent/chat',
    json={
        'session_id': 'S1',
        'message': 'Get the latest weather in Mumbai'
    }
)
print(response.json())
```

### Using Frontend

The React frontend at `http://localhost:5174` is already configured to communicate with this backend. Simply run both services and send messages through the UI.

## CORS Configuration

The backend accepts requests from:
- `http://localhost:5174` (Frontend)
- `http://localhost:3000`
- `http://127.0.0.1:5174`

To add additional origins, update `CORS_ORIGINS` in `config.py`.

## Development

### Hot Reload

The server runs with auto-reload enabled. Changes to Python files will automatically restart the server.

### Interactive API Docs

FastAPI provides interactive API documentation:
- **Swagger UI**: http://localhost:4022/docs
- **ReDoc**: http://localhost:4022/redoc

## Architecture Notes

### NLP Service

The `NLPService` class in `services/nlp.py`:
- Uses keyword-based rule matching for MVP
- Extracts parameters from natural language messages
- Returns structured `IntentMatch` objects

### Session Management

Currently uses in-memory storage. For production:
- Implement database persistence
- Add session expiration policies
- Support distributed sessions

## Future Enhancements (Part 3)

The backend is designed to support:
- ✅ TrustLedger API integration
- ✅ Risk analysis and validation
- ✅ Payment processing
- ✅ Provider verification
- ✅ Transaction logging

## Troubleshooting

### Backend not starting

```
Error: [Errno 2] No such file or directory
```
- Ensure you're running from the `backend/` directory
- Check Python is installed: `python --version`

### CORS errors in frontend

```
Access to XMLHttpRequest has been blocked by CORS policy
```
- Verify backend is running on port 4022
- Check `FRONTEND_URL` in `.env` matches your frontend URL
- Ensure frontend is on the whitelist in `config.py`

### Port already in use

```
OSError: [Errno 48] Address already in use
```
- Change `PORT` in `.env`
- Or kill the process using port 4022

## Monitoring

Check the backend health:
```bash
curl http://localhost:4022/agent/health
```

View server logs:
```
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:4022
```

## License

Part of the AI Agent application. See root LICENSE file.
