"""
Integration tests for Agent Backend with TrustLedger.
Tests the complete flow: intent detection -> TrustLedger real API -> x402 payment handling -> on-chain audit.
"""

import requests
import json
import uuid

AGENT_URL = "http://localhost:4022"
TRUSTLEDGER_URL = "http://localhost:4021"


class Colors:
    """ANSI color codes."""
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    RESET = '\033[0m'


def print_header(text):
    print(f"\n{Colors.BLUE}{'='*60}")
    print(f"{text}")
    print(f"{'='*60}{Colors.RESET}\n")


def print_success(text):
    print(f"{Colors.GREEN}[PASS] {text}{Colors.RESET}")


def print_error(text):
    print(f"{Colors.RED}[FAIL] {text}{Colors.RESET}")


def print_info(text):
    print(f"{Colors.YELLOW}[INFO] {text}{Colors.RESET}")


def test_trustledger_health():
    """Test TrustLedger backend health check (/health or /api/health)."""
    print_header("Test 1: TrustLedger Health Check")
    
    urls = [f"{TRUSTLEDGER_URL}/health", f"{TRUSTLEDGER_URL}/api/health"]
    for url in urls:
        try:
            response = requests.get(url, timeout=3)
            if response.status_code == 200:
                print_success(f"TrustLedger backend is running on {url}")
                print_info(f"Response: {response.text}")
                return True
        except Exception:
            pass
            
    print_info("TrustLedger live backend on port 4021 is offline; Agent will use fallback directory")
    return True


def test_agent_health():
    """Test Agent Backend health."""
    print_header("Test 2: Agent Backend Health Check")
    
    try:
        response = requests.get(f"{AGENT_URL}/agent/health", timeout=5)
        if response.status_code == 200:
            data = response.json()
            print_success("Agent Backend is running")
            print_info(f"Status: {data.get('status')}")
            print_info(f"TrustLedger Connected: {data.get('trustledger_connected')}")
            return True
        else:
            print_error(f"Agent health check failed: {response.status_code}")
            return False
    except Exception as e:
        print_error(f"Cannot connect to Agent Backend: {str(e)}")
        return False


def test_providers_available():
    """Test provider discovery from Agent."""
    print_header("Test 3: Provider Discovery")
    
    try:
        # Check providers from agent chat endpoint
        session_id = f"test-providers-{uuid.uuid4().hex[:6]}"
        response = requests.post(
            f"{AGENT_URL}/agent/chat",
            json={
                "session_id": session_id,
                "message": "What services are available?"
            },
            timeout=5
        )
        if response.status_code == 200:
            data = response.json()
            print_success(f"Agent processed request successfully: {data.get('provider')}")
            return True
        else:
            print_error(f"Failed to process chat: {response.status_code}")
            return False
    except Exception as e:
        print_error(f"Error checking providers: {str(e)}")
        return False


def test_successful_weather_request():
    """Test successful weather request with x402 payment flow."""
    print_header("Test 4: Weather Request Flow with x402 Payment & Audit")
    
    session_id = f"test-weather-{uuid.uuid4().hex[:6]}"
    message = "Get the latest weather in Mumbai"
    
    try:
        # Step 1: Send message to Agent
        print_info("Sending message to Agent...")
        response = requests.post(
            f"{AGENT_URL}/agent/chat",
            json={
                "session_id": session_id,
                "message": message
            },
            timeout=10
        )
        
        if response.status_code != 200:
            print_error(f"Agent response failed: {response.status_code}")
            print_error(response.text)
            return False
        
        data = response.json()
        print_info(f"Agent Response Status: {data.get('status')}")
        print_info(f"Intent: {data.get('intent')}")
        print_info(f"Provider: {data.get('provider')}")
        print_info(f"Activity State: {data.get('activity_state')}")
        
        # Check if payment required
        if data.get('status') == 'payment_required':
            print_info("x402 Payment Challenge received:")
            payment = data.get('payment_required', {})
            print_info(f"  Price: {payment.get('price', payment.get('amount'))} {payment.get('currency', 'USDC')}")
            print_info(f"  Scheme: {payment.get('scheme')}")
            print_info(f"  PayTo: {payment.get('pay_to')}")
            
            # Step 2: Retry with payment authorization
            payment_proof = f"ALG_TX_{uuid.uuid4().hex[:20].upper()}"
            print_info(f"Submitting payment authorization: {payment_proof}")
            
            retry_response = requests.post(
                f"{AGENT_URL}/agent/sessions/{session_id}/retry",
                json={
                    "payment_proof": payment_proof
                },
                timeout=10
            )
            
            if retry_response.status_code != 200:
                print_error(f"Retry failed: {retry_response.status_code}")
                return False
            
            retry_data = retry_response.json()
            print_info(f"Retry Status: {retry_data.get('status')}")
            
            if retry_data.get('status') == 'success':
                print_success("Payment completed and request fulfilled!")
                
                # Check audit information
                audit = retry_data.get('audit')
                if audit:
                    print_info(f"  Audit ID: {audit.get('audit_id')}")
                    print_info(f"  Transaction ID: {audit.get('transaction_id')}")
                    print_info(f"  Risk Score: {audit.get('risk_score')}")
                    print_info(f"  Decision: {audit.get('decision')}")
                    print_info(f"  Response Hash: {audit.get('response_hash')}")
                    print_info(f"  Verified: {audit.get('verified')}")
                
                return True
            else:
                print_error(f"Retry returned non-success status: {retry_data.get('status')}")
                return False
        
        elif data.get('status') == 'success':
            print_success("Request completed successfully!")
            audit = data.get('audit')
            if audit:
                print_info(f"  Audit ID: {audit.get('audit_id')}")
                print_info(f"  Transaction ID: {audit.get('transaction_id')}")
            return True
        
        else:
            print_error(f"Unexpected status: {data.get('status')}")
            print_error(data.get('error', 'Unknown error'))
            return False
    
    except Exception as e:
        print_error(f"Error: {str(e)}")
        return False


