# Universal Business Document Parser & Graph Generator

A powerful AI-driven system for parsing ANY document type and automatically discovering business relationships, API dependencies, and integration patterns using Anthropic Claude, Neo4j, and modern web technologies.

## 🌟 Key Features

- **Universal Document Support**: Parse PDFs, JSON, HTML, Markdown, text files - ANY business document
- **AI-Powered Extraction**: Uses Anthropic Claude to intelligently extract business concepts and relationships
- **API Dependency Detection**: Automatically discovers nested API dependencies (API A needs data from API B)
- **Business-Focused Graph**: Creates graphs focused on companies, APIs, endpoints, and their business relationships
- **Interactive Visualization**: Explore business relationships with dependency highlighting
- **Smart Fallback**: Pattern-based extraction when AI is unavailable
- **Cost Efficient**: Optimized for your $50 Anthropic credit (3,000+ documents!)
- **MCP Integration**: Built-in Model Context Protocol for advanced AI workflows

## 🏗️ AI-Powered Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Frontend│    │  FastAPI Backend│    │   Business Graph│
│                 │    │                 │    │     (Neo4j)     │
│ • Upload UI     │◄──►│ • Universal     │◄──►│ • Companies     │
│ • Visualization │    │   Parser        │    │ • API Services  │
│ • Dependencies  │    │ • AI Extraction │    │ • Endpoints     │
│ • Analysis      │    │ • Graph Builder │    │ • Dependencies  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌─────────────────┐
                       │  Anthropic AI   │
                       │                 │
                       │ • Claude 3.5    │
                       │ • Concept       │
                       │   Extraction    │
                       │ • Relationship  │
                       │   Discovery     │
                       └─────────────────┘
                                │
                                ▼
                       ┌─────────────────┐
                       │   Docling       │
                       │                 │
                       │ • PDF Parsing   │
                       │ • OCR Support   │
                       │ • Multi-format  │
                       └─────────────────┘
```

## 🚀 Quick Start

### Prerequisites

- Docker and Docker Compose
- **Anthropic API Key** (for AI-powered extraction)
- Git

### Installation

1. **Get your Anthropic API Key**

   - Visit https://console.anthropic.com/
   - Sign up and get your API key
   - You have $50 in credits - perfect for this project!

2. **Clone and setup**

   ```bash
   git clone <repository-url>
   cd mcp_hackathon

   # Set your API key
   export ANTHROPIC_API_KEY="your_api_key_here"

   # Run automated setup
   ./setup.sh
   ```

3. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - Neo4j Browser: http://localhost:7474 (neo4j/password123)

### Manual Setup (Alternative)

If you prefer manual setup:

1. **Start services**

   ```bash
   docker-compose up -d --build
   ```

2. **Wait for services to be ready** (usually 1-2 minutes)

3. **Access the applications** at the URLs above

## 📖 Usage Guide

### 1. Upload Documents

Navigate to the Upload page and:

- **Drag & Drop**: Drag files directly onto the upload area
- **File Browser**: Click to select files from your computer
- **URL Import**: Import OpenAPI specs directly from URLs

**Supported Formats:**

- `.json` - OpenAPI/Swagger JSON specifications
- `.yaml/.yml` - OpenAPI/Swagger YAML specifications
- `.pdf` - PDF documents (parsed with Docling AI)
- `.md` - Markdown documentation
- `.txt` - Plain text files

### 2. Explore the Graph

After uploading, view your API structure as an interactive graph:

- **Filter by Type**: Focus on specific node types (Endpoints, Schemas, etc.)
- **Interactive Navigation**: Click and drag nodes, zoom in/out
- **Node Details**: Click nodes to see detailed information
- **Relationship Exploration**: Follow connections between API components

### 3. Analyze API Complexity

Get detailed insights into your API:

- **Complexity Scoring**: Automated complexity assessment
- **Method Distribution**: See which HTTP methods are most used
- **Tag Analysis**: Understand API categorization
- **Endpoint Complexity**: Identify endpoints with many parameters
- **Schema Analysis**: Find complex data structures

### 4. Query the Graph

Use the backend API to run custom Cypher queries:

```bash
curl -X POST http://localhost:8000/graph/query \
  -H "Content-Type: application/json" \
  -d '{
    "query": "MATCH (e:Endpoint)-[:USES_REQUEST_SCHEMA]->(s:Schema) RETURN e.path, s.name LIMIT 10",
    "parameters": {}
  }'
```

## 🛠️ Development

### Backend Development

```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend Development

