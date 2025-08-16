#!/usr/bin/env python3
"""
FastMCP Server for API Integration and Code Generation
Handles scenario-based API interactions and generates conversion code
"""

import json
import logging
import os
from typing import Dict, List, Any, Optional
from fastmcp import FastMCP
from neo4j import GraphDatabase
from datetime import datetime

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create FastMCP server
mcp = FastMCP("API Integration Agent")

# Global Neo4j driver
neo4j_driver = None

def initialize_neo4j():
    """Initialize Neo4j connection"""
    global neo4j_driver
    
    # Neo4j Aura Cloud Configuration
    neo4j_uri = os.getenv("NEO4J_URI", "neo4j+s://0df1d1c0.databases.neo4j.io")
    neo4j_user = os.getenv("NEO4J_USER", "neo4j")
    neo4j_password = os.getenv("NEO4J_PASSWORD", "15AVUGcczr8MBBnlaQSabket8bTZIxb0x2QhGeeFLB4")
    
    try:
        neo4j_driver = GraphDatabase.driver(neo4j_uri, auth=(neo4j_user, neo4j_password))
        # Test connection
        with neo4j_driver.session() as session:
            result = session.run("RETURN 1 as test")
            test_result = result.single()
            if test_result:
                logger.info("✅ Neo4j Aura connection established successfully")
                return True
    except Exception as e:
        logger.error(f"❌ Failed to connect to Neo4j: {e}")
        return False
    
    return False
    
    async def initialize(self):
        """Initialize MCP server with available tools"""
        try:
            self.tools = {
                "parse_openapi": {
                    "name": "parse_openapi",
                    "description": "Parse OpenAPI/Swagger specification and extract endpoints, schemas, and relationships",
                    "inputSchema": {
                        "type": "object",
                        "properties": {
                            "spec": {
                                "type": "object",
                                "description": "OpenAPI specification as JSON object"
                            },
                            "url": {
                                "type": "string",
                                "description": "URL to OpenAPI specification"
                            }
                        }
                    }
                },
                "create_graph": {
                    "name": "create_graph",
                    "description": "Create Neo4j graph from parsed API documentation",
                    "inputSchema": {
                        "type": "object",
                        "properties": {
                            "doc_id": {
                                "type": "string",
                                "description": "Document identifier"
                            },
                            "parsed_data": {
                                "type": "object",
                                "description": "Parsed document data"
                            }
                        },
                        "required": ["doc_id", "parsed_data"]
                    }
                },
                "query_graph": {
                    "name": "query_graph",
                    "description": "Execute Cypher query on the API documentation graph",
                    "inputSchema": {
                        "type": "object",
                        "properties": {
                            "query": {
                                "type": "string",
                                "description": "Cypher query to execute"
                            },
                            "parameters": {
                                "type": "object",
                                "description": "Query parameters"
                            }
                        },
                        "required": ["query"]
                    }
                },
                "get_endpoints": {
                    "name": "get_endpoints",
                    "description": "Get all API endpoints for a document",
                    "inputSchema": {
                        "type": "object",
                        "properties": {
                            "doc_id": {
                                "type": "string",
                                "description": "Document identifier"
                            },
                            "method": {
                                "type": "string",
                                "description": "Filter by HTTP method (optional)"
                            },
                            "tag": {
                                "type": "string",
                                "description": "Filter by tag (optional)"
                            }
                        },
                        "required": ["doc_id"]
                    }
                },
                "get_schemas": {
                    "name": "get_schemas",
                    "description": "Get all schemas for a document",
                    "inputSchema": {
                        "type": "object",
                        "properties": {
                            "doc_id": {
                                "type": "string",
                                "description": "Document identifier"
                            },
                            "schema_name": {
                                "type": "string",
                                "description": "Specific schema name (optional)"
                            }
                        },
                        "required": ["doc_id"]
                    }
                },
                "find_relationships": {
                    "name": "find_relationships",
                    "description": "Find relationships between API components",
                    "inputSchema": {
                        "type": "object",
                        "properties": {
                            "doc_id": {
                                "type": "string",
                                "description": "Document identifier"
                            },
                            "from_type": {
                                "type": "string",
                                "description": "Source node type (Endpoint, Schema, etc.)"
                            },
                            "to_type": {
                                "type": "string",
                                "description": "Target node type (optional)"
                            },
                            "relationship_type": {
                                "type": "string",
                                "description": "Specific relationship type (optional)"
                            }
                        },
                        "required": ["doc_id", "from_type"]
                    }
                },
                "analyze_api_complexity": {
                    "name": "analyze_api_complexity",
                    "description": "Analyze API complexity and provide metrics",
                    "inputSchema": {
                        "type": "object",
                        "properties": {
                            "doc_id": {
                                "type": "string",
                                "description": "Document identifier"
                            }
                        },
                        "required": ["doc_id"]
                    }
                },
                "generate_api_summary": {
                    "name": "generate_api_summary",
                    "description": "Generate a comprehensive summary of the API",
                    "inputSchema": {
                        "type": "object",
                        "properties": {
                            "doc_id": {
                                "type": "string",
                                "description": "Document identifier"
                            },
                            "include_examples": {
                                "type": "boolean",
                                "description": "Include usage examples in summary",
                                "default": False
                            }
                        },
                        "required": ["doc_id"]
                    }
                }
            }
            
            self.initialized = True
            logger.info("MCP server initialized with tools")
            
        except Exception as e:
            logger.error(f"Failed to initialize MCP server: {e}")
            raise
    
    async def handle_tool_call(self, tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
        """Handle tool execution requests"""
        if not self.initialized:
            raise Exception("MCP server not initialized")
        
        if tool_name not in self.tools:
            raise Exception(f"Unknown tool: {tool_name}")
        
        try:
            if tool_name == "parse_openapi":
                return await self._parse_openapi(arguments)
            elif tool_name == "create_graph":
                return await self._create_graph(arguments)
            elif tool_name == "query_graph":
                return await self._query_graph(arguments)
            elif tool_name == "get_endpoints":
                return await self._get_endpoints(arguments)
            elif tool_name == "get_schemas":
                return await self._get_schemas(arguments)
            elif tool_name == "find_relationships":
                return await self._find_relationships(arguments)
            elif tool_name == "analyze_api_complexity":
                return await self._analyze_api_complexity(arguments)
            elif tool_name == "generate_api_summary":
                return await self._generate_api_summary(arguments)
            else:
                raise Exception(f"Tool handler not implemented: {tool_name}")
                
        except Exception as e:
            logger.error(f"Tool execution error for {tool_name}: {e}")
            return {
                "success": False,
                "error": str(e)
            }
    
    async def _parse_openapi(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Parse OpenAPI specification"""
        from openapi_parser import OpenAPIParser
        
        parser = OpenAPIParser()
        
        if "spec" in args:
            result = await parser.parse_openapi(args["spec"])
        elif "url" in args:
            import requests
            response = requests.get(args["url"])
            spec = response.json()
            result = await parser.parse_openapi(spec)
        else:
            raise Exception("Either 'spec' or 'url' must be provided")
        
        return {
            "success": True,
            "data": result
        }
    
    async def _create_graph(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Create Neo4j graph"""
        from neo4j_service import Neo4jService
        
        neo4j_service = Neo4jService()
        await neo4j_service.initialize()
        
        await neo4j_service.create_document_graph(
            args["doc_id"],
            args["parsed_data"]
        )
        
        await neo4j_service.close()
        
        return {
            "success": True,
            "message": f"Graph created for document {args['doc_id']}"
        }
    
    async def _query_graph(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Execute graph query"""
        from neo4j_service import Neo4jService
        
        neo4j_service = Neo4jService()
        await neo4j_service.initialize()
        
        result = await neo4j_service.execute_query(
            args["query"],
            args.get("parameters", {})
        )
        
        await neo4j_service.close()
        
        return {
            "success": True,
            "data": result
        }
    
    async def _get_endpoints(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Get API endpoints"""
        from neo4j_service import Neo4jService
        
        neo4j_service = Neo4jService()
        await neo4j_service.initialize()
        
        query = """
        MATCH (d:Document {id: $doc_id})-[:HAS_ENDPOINT]->(e:Endpoint)
        """
        
        parameters = {"doc_id": args["doc_id"]}
        
        # Add filters
        if args.get("method"):
            query += " WHERE e.method = $method"
            parameters["method"] = args["method"]
        
        if args.get("tag"):
            if "WHERE" in query:
                query += " AND "
            else:
                query += " WHERE "
            query += "(e)-[:TAGGED_WITH]->(:Tag {name: $tag})"
            parameters["tag"] = args["tag"]
        
        query += " RETURN e ORDER BY e.path"
        
        result = await neo4j_service.execute_query(query, parameters)
        await neo4j_service.close()
        
        return {
            "success": True,
            "data": [record["e"] for record in result]
        }
    
    async def _get_schemas(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Get API schemas"""
        from neo4j_service import Neo4jService
        
        neo4j_service = Neo4jService()
        await neo4j_service.initialize()
        
        query = """
        MATCH (d:Document {id: $doc_id})-[:HAS_SCHEMA]->(s:Schema)
        """
        
        parameters = {"doc_id": args["doc_id"]}
        
        if args.get("schema_name"):
            query += " WHERE s.name = $schema_name"
            parameters["schema_name"] = args["schema_name"]
        
        query += " RETURN s ORDER BY s.name"
        
        result = await neo4j_service.execute_query(query, parameters)
        await neo4j_service.close()
        
        return {
            "success": True,
            "data": [record["s"] for record in result]
        }
    
    async def _find_relationships(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Find relationships between components"""
        from neo4j_service import Neo4jService
        
        neo4j_service = Neo4jService()
        await neo4j_service.initialize()
        
        query = f"""
        MATCH (d:Document {{id: $doc_id}})-[*0..2]-(from:{args['from_type']})
        """
        
        parameters = {"doc_id": args["doc_id"]}
        
        if args.get("to_type"):
            query += f"-[r]-(to:{args['to_type']})"
        else:
            query += "-[r]-(to)"
        
        if args.get("relationship_type"):
            query = query.replace("-[r]-", f"-[r:{args['relationship_type']}]-")
        
        query += " RETURN from, r, to, type(r) as rel_type"
        
        result = await neo4j_service.execute_query(query, parameters)
        await neo4j_service.close()
        
        return {
            "success": True,
            "data": result
        }
    
    async def _analyze_api_complexity(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Analyze API complexity"""
        from neo4j_service import Neo4jService
        
        neo4j_service = Neo4jService()
        await neo4j_service.initialize()
        
        # Get various metrics
        queries = {
            "endpoint_count": """
                MATCH (d:Document {id: $doc_id})-[:HAS_ENDPOINT]->(e:Endpoint)
                RETURN count(e) as count
            """,
            "schema_count": """
                MATCH (d:Document {id: $doc_id})-[:HAS_SCHEMA]->(s:Schema)
                RETURN count(s) as count
            """,
            "method_distribution": """
                MATCH (d:Document {id: $doc_id})-[:HAS_ENDPOINT]->(e:Endpoint)
                RETURN e.method as method, count(e) as count
                ORDER BY count DESC
            """,
            "tag_distribution": """
                MATCH (d:Document {id: $doc_id})-[:HAS_TAG]->(t:Tag)
                OPTIONAL MATCH (e:Endpoint)-[:TAGGED_WITH]->(t)
                RETURN t.name as tag, count(e) as endpoint_count
                ORDER BY endpoint_count DESC
            """,
            "parameter_complexity": """
                MATCH (d:Document {id: $doc_id})-[:HAS_ENDPOINT]->(e:Endpoint)
                OPTIONAL MATCH (e)-[:HAS_PARAMETER]->(p:Parameter)
                RETURN e.path as endpoint, count(p) as param_count
                ORDER BY param_count DESC
                LIMIT 10
            """,
            "schema_complexity": """
                MATCH (d:Document {id: $doc_id})-[:HAS_SCHEMA]->(s:Schema)
                OPTIONAL MATCH (s)-[:HAS_PROPERTY]->(prop:Property)
                RETURN s.name as schema, count(prop) as property_count
                ORDER BY property_count DESC
                LIMIT 10
            """
        }
        
        results = {}
        for metric_name, query in queries.items():
            try:
                result = await neo4j_service.execute_query(query, {"doc_id": args["doc_id"]})
                results[metric_name] = result
            except Exception as e:
                logger.warning(f"Could not compute {metric_name}: {e}")
                results[metric_name] = []
        
        await neo4j_service.close()
        
        # Calculate complexity score
        complexity_score = self._calculate_complexity_score(results)
        
        return {
            "success": True,
            "data": {
                "metrics": results,
                "complexity_score": complexity_score,
                "analysis": self._generate_complexity_analysis(results, complexity_score)
            }
        }
    
    def _calculate_complexity_score(self, metrics: Dict[str, Any]) -> float:
        """Calculate overall API complexity score"""
        score = 0.0
        
        # Endpoint count contribution (0-30 points)
        endpoint_count = metrics.get("endpoint_count", [{}])[0].get("count", 0)
        score += min(endpoint_count * 0.5, 30)
        
        # Schema count contribution (0-20 points)
        schema_count = metrics.get("schema_count", [{}])[0].get("count", 0)
        score += min(schema_count * 0.4, 20)
        
        # Parameter complexity (0-25 points)
        param_complexity = metrics.get("parameter_complexity", [])
        if param_complexity:
            avg_params = sum(item.get("param_count", 0) for item in param_complexity) / len(param_complexity)
            score += min(avg_params * 2, 25)
        
        # Schema complexity (0-25 points)
        schema_complexity = metrics.get("schema_complexity", [])
        if schema_complexity:
            avg_props = sum(item.get("property_count", 0) for item in schema_complexity) / len(schema_complexity)
            score += min(avg_props * 1.5, 25)
        
        return min(score, 100)
    
    def _generate_complexity_analysis(self, metrics: Dict[str, Any], score: float) -> str:
        """Generate human-readable complexity analysis"""
        if score < 30:
            level = "Low"
            description = "Simple API with few endpoints and schemas"
        elif score < 60:
            level = "Medium"
            description = "Moderately complex API with reasonable structure"
        else:
            level = "High"
            description = "Complex API with many endpoints and intricate relationships"
        
        endpoint_count = metrics.get("endpoint_count", [{}])[0].get("count", 0)
        schema_count = metrics.get("schema_count", [{}])[0].get("count", 0)
        
        return f"""
        Complexity Level: {level} (Score: {score:.1f}/100)
        
        {description}
        
        Key Metrics:
        - Total Endpoints: {endpoint_count}
        - Total Schemas: {schema_count}
        
        Recommendations:
        {"- Consider breaking down large schemas" if score > 70 else ""}
        {"- Group related endpoints with tags" if endpoint_count > 20 else ""}
        {"- Ensure consistent parameter patterns" if score > 50 else ""}
        """
    
    async def _generate_api_summary(self, args: Dict[str, Any]) -> Dict[str, Any]:
        """Generate API summary"""
        from neo4j_service import Neo4jService
        
        neo4j_service = Neo4jService()
        await neo4j_service.initialize()
        
        # Get document info
        doc_query = """
        MATCH (d:Document {id: $doc_id})
        RETURN d
        """
        
        doc_result = await neo4j_service.execute_query(doc_query, {"doc_id": args["doc_id"]})
        if not doc_result:
            raise Exception("Document not found")
        
        doc_info = doc_result[0]["d"]
        
        # Get summary statistics
        stats_queries = {
            "endpoints": "MATCH (d:Document {id: $doc_id})-[:HAS_ENDPOINT]->(e:Endpoint) RETURN count(e) as count",
            "schemas": "MATCH (d:Document {id: $doc_id})-[:HAS_SCHEMA]->(s:Schema) RETURN count(s) as count",
            "tags": "MATCH (d:Document {id: $doc_id})-[:HAS_TAG]->(t:Tag) RETURN count(t) as count"
        }
        
        stats = {}
        for stat_name, query in stats_queries.items():
            result = await neo4j_service.execute_query(query, {"doc_id": args["doc_id"]})
            stats[stat_name] = result[0]["count"] if result else 0
        
        # Get method distribution
        method_query = """
        MATCH (d:Document {id: $doc_id})-[:HAS_ENDPOINT]->(e:Endpoint)
        RETURN e.method as method, count(e) as count
        ORDER BY count DESC
        """
        
        method_dist = await neo4j_service.execute_query(method_query, {"doc_id": args["doc_id"]})
        
        # Get top tags
        tag_query = """
        MATCH (d:Document {id: $doc_id})-[:HAS_TAG]->(t:Tag)
        OPTIONAL MATCH (e:Endpoint)-[:TAGGED_WITH]->(t)
        RETURN t.name as tag, count(e) as endpoint_count
        ORDER BY endpoint_count DESC
        LIMIT 5
        """
        
        top_tags = await neo4j_service.execute_query(tag_query, {"doc_id": args["doc_id"]})
        
        await neo4j_service.close()
        
        # Build summary
        summary = {
            "document": {
                "title": doc_info.get("title", "Unknown API"),
                "description": doc_info.get("description", ""),
                "version": doc_info.get("version", "unknown"),
                "type": doc_info.get("type", "")
            },
            "statistics": stats,
            "method_distribution": {item["method"]: item["count"] for item in method_dist},
            "top_tags": [{
                "name": item["tag"],
                "endpoint_count": item["endpoint_count"]
            } for item in top_tags],
            "summary_text": self._generate_summary_text(doc_info, stats, method_dist, top_tags)
        }
        
        return {
            "success": True,
            "data": summary
        }
    
    def _generate_summary_text(self, doc_info: Dict, stats: Dict, method_dist: List, top_tags: List) -> str:
        """Generate human-readable summary text"""
        title = doc_info.get("title", "API")
        version = doc_info.get("version", "unknown")
        
        summary = f"""
        API Summary: {title} (v{version})
        
        Overview:
        - Total Endpoints: {stats.get('endpoints', 0)}
        - Total Schemas: {stats.get('schemas', 0)}
        - Tags: {stats.get('tags', 0)}
        
        HTTP Methods:
        """
        
        for item in method_dist[:5]:  # Top 5 methods
            summary += f"- {item['method']}: {item['count']} endpoints\n        "
        
        if top_tags:
            summary += f"""
        
        Main Categories:
        """
            for tag in top_tags[:3]:  # Top 3 tags
                summary += f"- {tag['tag']}: {tag['endpoint_count']} endpoints\n        "
        
        return summary.strip()
    
    def get_available_tools(self) -> List[Dict[str, Any]]:
        """Get list of available tools"""
        return list(self.tools.values())
    
    async def close(self):
        """Cleanup MCP server"""
        self.initialized = False
        logger.info("MCP server closed")