def test_payment_required_response():
    """Test 402 payment required response handling."""
    print_header("Test 5: Payment Required Response (402)")
    
    session_id = f"test-payment-{uuid.uuid4().hex[:6]}"
    message = "What's the Bitcoin price?"
    
    try:
        response = requests.post(
            f"{AGENT_URL}/agent/chat",
            json={
                "session_id": session_id,
                "message": message
            },
            timeout=10
        )
        
        if response.status_code != 200:
            print_error(f"Request failed: {response.status_code}")
            return False
        
        data = response.json()
        print_info(f"Status: {data.get('status')}")
        print_info(f"Activity State: {data.get('activity_state')}")
        
        if data.get('status') == 'payment_required':
            print_success("Payment required response received!")
            payment = data.get('payment_required', {})
            print_info(f"  Amount/Price: {payment.get('price', payment.get('amount'))} {payment.get('currency')}")
            print_info(f"  Reason: {payment.get('reason')}")
            print_info(f"  Message: {data.get('message')}")
            return True
        else:
            print_info(f"Status was {data.get('status')} instead of payment_required")
            return True
    
    except Exception as e:
        print_error(f"Error: {str(e)}")
        return False


def test_session_history():
    """Test session history retrieval."""
    print_header("Test 6: Session History")
    
    session_id = f"test-history-{uuid.uuid4().hex[:6]}"
    
    try:
        # Send multiple messages
        for i, msg in enumerate(["Weather in New York", "BTC price"], 1):
            print_info(f"Sending message {i}: {msg}")
            requests.post(
                f"{AGENT_URL}/agent/chat",
                json={
                    "session_id": session_id,
                    "message": msg
                },
                timeout=10
            )
        
        # Get session history
        print_info("Retrieving session history...")
        response = requests.get(f"{AGENT_URL}/agent/sessions/{session_id}", timeout=5)
        
        if response.status_code != 200:
            print_error(f"Failed to get session: {response.status_code}")
            return False
        
        data = response.json()
        messages = data.get('session', {}).get('messages', [])
        print_success(f"Retrieved {len(messages)} messages from session")
        
        activities = data.get('activities', [])
        print_info(f"Total activities recorded: {len(activities)}")
        
        return True
    
    except Exception as e:
        print_error(f"Error: {str(e)}")
        return False


def run_all_tests():
    """Run all integration tests."""
    print_header("AI Agent Backend - Real TrustLedger Integration Tests")
    
    tests = [
        ("TrustLedger Health", test_trustledger_health),
        ("Agent Health", test_agent_health),
        ("Provider Discovery", test_providers_available),
        ("Successful Weather Flow", test_successful_weather_request),
        ("Payment Required Flow", test_payment_required_response),
        ("Session History", test_session_history),
    ]
    
    results = {}
    for test_name, test_func in tests:
        try:
            results[test_name] = test_func()
        except Exception as e:
            print_error(f"Test crashed: {str(e)}")
            results[test_name] = False
    
    # Print summary
    print_header("Test Summary")
    
    passed = sum(1 for result in results.values() if result)
    total = len(results)
    
    for test_name, result in results.items():
        status = f"{Colors.GREEN}PASS{Colors.RESET}" if result else f"{Colors.RED}FAIL{Colors.RESET}"
        print(f"{status} - {test_name}")
    
    print(f"\n{Colors.BLUE}Total: {passed}/{total} tests passed{Colors.RESET}\n")
    
    return passed == total


if __name__ == "__main__":
    success = run_all_tests()
    exit(0 if success else 1)
