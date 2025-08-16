#!/bin/bash

# =============================================================================
# Create Distribution Package for Sharing
# =============================================================================

echo "📦 Creating distribution package..."

# Create distribution directory
mkdir -p dist
cd dist

# Copy essential files
echo "📋 Copying essential files..."
cp ../README.md .
cp ../DEPLOYMENT_GUIDE.md .
cp ../SHARING_PACKAGE.md .
cp ../docker-compose.yml .
cp ../setup_for_developers.sh .
cp ../env.example .

# Copy source code directories
echo "💻 Copying source code..."
cp -r ../backend .
cp -r ../frontend .

# Copy sample files
echo "📄 Copying sample files..."
mkdir -p samples
cp ../test_stripe_api.json samples/
cp ../test_api_spec.json samples/
cp -r ../APi_documentations samples/

# Create .gitignore for the package
cat > .gitignore << 'EOF'
# Environment files
.env
.env.local
.env.production

# Dependencies
node_modules/
__pycache__/
*.pyc
*.pyo

# Build outputs
build/
dist/
*.egg-info/

# IDE files
.vscode/
.idea/
*.swp
*.swo

# OS files
.DS_Store
Thumbs.db

# Uploads and data
uploads/*
!uploads/.gitkeep

# Logs
*.log
logs/

# Docker volumes
neo4j_data/
neo4j_logs/
EOF

# Create uploads directory with gitkeep
mkdir -p backend/uploads
touch backend/uploads/.gitkeep

# Remove unnecessary files from copied directories
echo "🧹 Cleaning up..."
find . -name "__pycache__" -type d -exec rm -rf {} + 2>/dev/null || true
find . -name "*.pyc" -delete 2>/dev/null || true
find . -name ".DS_Store" -delete 2>/dev/null || true
find . -name "node_modules" -type d -exec rm -rf {} + 2>/dev/null || true

# Make scripts executable
chmod +x setup_for_developers.sh

# Create archive
cd ..
echo "📦 Creating archive..."
tar -czf api-doc-parser-distribution.tar.gz -C dist .

echo "✅ Distribution package created: api-doc-parser-distribution.tar.gz"
echo ""
echo "📤 To share with other developers:"
echo "1. Send them the file: api-doc-parser-distribution.tar.gz"
echo "2. Tell them to extract it: tar -xzf api-doc-parser-distribution.tar.gz"
echo "3. Tell them to run: ./setup_for_developers.sh"
echo ""
echo "🌐 Or upload to GitHub and share the repository URL"
echo ""

# Show package contents
echo "📋 Package contents:"
tar -tzf api-doc-parser-distribution.tar.gz | head -20
echo "... and more"

# Clean up
rm -rf dist

echo ""
echo "🎉 Ready to share! 🚀"
