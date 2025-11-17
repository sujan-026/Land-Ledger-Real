#!/bin/bash

# AI Valuation Service Startup Script

echo "======================================"
echo "AI Valuation Service"
echo "======================================"
echo ""

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
echo "Activating virtual environment..."
source venv/bin/activate

# Install dependencies
echo "Installing dependencies..."
pip install -q -r requirements.txt

# Check if .env file exists
if [ ! -f ".env" ]; then
    echo ""
    echo "⚠️  Warning: .env file not found"
    echo "   Creating from .env.example..."
    cp .env.example .env
    echo "   Please edit .env with your actual configuration"
    echo ""
fi

# Load environment variables
if [ -f ".env" ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

# Check if Ollama is running
echo ""
echo "Checking Ollama service..."
if curl -s http://localhost:11434/api/tags > /dev/null; then
    echo "✓ Ollama is running"
else
    echo "✗ Ollama is not running"
    echo "  Please start Ollama first: ollama serve"
    exit 1
fi

# Check if model is available
echo "Checking model: $OLLAMA_MODEL"
if curl -s http://localhost:11434/api/tags | grep -q "$OLLAMA_MODEL"; then
    echo "✓ Model $OLLAMA_MODEL is available"
else
    echo "✗ Model $OLLAMA_MODEL not found"
    echo "  Please pull the model: ollama pull $OLLAMA_MODEL"
    exit 1
fi

# Start Flask app
echo ""
echo "Starting Flask service on port $FLASK_PORT..."
echo "======================================"
python app.py

