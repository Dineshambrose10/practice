#!/bin/bash

# Railway ID System Startup Script

echo "🚂 Railway ID Card Management System"
echo "====================================="

# Check if MongoDB is running
if ! pgrep -x "mongod" > /dev/null; then
    echo "⚠️  MongoDB is not running. Please start MongoDB first:"
    echo "   sudo systemctl start mongod"
    echo "   OR"
    echo "   brew services start mongodb-community"
    exit 1
fi

# Check if .env file exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found. Creating from template..."
    cp .env.example .env 2>/dev/null || echo "Please create .env file manually"
fi

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Seed database if requested
if [ "$1" = "--seed" ]; then
    echo "🌱 Seeding database..."
    npm run seed
fi

# Start the server
echo "🚀 Starting server..."
if [ "$1" = "--dev" ]; then
    npm run dev
else
    npm start
fi