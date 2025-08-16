# 🚀 Universal API Documentation Parser - Deployment Guide

## 📋 **Overview**

This system automatically parses any API documentation (PDF, JSON, OpenAPI, HTML, Markdown) and generates intelligent business-focused knowledge graphs using AI. It extracts:

- **API Endpoints** with detailed schemas
- **Business Relationships** and dependencies
- **Company Information** and services
- **Request/Response Formats** with field types
- **Authentication Requirements**

## 🏗️ **System Architecture**

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │    Backend      │    │    Neo4j        │
│   (React)       │◄──►│   (FastAPI)     │◄──►│   Database      │
│   Port 3000     │    │   Port 8000     │    │   Port 7474     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │   AI Services   │
                    │  (Anthropic)    │
                    │   + Docling     │
                    └─────────────────┘
```

## 🛠️ **Prerequisites**

### System Requirements

- **Docker & Docker Compose** (recommended)
- **Node.js 18+** (for frontend development)
- **Python 3.9+** (for backend development)
- **4GB+ RAM** (for Neo4j and AI processing)

### API Keys Required

- **Anthropic API Key** (for AI processing) - Get from: https://console.anthropic.com/
- **Optional**: Other AI providers can be added

## 🚀 **Quick Start (Docker - Recommended)**

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd mcp_hackathon
```

### 2. Setup Environment Variables

```bash
# Copy environment template
cp .env.example .env

# Edit .env file with your API keys
nano .env
```

### 3. Start All Services

```bash
# Start everything with Docker Compose
docker-compose up -d

# Check if all services are running
docker-compose ps
```

### 4. Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **Neo4j Browser**: http://localhost:7474 (username: neo4j, password: password123)

## 📁 **Manual Setup (Development)**

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set environment variables
export ANTHROPIC_API_KEY="your-api-key-here"
export NEO4J_URI="bolt://localhost:7687"
export NEO4J_USER="neo4j"
export NEO4J_PASSWORD="password123"

# Start backend
python main.py
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm start
```

### Neo4j Setup

```bash
# Using Docker
docker run -d \
  --name neo4j \
  -p 7474:7474 -p 7687:7687 \
  -e NEO4J_AUTH=neo4j/password123 \
  -e NEO4J_PLUGINS='["apoc"]' \
  neo4j:5.14-community
```

## 🔧 **Configuration**

### Environment Variables (.env)

```bash
# AI Configuration
ANTHROPIC_API_KEY=your_anthropic_api_key_here

# Neo4j Configuration
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=password123

# Backend Configuration
BACKEND_HOST=0.0.0.0
BACKEND_PORT=8000

# Frontend Configuration
REACT_APP_API_URL=http://localhost:8000
```

### Docker Compose Configuration

The `docker-compose.yml` file includes:

- **Backend**: FastAPI server with all dependencies
- **Frontend**: React development server
- **Neo4j**: Graph database with APOC plugins
- **Volumes**: Persistent data storage

## 📊 **Usage Examples**

### 1. Upload OpenAPI Specification

```bash
curl -X POST -F "file=@api-spec.json" http://localhost:8000/upload
```

### 2. Upload PDF Documentation

```bash
curl -X POST -F "file=@api-docs.pdf" http://localhost:8000/upload
```

### 3. Query Generated Graph

```bash
curl -X POST http://localhost:8000/graph/query \
  -H "Content-Type: application/json" \
  -d '{"query": "MATCH (c:Company)-[:HAS_ENDPOINT]->(e:Endpoint) RETURN c.name, e.method, e.path LIMIT 10"}'
```

### 4. Get Company Endpoints

```bash
curl http://localhost:8000/companies/stripe/endpoints
```

## 🔍 **Supported File Types**

| File Type     | Extension    | Processing Method       |
| ------------- | ------------ | ----------------------- |
| OpenAPI Spec  | .json, .yaml | Direct schema parsing   |
| PDF Documents | .pdf         | Docling + AI extraction |
| HTML Pages    | .html        | Text extraction + AI    |
| Markdown      | .md          | Direct parsing + AI     |
| Plain Text    | .txt         | AI extraction           |

## 🏢 **Generated Graph Schema**

### Node Types

- **Company**: Organizations providing APIs
- **Endpoint**: API endpoints with full schemas
- **System**: Business systems and services
- **DataConcept**: Key data entities
- **IntegrationPattern**: API interaction patterns

### Relationship Types

- **HAS_ENDPOINT**: Company → Endpoint
- **DEPENDS_ON**: Endpoint → Endpoint
- **PROVIDES**: Company → System
- **USES**: System → DataConcept

## 🚨 **Troubleshooting**

### Common Issues

#### 1. Neo4j Connection Failed

```bash
# Check Neo4j status
docker logs neo4j

