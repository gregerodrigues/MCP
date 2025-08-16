"""
Universal Graph Service
Creates business-focused graphs with API relationships and dependencies
"""

import os
import logging
from typing import Dict, List, Any, Optional
import asyncio

from neo4j import AsyncGraphDatabase
from neo4j.exceptions import ServiceUnavailable, AuthError

logger = logging.getLogger(__name__)

class UniversalGraphService:
    """Service for creating business-focused knowledge graphs in Neo4j"""
    
    def __init__(self):
        self.driver = None
        self.uri = os.getenv("NEO4J_URI", "bolt://localhost:7687")
        self.user = os.getenv("NEO4J_USER", "neo4j")
        self.password = os.getenv("NEO4J_PASSWORD", "password123")
    
    async def initialize(self):
        """Initialize Neo4j connection"""
        try:
            self.driver = AsyncGraphDatabase.driver(
                self.uri,
                auth=(self.user, self.password)
            )
            
            await self.verify_connectivity()
            await self.setup_universal_schema()
            
            logger.info("Universal Graph Service initialized successfully")
            
        except Exception as e:
            logger.error(f"Failed to initialize Neo4j: {e}")
            raise
    
    async def verify_connectivity(self):
        """Verify database connectivity"""
        async with self.driver.session() as session:
            result = await session.run("RETURN 1 as test")
            record = await result.single()
            if record["test"] != 1:
                raise Exception("Neo4j connectivity test failed")
    
    async def setup_universal_schema(self):
        """Create company-centric schema constraints and indexes"""
        async with self.driver.session() as session:
            # Create constraints for unique identification
            constraints = [
                "CREATE CONSTRAINT IF NOT EXISTS FOR (c:Company) REQUIRE c.id IS UNIQUE",
                "CREATE CONSTRAINT IF NOT EXISTS FOR (e:Endpoint) REQUIRE e.id IS UNIQUE"
            ]
            
            for constraint in constraints:
                try:
                    await session.run(constraint)
                except Exception as e:
                    logger.warning(f"Could not create constraint: {e}")
            
            # Create indexes for performance
            indexes = [
                "CREATE INDEX IF NOT EXISTS FOR (c:Company) ON (c.name)",
                "CREATE INDEX IF NOT EXISTS FOR (c:Company) ON (c.domain)",
                "CREATE INDEX IF NOT EXISTS FOR (c:Company) ON (c.document_type)",
                "CREATE INDEX IF NOT EXISTS FOR (e:Endpoint) ON (e.method)",
                "CREATE INDEX IF NOT EXISTS FOR (e:Endpoint) ON (e.path)",
                "CREATE INDEX IF NOT EXISTS FOR (e:Endpoint) ON (e.method, e.path)",
                "CREATE INDEX IF NOT EXISTS FOR (e:Endpoint) ON (e.auth_required)",
                "CREATE INDEX IF NOT EXISTS FOR (e:Endpoint) ON (e.version)"
            ]
            
            for index in indexes:
                try:
                    await session.run(index)
                except Exception as e:
                    logger.warning(f"Could not create index: {e}")
    
    async def create_company_graph(self, doc_id: str, parsed_data: Dict[str, Any]):
        """Create company-centric graph from parsed document data"""
        try:
            async with self.driver.session() as session:
                tx = await session.begin_transaction()
                
                try:
                    # Extract or infer company information
                    company_info = self._extract_company_info(parsed_data)
                    
                    # Create company node (merged with document info)
                    company_id = await self._create_company_node(tx, doc_id, parsed_data, company_info)
                    
                    # Extract endpoints from OpenAPI spec first, then AI concepts as fallback
                    openapi_endpoints = parsed_data.get("openapi_endpoints", [])
                    concepts = parsed_data.get("ai_extracted_concepts", {})
                    ai_endpoints = concepts.get("endpoints", [])
                    
                    # Prefer OpenAPI endpoints if available, otherwise use AI-extracted endpoints
                    endpoints = openapi_endpoints if openapi_endpoints else ai_endpoints
                    
                    # Create endpoints with detailed properties
                    created_endpoints = await self._create_detailed_endpoints(tx, company_id, endpoints)
                    
                    # Create API dependencies between endpoints
                    dependencies = concepts.get("api_dependencies", [])
                    await self._create_endpoint_dependencies(tx, dependencies, created_endpoints)
                    
                    await tx.commit()
                    logger.info(f"Successfully created company graph for document {doc_id} with company {company_id}")
                    
                    return company_id
                    
                except Exception as e:
                    await tx.rollback()
                    logger.error(f"Error creating company graph for {doc_id}: {e}")
                    raise
                    
        except Exception as e:
            logger.error(f"Database error: {e}")
            raise
    
    def _extract_company_info(self, parsed_data: Dict[str, Any]) -> Dict[str, Any]:
        """Extract company information from parsed data"""
        metadata = parsed_data.get("metadata", {})
        concepts = parsed_data.get("ai_extracted_concepts", {})
        
        # Try to get company from AI concepts first
        companies = concepts.get("companies", [])
        if companies:
            company = companies[0]  # Take first company
            return {
                "name": company.get("name", "Unknown Company"),
                "domain": company.get("domain", ""),
                "industry": company.get("industry", ""),
                "api_base_url": company.get("api_base_url", "")
            }
        
        # Fallback: infer from document metadata or filename
        source_file = parsed_data.get("source_file", "")
        title = metadata.get("title", "")
        
        # Simple heuristics to extract company name
        company_name = "Unknown Company"
        if "stripe" in source_file.lower() or "stripe" in title.lower():
            company_name = "Stripe"
        elif "paypal" in source_file.lower() or "paypal" in title.lower():
            company_name = "PayPal"
        elif "github" in source_file.lower() or "github" in title.lower():
            company_name = "GitHub"
        elif "openai" in source_file.lower() or "openai" in title.lower():
            company_name = "OpenAI"
        
        return {
            "name": company_name,
            "domain": "",
            "industry": "",
            "api_base_url": ""
        }
    
    async def _create_company_node(self, tx, doc_id: str, parsed_data: Dict[str, Any], company_info: Dict[str, Any]) -> str:
        """Create company node with merged document information"""
        metadata = parsed_data.get("metadata", {})
        
        # Generate company ID from name
        company_id = company_info["name"].lower().replace(" ", "_").replace("-", "_")
        
        query = """
        MERGE (c:Company {id: $company_id})
        SET c.name = $name,
            c.domain = $domain,
            c.industry = $industry,
            c.api_base_url = $api_base_url,
            c.documentation_url = $documentation_url,
            c.source_file = $source_file,
            c.document_type = $document_type,
            c.document_title = $document_title,
            c.created_at = CASE WHEN c.created_at IS NULL THEN datetime() ELSE c.created_at END,
            c.updated_at = datetime(),
            c.processed_at = datetime()
        """
        
        await tx.run(query, {
            "company_id": company_id,
            "name": company_info["name"],
            "domain": company_info.get("domain", ""),
            "industry": company_info.get("industry", ""),
            "api_base_url": company_info.get("api_base_url", ""),
            "documentation_url": metadata.get("documentation_url", ""),
            "source_file": parsed_data.get("source_file", ""),
            "document_type": parsed_data.get("document_type", "UNKNOWN"),
            "document_title": metadata.get("title", "Unknown Document")
        })
        
        return company_id
    
    async def _create_detailed_endpoints(self, tx, company_id: str, endpoints: List[Dict[str, Any]]) -> Dict[str, str]:
        """Create detailed endpoint nodes with all properties"""
        created_endpoints = {}
        
        for endpoint in endpoints:
            # Generate unique endpoint ID
            method = endpoint.get("method", "GET").upper()
            path = endpoint.get("path", "")
            endpoint_id = f"{company_id}_{method}_{path}".replace("/", "_").replace("{", "").replace("}", "").replace("-", "_")
            
            # Prepare detailed properties
            query = """
            MATCH (c:Company {id: $company_id})
            MERGE (e:Endpoint {id: $endpoint_id})
            SET e.method = $method,
                e.path = $path,
                e.summary = $summary,
                e.description = $description,
                e.auth_required = $auth_required,
                e.auth_type = $auth_type,
                e.rate_limit = $rate_limit,
                e.path_parameters = $path_parameters,
                e.query_parameters = $query_parameters,
                e.request_body = $request_body,
                e.response_format = $response_format,
                e.response_codes = $response_codes,
                e.version = $version,
                e.deprecated = $deprecated,
                e.created_at = CASE WHEN e.created_at IS NULL THEN datetime() ELSE e.created_at END,
                e.updated_at = datetime()
            MERGE (c)-[:HAS_ENDPOINT]->(e)
            """
            
            # Convert complex objects to JSON strings
            import json
            
            await tx.run(query, {
                "company_id": company_id,
                "endpoint_id": endpoint_id,
                "method": method,
                "path": path,
                "summary": endpoint.get("summary", ""),
                "description": endpoint.get("description", ""),
                "auth_required": endpoint.get("auth_required", False),
                "auth_type": endpoint.get("auth_type", ""),
                "rate_limit": endpoint.get("rate_limit", ""),
                "path_parameters": json.dumps(endpoint.get("path_parameters", {})),
                "query_parameters": json.dumps(endpoint.get("query_parameters", {})),
                "request_body": json.dumps(endpoint.get("request_body", {})),
                "response_format": json.dumps(endpoint.get("response_format", {})),
                "response_codes": json.dumps(endpoint.get("response_codes", {})),
                "version": endpoint.get("version", "v1"),
                "deprecated": endpoint.get("deprecated", False)
            })
            
            # Store for dependency creation
            created_endpoints[path] = endpoint_id
            
            logger.info(f"Created endpoint: {method} {path} for company {company_id}")
        
        return created_endpoints
    
    async def _create_endpoint_dependencies(self, tx, dependencies: List[Dict[str, Any]], created_endpoints: Dict[str, str]):
        """Create API dependency relationships between endpoints"""
        
        for dep in dependencies:
            source_path = dep.get("source_endpoint", "")
            target_path = dep.get("target_endpoint", "")
            
            # Try to find endpoints by path
            source_id = created_endpoints.get(source_path)
            target_id = created_endpoints.get(target_path)
            
            if source_id and target_id:
                query = """
                MATCH (source:Endpoint {id: $source_id})
                MATCH (target:Endpoint {id: $target_id})
                MERGE (target)-[:DEPENDS_ON {
                    dependency_type: $dependency_type,
                    required_field: $required_field,
                    description: $description,
                    confidence: $confidence,
                    created_at: datetime()
                }]->(source)
                """
                
                await tx.run(query, {
                    "source_id": source_id,
                    "target_id": target_id,
                    "dependency_type": dep.get("dependency_type", "data_dependency"),
                    "required_field": dep.get("required_field", "unknown"),
                    "description": dep.get("description", "API dependency detected"),
                    "confidence": dep.get("confidence", 0.5)
                })
                
                logger.info(f"Created dependency: {target_path} depends on {source_path}")
            else:
                logger.warning(f"Could not create dependency between {target_path} and {source_path} - endpoints not found")
    
    async def get_company_endpoints(self, company_id: str) -> List[Dict[str, Any]]:
        """Get all endpoints for a company"""
        query = """
        MATCH (c:Company {id: $company_id})-[:HAS_ENDPOINT]->(e:Endpoint)
        RETURN c.name as company_name,
               c.api_base_url as api_base_url,
               e.id as endpoint_id,
               e.method as method,
               e.path as path,
               e.summary as summary,
               e.description as description,
               e.auth_required as auth_required,
               e.auth_type as auth_type,
               e.path_parameters as path_parameters,
               e.query_parameters as query_parameters,
               e.request_body as request_body,
               e.response_format as response_format,
               e.response_codes as response_codes,
               e.version as version,
               e.deprecated as deprecated,
               e.rate_limit as rate_limit
        ORDER BY e.path
        """
        
        async with self.driver.session() as session:
            result = await session.run(query, {"company_id": company_id})
            endpoints = []
            
            async for record in result:
                endpoints.append(dict(record))
            
            return endpoints
    
    async def get_api_dependencies(self, company_id: str) -> List[Dict[str, Any]]:
        """Get all API dependencies for a company"""
        query = """
        MATCH (c:Company {id: $company_id})-[:HAS_ENDPOINT]->(target:Endpoint)
        MATCH (target)-[dep:DEPENDS_ON]->(source:Endpoint)
        RETURN target.path as target_endpoint,
               source.path as source_endpoint,
               dep.dependency_type as dependency_type,
               dep.required_field as required_field,
               dep.description as description,
               dep.confidence as confidence
        ORDER BY dep.confidence DESC
        """
        
        async with self.driver.session() as session:
            result = await session.run(query, {"company_id": company_id})
            dependencies = []
            
            async for record in result:
                dependencies.append({
                    "target_endpoint": record["target_endpoint"],
                    "source_endpoint": record["source_endpoint"],
                    "dependency_type": record["dependency_type"],
                    "required_field": record["required_field"],
                    "description": record["description"],
                    "confidence": record["confidence"]
                })
            
            return dependencies
    
    async def get_company_graph_visualization(self, company_id: str) -> Dict[str, Any]:
        """Get company graph data optimized for visualization"""
        try:
            # Get company and its endpoints
            nodes_query = """
            MATCH (c:Company {id: $company_id})
            OPTIONAL MATCH (c)-[:HAS_ENDPOINT]->(e:Endpoint)
            RETURN c, collect(e) as endpoints
            """
            
            # Get relationships including dependencies
            edges_query = """
            MATCH (c:Company {id: $company_id})-[:HAS_ENDPOINT]->(e1:Endpoint)
            OPTIONAL MATCH (e1)-[dep:DEPENDS_ON]->(e2:Endpoint)
            RETURN e1, dep, e2
            """
            
            nodes_result = await self.execute_query(nodes_query, {"company_id": company_id})
            edges_result = await self.execute_query(edges_query, {"company_id": company_id})
            
            # Format for visualization
            nodes = []
            edges = []
            node_ids = set()
            
            # Process company and endpoints
            if nodes_result:
                record = nodes_result[0]
                company = record["c"]
                endpoints = record["endpoints"]
                
                # Add company node
                company_id = company.get("id")
                nodes.append({
                    "id": company_id,
                    "label": company.get("name", "Unknown Company"),
                    "group": "Company",
                    "title": f"Company: {company.get('name')}\nDomain: {company.get('domain')}\nAPI Base: {company.get('api_base_url')}",
                    "properties": dict(company),
                    "size": 40,
                    "color": "#e74c3c"
                })
                node_ids.add(company_id)
                
                # Add endpoint nodes
                for endpoint in endpoints:
                    if endpoint:  # Check if endpoint is not None
                        endpoint_id = endpoint.get("id")
                        method = endpoint.get("method", "GET")
                        path = endpoint.get("path", "")
                        
                        nodes.append({
                            "id": endpoint_id,
                            "label": f"{method} {path}",
                            "group": "Endpoint",
                            "title": f"Endpoint: {method} {path}\nAuth Required: {endpoint.get('auth_required', False)}\nSummary: {endpoint.get('summary', '')}",
                            "properties": dict(endpoint),
                            "size": 25,
                            "color": "#2ecc71"
                        })
                        node_ids.add(endpoint_id)
                        
                        # Add company -> endpoint edge
                        edges.append({
                            "id": f"{company_id}-HAS_ENDPOINT-{endpoint_id}",
                            "from": company_id,
                            "to": endpoint_id,
                            "label": "HAS_ENDPOINT",
                            "arrows": "to",
                            "color": "#3498db",
                            "width": 2
                        })
            
            # Process dependencies
            for record in edges_result:
                if record["dep"]:  # Check if dependency exists
                    e1 = record["e1"]
                    e2 = record["e2"]
                    dep = record["dep"]
                    
                    e1_id = e1.get("id")
                    e2_id = e2.get("id")
                    
                    if e1_id in node_ids and e2_id in node_ids:
                        edges.append({
                            "id": f"{e1_id}-DEPENDS_ON-{e2_id}",
                            "from": e1_id,
                            "to": e2_id,
                            "label": "DEPENDS_ON",
                            "arrows": "to",
                            "color": "#e74c3c",
                            "width": 4,
                            "dashes": True,
                            "title": f"Dependency: {dep.get('description', '')}\nRequired Field: {dep.get('required_field', '')}"
                        })
            
            return {
                "nodes": nodes,
                "edges": edges,
                "stats": {
                    "node_count": len(nodes),
                    "edge_count": len(edges),
                    "dependency_count": len([e for e in edges if "DEPENDS_ON" in e["label"]])
                }
            }
            
        except Exception as e:
            logger.error(f"Visualization error: {e}")
            raise
    
    async def get_all_companies(self) -> List[Dict[str, Any]]:
        """Get all companies in the database"""
        query = """
        MATCH (c:Company)
        RETURN c.id as id,
               c.name as name,
               c.domain as domain,
               c.api_base_url as api_base_url,
               c.document_type as document_type,
               c.source_file as source_file
        ORDER BY c.name
        """
        
        async with self.driver.session() as session:
            result = await session.run(query)
            companies = []
            
            async for record in result:
                companies.append(dict(record))
            
            return companies
    
    async def execute_query(self, query: str, parameters: Dict[str, Any] = None) -> List[Dict[str, Any]]:
        """Execute Cypher query"""
        try:
            async with self.driver.session() as session:
                result = await session.run(query, parameters or {})
                records = await result.data()
                return records
        except Exception as e:
            logger.error(f"Query execution error: {e}")
            raise
    
    async def clear_all_data(self):
        """Clear all data from the Neo4j database"""
        try:
            async with self.driver.session() as session:
                # Delete all relationships first
                await session.run("MATCH ()-[r]-() DELETE r")
                logger.info("Deleted all relationships")
                
                # Delete all nodes
                await session.run("MATCH (n) DELETE n")
                logger.info("Deleted all nodes")
                
                # Drop all constraints and indexes
                try:
                    # Get all constraints and drop them
                    result = await session.run("SHOW CONSTRAINTS")
                    constraints = await result.data()
                    for constraint in constraints:
                        constraint_name = constraint.get('name')
                        if constraint_name:
                            await session.run(f"DROP CONSTRAINT {constraint_name}")
                            logger.info(f"Dropped constraint: {constraint_name}")
                except Exception as e:
                    logger.warning(f"Could not drop some constraints: {e}")
                
                try:
                    # Get all indexes and drop them
                    result = await session.run("SHOW INDEXES")
                    indexes = await result.data()
                    for index in indexes:
                        index_name = index.get('name')
                        if index_name and not index_name.startswith('__'):  # Skip system indexes
                            await session.run(f"DROP INDEX {index_name}")
                            logger.info(f"Dropped index: {index_name}")
                except Exception as e:
                    logger.warning(f"Could not drop some indexes: {e}")
                
                logger.info("Successfully cleared all data from Neo4j database")
                
        except Exception as e:
            logger.error(f"Error clearing database: {e}")
            raise

    async def close(self):
        """Close database connection"""
        if self.driver:
            await self.driver.close()
            logger.info("Universal Graph Service connection closed")
