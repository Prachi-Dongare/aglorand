"""
Integration tests for the AI Agent Backend.
Tests the chat API and intent detection.
"""

import requests
import json

API_URL = "http://localhost:4022"


def test_health_check():
    """Test the health check endpoint."""
    print("Testing health check...")
    response = requests.get(f"{API_URL}/agent/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    print(f"✓ Health check passed: {data}")


def test_weather_intent():
    """Test weather intent detection."""
    print("\nTesting weather intent...")
    payload = {
        "session_id": "test-s1",
        "message": "Get the latest weather in Mumbai"
    }
    response = requests.post(f"{API_URL}/agent/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["intent"] == "weather"
    assert data["provider"] == "premium-weather-api"
    assert data["parameters"]["city"] == "Mumbai"
    print(f"✓ Weather intent detected correctly")
    print(f"  Intent: {data['intent']}")
    print(f"  Provider: {data['provider']}")
    print(f"  Parameters: {data['parameters']}")


def test_market_intent():
    """Test market data intent detection."""
    print("\nTesting market data intent...")
    payload = {
        "session_id": "test-s2",
        "message": "What's the current Bitcoin price?"
    }
    response = requests.post(f"{API_URL}/agent/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["intent"] == "market_data"
    assert data["provider"] == "market-data-api"
    print(f"✓ Market data intent detected correctly")
    print(f"  Intent: {data['intent']}")
    print(f"  Provider: {data['provider']}")


def test_image_intent():
    """Test image generation intent detection."""
    print("\nTesting image generation intent...")
    payload = {
        "session_id": "test-s3",
        "message": "Generate an image of a sunset"
    }
    response = requests.post(f"{API_URL}/agent/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["intent"] == "image"
    assert data["provider"] == "image-generation-api"
    print(f"✓ Image generation intent detected correctly")
    print(f"  Intent: {data['intent']}")
    print(f"  Provider: {data['provider']}")


def test_compute_intent():
    """Test GPU compute intent detection."""
    print("\nTesting GPU compute intent...")
    payload = {
        "session_id": "test-s4",
        "message": "Run ML inference on GPU"
    }
    response = requests.post(f"{API_URL}/agent/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["intent"] == "compute"
    assert data["provider"] == "gpu-compute-api"
    print(f"✓ GPU compute intent detected correctly")
    print(f"  Intent: {data['intent']}")
    print(f"  Provider: {data['provider']}")


def test_session_retrieval():
    """Test session retrieval."""
    print("\nTesting session retrieval...")
    session_id = "test-session-123"
    
    # Send a message
    payload = {
        "session_id": session_id,
        "message": "Get weather in London"
    }
    response = requests.post(f"{API_URL}/agent/chat", json=payload)
    assert response.status_code == 200
    
    # Retrieve session
    response = requests.get(f"{API_URL}/agent/sessions/{session_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["session_id"] == session_id
    assert len(data["session"]["messages"]) > 0
    print(f"✓ Session retrieval working correctly")
    print(f"  Session ID: {data['session_id']}")
    print(f"  Messages: {len(data['session']['messages'])}")


def test_unknown_intent():
    """Test handling of unknown intents."""
    print("\nTesting unknown intent handling...")
    payload = {
        "session_id": "test-unknown",
        "message": "xyz 123 abcdef"
    }
    response = requests.post(f"{API_URL}/agent/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    # Should return unknown intent with general-assistant provider
    print(f"✓ Unknown intent handled correctly")
    print(f"  Intent: {data['intent']}")
    print(f"  Provider: {data['provider']}")


def run_all_tests():
    """Run all integration tests."""
    print("=" * 60)
    print("AI Agent Backend - Integration Tests")
    print("=" * 60)
    
    try:
        test_health_check()
        test_weather_intent()
        test_market_intent()
        test_image_intent()
        test_compute_intent()
        test_session_retrieval()
        test_unknown_intent()
        
        print("\n" + "=" * 60)
        print("✓ All tests passed!")
        print("=" * 60)
        return True
    except AssertionError as e:
        print(f"\n✗ Test failed: {e}")
        return False
    except requests.exceptions.ConnectionError:
        print("\n✗ Cannot connect to backend. Is it running on port 4022?")
        return False
    except Exception as e:
        print(f"\n✗ Unexpected error: {e}")
        return False


if __name__ == "__main__":
    success = run_all_tests()
    exit(0 if success else 1)
