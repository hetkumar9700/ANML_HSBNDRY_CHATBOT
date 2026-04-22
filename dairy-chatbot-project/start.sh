#!/bin/bash
# Dairy Farmer Support Chatbot - Linux/Mac Quick Start Script
# Version: 5.0.0

echo "========================================"
echo "Dairy Farmer Support Chatbot v5.0"
echo "========================================"
echo ""

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "ERROR: Python 3 is not installed"
    echo "Please install Python 3.8 or higher"
    exit 1
fi

echo "[1/4] Checking backend setup..."
cd backend

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
source venv/bin/activate

# Check if .env exists
if [ ! -f ".env" ]; then
    echo ""
    echo "ERROR: .env file not found!"
    echo ""
    echo "Please follow these steps:"
    echo "1. Copy .env.example to .env"
    echo "2. Get your Gemini API key from: https://makersuite.google.com/app/apikey"
    echo "3. Add it to .env file: GEMINI_API_KEY=your-key-here"
    echo ""
    exit 1
fi

# Install dependencies
echo "[2/4] Installing dependencies..."
pip install -q -r requirements.txt

# Start backend server in background
echo "[3/4] Starting backend server..."
python app.py &
BACKEND_PID=$!

# Wait for backend to start
sleep 3

# Start frontend in background
echo "[4/4] Starting frontend..."
cd ../frontend
python3 -m http.server 8080 &
FRONTEND_PID=$!

# Wait for frontend to start
sleep 2

echo ""
echo "========================================"
echo "Application is running!"
echo "========================================"
echo ""
echo "Backend:  http://localhost:5000"
echo "Frontend: http://localhost:8080"
echo ""
echo "Opening browser..."

# Open browser (works on most systems)
if command -v xdg-open &> /dev/null; then
    xdg-open http://localhost:8080
elif command -v open &> /dev/null; then
    open http://localhost:8080
else
    echo "Please open http://localhost:8080 in your browser"
fi

echo ""
echo "Press Ctrl+C to stop all servers..."

# Wait for Ctrl+C
trap "echo ''; echo 'Stopping servers...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo 'Servers stopped. Goodbye!'; exit" INT

# Keep script running
wait
