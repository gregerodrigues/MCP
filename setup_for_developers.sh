#!/bin/bash

# =============================================================================
# Universal API Documentation Parser - Developer Setup Script
# =============================================================================

set -e  # Exit on any error

echo "🚀 Setting up Universal API Documentation Parser..."
echo "=================================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# Check if Docker is installed
check_docker() {
    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed. Please install Docker first:"
        echo "  - macOS: https://docs.docker.com/docker-for-mac/install/"
        echo "  - Windows: https://docs.docker.com/docker-for-windows/install/"
        echo "  - Linux: https://docs.docker.com/engine/install/"
        exit 1
    fi
    
    if ! command -v docker-compose &> /dev/null; then
        print_error "Docker Compose is not installed. Please install Docker Compose first:"
        echo "  - https://docs.docker.com/compose/install/"
        exit 1
    fi
    
    print_status "Docker and Docker Compose are installed"
}

# Check if Docker daemon is running
check_docker_daemon() {
    if ! docker info &> /dev/null; then
        print_error "Docker daemon is not running. Please start Docker first."
        exit 1
    fi
    print_status "Docker daemon is running"
}

# Setup environment file
setup_environment() {
    if [ ! -f ".env" ]; then
        if [ -f "env.example" ]; then
            cp env.example .env
            print_status "Created .env file from template"
            print_warning "Please edit .env file and add your ANTHROPIC_API_KEY"
            print_info "Get your API key from: https://console.anthropic.com/"
        else
            print_error "env.example file not found!"
            exit 1
        fi
    else
        print_status ".env file already exists"
    fi
}

# Check if API key is set
check_api_key() {
    if [ -f ".env" ]; then
        if grep -q "ANTHROPIC_API_KEY=your_anthropic_api_key_here" .env; then
            print_warning "ANTHROPIC_API_KEY is not set in .env file"
            print_info "The system will work with limited functionality (no PDF/AI processing)"
            read -p "Do you want to continue anyway? (y/N): " -n 1 -r
            echo
            if [[ ! $REPLY =~ ^[Yy]$ ]]; then
                echo "Please set your ANTHROPIC_API_KEY in .env file and run this script again."
                exit 1
            fi
        else
            print_status "ANTHROPIC_API_KEY is configured"
        fi
    fi
}

# Create necessary directories
create_directories() {
    mkdir -p uploads
    mkdir -p backend/uploads
    print_status "Created necessary directories"
}

# Build and start services
start_services() {
    print_info "Building and starting services (this may take a few minutes)..."
    
    # Stop any existing containers
    docker-compose down 2>/dev/null || true
    
    # Build and start services
    docker-compose up -d --build
    
    print_status "Services are starting up..."
}

# Wait for services to be ready
wait_for_services() {
    print_info "Waiting for services to be ready..."
    
    # Wait for backend
    echo -n "Waiting for backend..."
    for i in {1..30}; do
        if curl -s http://localhost:8000/ > /dev/null 2>&1; then
            echo " ✅"
            break
        fi
        echo -n "."
        sleep 2
    done
    
    # Wait for Neo4j
    echo -n "Waiting for Neo4j..."
    for i in {1..30}; do
        if curl -s http://localhost:7474/ > /dev/null 2>&1; then
            echo " ✅"
            break
        fi
        echo -n "."
        sleep 2
    done
    
    # Wait for frontend
    echo -n "Waiting for frontend..."
    for i in {1..30}; do
        if curl -s http://localhost:3000/ > /dev/null 2>&1; then
            echo " ✅"
            break
        fi
        echo -n "."
        sleep 2
    done
}

# Test the setup
test_setup() {
    print_info "Testing the setup..."
    
    # Test backend health
    if curl -s http://localhost:8000/ | grep -q "healthy"; then
        print_status "Backend is healthy"
    else
        print_error "Backend health check failed"
        return 1
    fi
    
    # Test database connection
    if curl -s http://localhost:8000/graph/stats | grep -q "success"; then
        print_status "Database connection is working"
    else
        print_error "Database connection failed"
        return 1
    fi
    
    # Test with sample file if it exists
    if [ -f "test_stripe_api.json" ]; then
        print_info "Testing with sample file..."
        if curl -s -X POST -F "file=@test_stripe_api.json" http://localhost:8000/upload | grep -q "success"; then
            print_status "Sample file upload test passed"
        else
            print_warning "Sample file upload test failed (but system is working)"
        fi
    fi
}

# Show final information
show_final_info() {
    echo ""
    echo "🎉 Setup Complete!"
    echo "=================="
    echo ""
    echo "🌐 Access your application:"
    echo "  • Frontend:     http://localhost:3000"
    echo "  • Backend API:  http://localhost:8000"
    echo "  • Neo4j Browser: http://localhost:7474"
    echo "    (username: neo4j, password: password123)"
    echo ""
    echo "📚 API Documentation: http://localhost:8000/docs"
    echo ""
    echo "🔧 Useful commands:"
    echo "  • View logs:        docker-compose logs -f"
    echo "  • Stop services:    docker-compose down"
    echo "  • Restart services: docker-compose restart"
    echo "  • Update services:  docker-compose pull && docker-compose up -d"
    echo ""
    echo "📁 Test with sample files:"
    echo "  curl -X POST -F \"file=@your-api-doc.pdf\" http://localhost:8000/upload"
    echo ""
    print_status "System is ready! 🚀"
}

# Main execution
main() {
    echo "Starting setup process..."
    echo ""
    
    check_docker
    check_docker_daemon
    setup_environment
    check_api_key
    create_directories
    start_services
    wait_for_services
    
    if test_setup; then
        show_final_info
    else
        print_error "Setup completed but some tests failed. Check the logs:"
        echo "docker-compose logs"
    fi
}

# Handle script interruption
trap 'echo ""; print_error "Setup interrupted"; exit 1' INT

# Run main function
main

echo ""
echo "Need help? Check the DEPLOYMENT_GUIDE.md file!"
echo ""
