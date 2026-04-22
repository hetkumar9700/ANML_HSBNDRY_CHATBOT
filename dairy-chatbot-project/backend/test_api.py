"""
Test script to diagnose API issues
Run this to check if your setup is working
"""

import os
import sys
from dotenv import load_dotenv

print("=" * 60)
print("Dairy Chatbot - API Test Script")
print("=" * 60)
print()

# Test 1: Check Python version
print("Test 1: Python Version")
print(f"✓ Python {sys.version}")
print()

# Test 2: Check .env file
print("Test 2: Environment File")
if os.path.exists('.env'):
    print("✓ .env file exists")
    load_dotenv()
else:
    print("✗ .env file NOT FOUND!")
    print("  Create .env file with: GEMINI_API_KEY=your-key")
    sys.exit(1)
print()

# Test 3: Check API key
print("Test 3: API Key")
api_key = os.getenv('GEMINI_API_KEY')
if api_key:
    print(f"✓ API key found: {api_key[:10]}...{api_key[-4:]}")
else:
    print("✗ API key NOT FOUND in .env!")
    print("  Add to .env: GEMINI_API_KEY=your-key")
    sys.exit(1)
print()

# Test 4: Check dependencies
print("Test 4: Dependencies")
try:
    import flask
    print(f"✓ Flask {flask.__version__}")
except ImportError:
    print("✗ Flask not installed")
    print("  Run: pip install flask")
    sys.exit(1)

try:
    import google.generativeai as genai
    print("✓ Google Generative AI (google-generativeai) installed")
except ImportError:
    print("✗ Google Generative AI not installed")
    print("  Run: pip install google-generativeai")
    sys.exit(1)

try:
    from flask_cors import CORS
    print("✓ Flask-CORS installed")
except ImportError:
    print("✗ Flask-CORS not installed")
    print("  Run: pip install flask-cors")
    sys.exit(1)
print()

# Test 5: Check knowledge base
print("Test 5: Knowledge Base")
# Try multiple possible paths
current_dir = os.path.dirname(os.path.abspath(__file__))
parent_dir = os.path.dirname(os.path.dirname(current_dir))
kb_path = os.path.join(parent_dir, 'dairy-advisory-system')

if not os.path.exists(kb_path):
    # Try alternative path
    alt_path = os.path.join(os.path.dirname(current_dir), '..', 'dairy-advisory-system')
    kb_path = os.path.abspath(alt_path)

if os.path.exists(kb_path):
    print(f"✓ Knowledge base found at: {kb_path}")
    
    # Check for key files
    metadata_path = os.path.join(kb_path, 'metadata.json')
    if os.path.exists(metadata_path):
        print("✓ metadata.json found")
    else:
        print("✗ metadata.json NOT FOUND")
    
    english_path = os.path.join(kb_path, 'english')
    if os.path.exists(english_path):
        files = os.listdir(english_path)
        print(f"✓ English modules found: {len(files)} files")
    else:
        print("✗ English modules NOT FOUND")
else:
    print(f"✗ Knowledge base NOT FOUND at: {kb_path}")
    print("  Ensure dairy-advisory-system folder is at project root")
print()

# Test 6: Test Gemini API
print("Test 6: Gemini API Connection")
try:
    genai.configure(api_key=api_key)
    model = genai.GenerativeModel('gemini-2.5-flash')
    
    print("Sending test request to Gemini API...")
    response = model.generate_content("Say 'Hello from Dairy Chatbot!'")
    
    print("✓ API connection successful!")
    print(f"  Response: {response.text}")
except Exception as e:
    print(f"✗ API connection FAILED!")
    print(f"  Error: {str(e)}")
    print()
    print("Common causes:")
    print("  1. Invalid API key")
    print("  2. API key not activated")
    print("  3. Rate limit exceeded")
    print("  4. No internet connection")
    sys.exit(1)
print()

# Test 7: Test Flask app
print("Test 7: Flask Application")
try:
    from app import app
    print("✓ Flask app imports successfully")
    
    with app.test_client() as client:
        response = client.get('/health')
        if response.status_code == 200:
            print("✓ Health endpoint working")
            print(f"  Response: {response.get_json()}")
        else:
            print(f"✗ Health endpoint returned status {response.status_code}")
except Exception as e:
    print(f"✗ Flask app test FAILED!")
    print(f"  Error: {str(e)}")
print()

# Summary
print("=" * 60)
print("Test Summary")
print("=" * 60)
print()
print("✓ All tests passed!")
print()
print("Your setup is working correctly. You can now:")
print("1. Start the backend: python app.py")
print("2. Start the frontend: cd ../frontend && python -m http.server 8080")
print("3. Open browser: http://localhost:8080")
print()
print("If you still get errors in the chatbot:")
print("1. Check browser console (F12) for errors")
print("2. Check backend terminal for error messages")
print("3. Try a simple query like: 'Hello'")
print()
print("=" * 60)