```bash
cd frontend
npm install
npm start
```

### Neo4j Development

Access Neo4j Browser at http://localhost:7474 with credentials `neo4j/password123`.

Example queries:

```cypher
// Find all endpoints
MATCH (e:Endpoint) RETURN e LIMIT 25

// Find schema relationships
MATCH (e:Endpoint)-[r]->(s:Schema) RETURN e, r, s

// Analyze API complexity
MATCH (e:Endpoint)
OPTIONAL MATCH (e)-[:HAS_PARAMETER]->(p:Parameter)
RETURN e.path, e.method, count(p) as param_count
ORDER BY param_count DESC
```

## 📁 Project Structure

```
mcp_hackathon/
├── backend/                 # Python FastAPI backend
│   ├── main.py             # Main application entry point
│   ├── openapi_parser.py   # OpenAPI specification parser
│   ├── neo4j_service.py    # Neo4j database service
│   ├── mcp_server.py       # MCP server implementation
│   └── requirements.txt    # Python dependencies
├── frontend/               # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── App.js         # Main application component
│   │   └── index.js       # Application entry point
│   └── package.json       # Node.js dependencies
├── APi_documentations/     # Sample API documents
│   └── sell_logistics_v1_oas3.json  # eBay API example
├── docker-compose.yml      # Docker services configuration
├── setup.sh               # Automated setup script
└── README.md              # This file
```

## 🔧 Configuration

### Environment Variables

Create a `.env` file (copied from `.env.example`):

```bash
# Neo4j Configuration
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=password123

# Server Configuration
SERVER_HOST=0.0.0.0
SERVER_PORT=8000

# File Upload Configuration
MAX_FILE_SIZE=50MB
UPLOAD_DIR=./uploads

# Logging
LOG_LEVEL=INFO
```

### Docker Configuration

The `docker-compose.yml` file defines three services:

- **neo4j**: Graph database with APOC plugins
- **backend**: Python FastAPI application
- **frontend**: React development server

## 🎯 Use Cases

### 1. API Documentation Analysis

- Upload your OpenAPI specs to understand API structure
- Identify complex endpoints and schemas
- Analyze API design patterns

### 2. Legacy API Discovery

- Parse PDF documentation from legacy systems
- Extract API information using AI-powered document processing
- Build modern documentation from old formats

### 3. API Governance

- Assess API complexity across your organization
- Identify inconsistencies in API design
- Track API evolution over time

### 4. Integration Planning

- Visualize API dependencies and relationships
- Understand data flow between endpoints
- Plan integration strategies

## 🤖 MCP Integration

The system includes a built-in MCP server that provides tools for:

- **Document Parsing**: Extract structured data from various formats
- **Graph Operations**: Create and query knowledge graphs
- **API Analysis**: Automated complexity assessment
- **Relationship Discovery**: Find connections between API components

### Available MCP Tools

- `parse_openapi`: Parse OpenAPI specifications
- `create_graph`: Build Neo4j graphs from parsed data
- `query_graph`: Execute Cypher queries
- `get_endpoints`: Retrieve API endpoints
- `get_schemas`: Get schema definitions
- `find_relationships`: Discover component relationships
- `analyze_api_complexity`: Assess API complexity
- `generate_api_summary`: Create comprehensive summaries

## 🔍 Example: eBay Logistics API

The project includes the eBay Logistics API specification as an example. After setup:

1. Upload `APi_documentations/sell_logistics_v1_oas3.json`
2. Explore the generated graph showing:
   - 5 main endpoints (shipment operations, shipping quotes)
   - Complex schema relationships
   - Parameter dependencies
   - Response structures

## 🐛 Troubleshooting

### Common Issues

**Services won't start:**

```bash
docker-compose down
docker-compose up -d --build
```

**Neo4j connection issues:**

- Wait 30-60 seconds for Neo4j to fully initialize
- Check logs: `docker-compose logs neo4j`

**Frontend build issues:**

```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
```

**Backend import errors:**

```bash
cd backend
pip install -r requirements.txt --force-reinstall
```

### Logs and Debugging

View service logs:

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f neo4j
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- **Docling**: AI-powered document conversion toolkit
- **Neo4j**: Graph database platform
- **FastAPI**: Modern Python web framework
- **React**: Frontend JavaScript library
- **Material-UI**: React component library
- **vis.js**: Network visualization library

## 📞 Support

For issues and questions:

1. Check the troubleshooting section
2. Review Docker logs
3. Create an issue on the repository

---

**Happy API exploring! 🚀**
