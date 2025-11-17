#!/bin/bash

# LandLedger Database Setup Script
# This script helps you set up the PostgreSQL database

echo "=========================================="
echo "LandLedger Database Setup"
echo "=========================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if psql is installed
if ! command -v psql &> /dev/null; then
    echo -e "${RED}Error: psql command not found.${NC}"
    echo "Please install PostgreSQL first."
    echo "On macOS: brew install postgresql"
    exit 1
fi

# Prompt for database credentials
echo -e "${YELLOW}Enter your PostgreSQL credentials:${NC}"
read -p "Username [postgres]: " DB_USER
DB_USER=${DB_USER:-postgres}

read -p "Database name [landledger]: " DB_NAME
DB_NAME=${DB_NAME:-landledger}

read -sp "Password: " DB_PASSWORD
echo ""

read -p "Host [localhost]: " DB_HOST
DB_HOST=${DB_HOST:-localhost}

read -p "Port [5432]: " DB_PORT
DB_PORT=${DB_PORT:-5432}

echo ""
echo -e "${YELLOW}Creating tables in database: ${DB_NAME}${NC}"
echo ""

# Set PGPASSWORD environment variable for non-interactive password
export PGPASSWORD=$DB_PASSWORD

# Run the SQL script
psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f "$(dirname "$0")/create_tables.sql"

if [ $? -eq 0 ]; then
    echo ""
    echo -e "${GREEN}✅ Database setup completed successfully!${NC}"
    echo ""
    echo "Next steps:"
    echo "1. Update lib/db-constants.ts with your credentials:"
    echo "   USER: $DB_USER"
    echo "   HOST: $DB_HOST"
    echo "   DATABASE: $DB_NAME"
    echo "   PASSWORD: [your password]"
    echo "   PORT: $DB_PORT"
    echo ""
    echo "2. Test the connection by starting your Next.js app"
else
    echo ""
    echo -e "${RED}❌ Database setup failed!${NC}"
    echo "Please check the error messages above and try again."
    exit 1
fi

# Unset password
unset PGPASSWORD