# Restart Neo4j
docker restart neo4j
```

#### 2. Frontend Can't Connect to Backend

```bash
# Check backend logs
docker logs api-doc-backend

# Verify backend is running
curl http://localhost:8000/
```

#### 3. AI Processing Fails

```bash
# Check if ANTHROPIC_API_KEY is set
echo $ANTHROPIC_API_KEY

# Check backend logs for AI errors
docker logs api-doc-backend | grep -i anthropic
```

#### 4. File Upload Fails

```bash
# Check file permissions
ls -la uploads/

# Check disk space
df -h
```

### Performance Optimization

- **Memory**: Increase Docker memory limit to 4GB+
- **AI Processing**: Large PDFs may take 30-60 seconds
- **Neo4j**: Adjust heap size in docker-compose.yml

## 🔐 **Security Considerations**

### Production Deployment

1. **Change default passwords**
2. **Use environment-specific API keys**
3. **Enable HTTPS/TLS**
4. **Restrict file upload sizes**
5. **Add authentication/authorization**

### Recommended Production Setup

```bash
# Use production environment
cp .env.production .env

# Use secure passwords
NEO4J_PASSWORD=your_secure_password_here

# Enable HTTPS
BACKEND_HTTPS=true
FRONTEND_HTTPS=true
```

## 📈 **Scaling & Extensions**

### Horizontal Scaling

- **Backend**: Deploy multiple FastAPI instances behind load balancer
- **Neo4j**: Use Neo4j Cluster for high availability
- **Frontend**: Deploy to CDN (Netlify, Vercel, CloudFront)

### Adding New File Types

1. Add parser in `universal_parser.py`
2. Update file type validation
3. Add extraction logic
4. Test with sample files

### Adding New AI Providers

1. Extend `_extract_ai_concepts()` method
2. Add provider-specific configuration
3. Update environment variables

## 📚 **API Documentation**

### Backend Endpoints

- `GET /` - Health check
- `POST /upload` - Upload and parse documents
- `GET /companies` - List all companies
- `GET /companies/{id}/endpoints` - Get company endpoints
- `GET /companies/{id}/visualization` - Get graph visualization
- `POST /graph/query` - Execute custom Cypher queries
- `DELETE /graph/clear` - Clear all data

### Frontend Routes

- `/` - Main upload and visualization page
- `/dashboard` - Document management dashboard
- `/upload` - File upload interface
- `/graph/{docId}` - Graph visualization
- `/analysis/{docId}` - API analysis

## 🤝 **Contributing**

### Development Setup

```bash
# Clone repository
git clone <repo-url>
cd mcp_hackathon

# Setup development environment
./setup.sh

# Run tests
npm test
python -m pytest
```

### Code Structure

```
mcp_hackathon/
├── backend/                 # FastAPI backend
│   ├── main.py             # Main application
│   ├── universal_parser.py # Document parsing
│   ├── universal_graph_service.py # Neo4j operations
│   └── requirements.txt    # Python dependencies
├── frontend/               # React frontend
│   ├── src/components/     # React components
│   └── package.json        # Node dependencies
├── docker-compose.yml      # Container orchestration
└── README.md              # Project documentation
```

## 📞 **Support**

### Getting Help

1. **Check logs**: `docker-compose logs`
2. **Review troubleshooting**: See section above
3. **GitHub Issues**: Report bugs and feature requests
4. **Documentation**: Check API docs at http://localhost:8000/docs

### Monitoring

- **Backend Health**: http://localhost:8000/
- **Database Stats**: http://localhost:8000/graph/stats
- **Neo4j Browser**: http://localhost:7474

---

## 🎯 **Quick Test**

After setup, test with the included sample file:

```bash
curl -X POST -F "file=@test_stripe_api.json" http://localhost:8000/upload
```

Then visit http://localhost:3000 to see the generated graph!
