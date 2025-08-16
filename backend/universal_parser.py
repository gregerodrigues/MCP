"""
Universal Document Parser
Parses any document type and extracts business concepts and API relationships using AI
"""

import json
import logging
import re
import os
from typing import Dict, List, Any, Optional
from pathlib import Path
import asyncio

from docling.document_converter import DocumentConverter
from docling.datamodel.pipeline_options import PdfPipelineOptions
import anthropic

logger = logging.getLogger(__name__)

class UniversalParser:
    """Universal parser for extracting business concepts from any document using AI"""
    
    def __init__(self):
        self.document_converter = DocumentConverter()
        # Initialize Anthropic client if API key is available
        self.anthropic_client = None
        if os.getenv("ANTHROPIC_API_KEY"):
            self.anthropic_client = anthropic.Anthropic(
                api_key=os.getenv("ANTHROPIC_API_KEY")
            )
    
    async def parse_document(self, file_path: str, file_type: str) -> Dict[str, Any]:
        """Parse any document and extract structured business data"""
        try:
            # First, extract raw content based on file type
            raw_data = await self._extract_raw_content(file_path, file_type)
            
            # Then use AI to extract business concepts and relationships
            if self.anthropic_client:
                ai_concepts = await self._extract_ai_concepts(raw_data["content"])
                raw_data["ai_extracted_concepts"] = ai_concepts
            else:
                # Fallback to pattern-based extraction
                raw_data["ai_extracted_concepts"] = await self._extract_pattern_concepts(raw_data["content"])
            
            return raw_data
                
        except Exception as e:
            logger.error(f"Error parsing document {file_path}: {e}")
            raise
    
    async def _extract_raw_content(self, file_path: str, file_type: str) -> Dict[str, Any]:
        """Extract raw content from different file types"""
        
        if file_type.lower() == '.pdf':
            return await self._parse_pdf(file_path)
        elif file_type.lower() == '.json':
            return await self._parse_json(file_path)
        elif file_type.lower() in ['.html', '.htm']:
            return await self._parse_html(file_path)
        elif file_type.lower() in ['.md', '.txt']:
            return await self._parse_text(file_path)
        else:
            # Try to parse as text
            return await self._parse_text(file_path)
    
    async def _parse_pdf(self, file_path: str) -> Dict[str, Any]:
        """Parse PDF using Docling"""
        try:
            pipeline_options = PdfPipelineOptions()
            pipeline_options.do_ocr = True
            pipeline_options.do_table_structure = True
            
            result = self.document_converter.convert(file_path, pipeline_options=pipeline_options)
            content = result.document.export_to_markdown()
            
            return {
                "document_type": "PDF",
                "source_file": file_path,
                "content": content,
                "metadata": {
                    "pages": len(result.document.pages) if hasattr(result.document, 'pages') else 0,
                    "title": result.document.name or Path(file_path).name
                }
            }
        except Exception as e:
            logger.error(f"Error parsing PDF {file_path}: {e}")
            raise
    
    async def _parse_json(self, file_path: str) -> Dict[str, Any]:
        """Parse JSON file"""
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                json_data = json.load(f)
            
            # Convert to readable text for AI analysis
            content = json.dumps(json_data, indent=2)
            
            # If it's an OpenAPI spec, extract detailed endpoint information
            openapi_endpoints = []
            if self._is_openapi_spec(json_data):
                openapi_endpoints = self._extract_openapi_endpoints(json_data)
            
            return {
                "document_type": "JSON",
                "source_file": file_path,
                "content": content,
                "structured_data": json_data,
                "openapi_endpoints": openapi_endpoints,  # Add extracted endpoints
                "metadata": {
                    "is_openapi": self._is_openapi_spec(json_data),
                    "title": json_data.get('info', {}).get('title') or Path(file_path).name
                }
            }
        except Exception as e:
            logger.error(f"Error parsing JSON {file_path}: {e}")
            raise
    
    async def _parse_html(self, file_path: str) -> Dict[str, Any]:
        """Parse HTML file"""
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                html_content = f.read()
            
            # Strip HTML tags for text analysis
            text_content = re.sub(r'<[^>]+>', ' ', html_content)
            text_content = re.sub(r'\s+', ' ', text_content).strip()
            
            return {
                "document_type": "HTML",
                "source_file": file_path,
                "content": text_content,
                "html_raw": html_content,
                "metadata": {
                    "title": self._extract_html_title(html_content) or Path(file_path).name
                }
            }
        except Exception as e:
            logger.error(f"Error parsing HTML {file_path}: {e}")
            raise
    
    async def _parse_text(self, file_path: str) -> Dict[str, Any]:
        """Parse text/markdown file"""
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                content = f.read()
            
            return {
                "document_type": "TEXT",
                "source_file": file_path,
                "content": content,
                "metadata": {
                    "title": Path(file_path).name
                }
            }
        except Exception as e:
            logger.error(f"Error parsing text {file_path}: {e}")
            raise
    
    async def _extract_ai_concepts(self, content: str) -> Dict[str, Any]:
        """Use Anthropic AI to extract business concepts and relationships"""
        
        prompt = f"""
        Analyze this document and extract business concepts and API relationships. Focus on:
        
        1. **Companies/Organizations** mentioned
        2. **API Services** and their names
        3. **API Endpoints** (method + path, like GET /users)
        4. **API Dependencies** (when one API needs data from another API)
        5. **Data Fields** (important fields like user_id, product_id, etc.)
        6. **Request/Response formats**
        
        For API Dependencies, look for patterns like:
        - "First call GET /products to get product_id, then use it in POST /orders"
        - "Requires user_id from /users endpoint"
        - "This endpoint depends on /auth for authentication"
        
        Return ONLY valid JSON in this exact format:
        {{
            "companies": [
                {{"name": "Company Name", "type": "organization", "confidence": 0.9}}
            ],
            "api_services": [
                {{"name": "API Name", "description": "what it does", "confidence": 0.8}}
            ],
            "endpoints": [
                {{"method": "GET", "path": "/users", "description": "what it does", "confidence": 0.9}}
            ],
            "api_dependencies": [
                {{
                    "source_endpoint": "/products",
                    "target_endpoint": "/orders", 
                    "dependency_type": "data_dependency",
                    "required_field": "product_id",
                    "description": "Orders endpoint needs product_id from products endpoint",
                    "confidence": 0.8
                }}
            ],
            "data_fields": [
                {{"name": "user_id", "type": "identifier", "is_key_field": true, "confidence": 0.9}}
            ],
            "request_formats": [
                {{"endpoint": "/users", "format": "JSON", "example": "{{}}", "confidence": 0.7}}
            ],
            "response_formats": [
                {{"endpoint": "/users", "format": "JSON", "example": "{{}}", "confidence": 0.7}}
            ]
        }}
        
        Document content:
        {content[:4000]}  # Limit content to avoid token limits
        """
        
        try:
            message = await asyncio.to_thread(
                self.anthropic_client.messages.create,
                model="claude-3-5-sonnet-20241022",
                max_tokens=2000,
                temperature=0.1,
                messages=[{"role": "user", "content": prompt}]
            )
            
            response_text = message.content[0].text
            
            # Try to parse JSON from response
            try:
                # Extract JSON from response (in case there's extra text)
                json_match = re.search(r'\{.*\}', response_text, re.DOTALL)
                if json_match:
                    concepts = json.loads(json_match.group())
                    return concepts
                else:
                    logger.warning("No JSON found in AI response")
                    return await self._extract_pattern_concepts(content)
                    
            except json.JSONDecodeError as e:
                logger.error(f"Failed to parse AI response as JSON: {e}")
                logger.error(f"Response was: {response_text}")
                # Fallback to pattern-based extraction
                return await self._extract_pattern_concepts(content)
                
        except Exception as e:
            logger.error(f"Error calling Anthropic API: {e}")
            # Fallback to pattern-based extraction
            return await self._extract_pattern_concepts(content)
    
    async def _extract_pattern_concepts(self, content: str) -> Dict[str, Any]:
        """Fallback pattern-based concept extraction when AI is not available"""
        
        concepts = {
            "companies": self._extract_companies_pattern(content),
            "api_services": self._extract_apis_pattern(content),
            "endpoints": self._extract_endpoints_pattern(content),
            "api_dependencies": self._extract_dependencies_pattern(content),
            "data_fields": self._extract_fields_pattern(content),
            "request_formats": [],
            "response_formats": []
        }
        
        return concepts
    
    def _extract_companies_pattern(self, content: str) -> List[Dict[str, Any]]:
        """Pattern-based company extraction"""
        companies = []
        patterns = [
            r'(?i)\b([A-Z][a-z]+ (?:Inc|Corp|LLC|Ltd|API|Platform|Service))\b',
            r'(?i)\b([A-Z][a-zA-Z]+ (?:API|REST API|Web API))\b',
        ]
        
        found = set()
        for pattern in patterns:
            matches = re.findall(pattern, content)
            for match in matches:
                company_name = match.strip()
                if 2 < len(company_name) < 50:
                    found.add(company_name)
        
        for company in found:
            companies.append({
                "name": company,
                "type": "organization",
                "confidence": 0.6
            })
        
        return companies
    
    def _extract_apis_pattern(self, content: str) -> List[Dict[str, Any]]:
        """Pattern-based API service extraction"""
        apis = []
        patterns = [
            r'(?i)([A-Z][a-zA-Z\s]+?)\s+(?:API|REST API|Web API)',
            r'(?i)title["\']?\s*:\s*["\']([^"\']+(?:API|Service)[^"\']*)["\']',
        ]
        
        found = set()
        for pattern in patterns:
            matches = re.findall(pattern, content)
            for match in matches:
                api_name = match.strip()
                if 3 < len(api_name) < 100:
                    found.add(api_name)
        
        for api in found:
            apis.append({
                "name": api,
                "description": f"API service: {api}",
                "confidence": 0.7
            })
        
        return apis
    
    def _extract_endpoints_pattern(self, content: str) -> List[Dict[str, Any]]:
        """Pattern-based endpoint extraction"""
        endpoints = []
        
        # HTTP method + path pattern
        pattern = r'(GET|POST|PUT|DELETE|PATCH)\s+(/[^\s\n]+)'
        matches = re.findall(pattern, content, re.IGNORECASE)
        
        for method, path in matches:
            endpoints.append({
                "method": method.upper(),
                "path": path,
                "description": f"{method.upper()} endpoint at {path}",
                "confidence": 0.8
            })
        
        return endpoints
    
    def _extract_dependencies_pattern(self, content: str) -> List[Dict[str, Any]]:
        """Pattern-based API dependency extraction"""
        dependencies = []
        
        # Look for dependency patterns
        patterns = [
            r'(?i)first\s+call\s+([A-Z]+\s+[/\w]+)[^.]*then[^.]*([A-Z]+\s+[/\w]+)',
            r'(?i)requires?\s+([a-zA-Z_]+(?:_id|Id))\s+from\s+([/\w]+)',
            r'(?i)depends?\s+on\s+([/\w]+)',
        ]
        
        for pattern in patterns:
            matches = re.findall(pattern, content)
            for match in matches:
                if isinstance(match, tuple) and len(match) >= 2:
                    dependencies.append({
                        "source_endpoint": match[0],
                        "target_endpoint": match[1],
                        "dependency_type": "data_dependency",
                        "required_field": "unknown",
                        "description": f"Dependency detected between {match[0]} and {match[1]}",
                        "confidence": 0.5
                    })
        
        return dependencies
    
    def _extract_fields_pattern(self, content: str) -> List[Dict[str, Any]]:
        """Pattern-based data field extraction"""
        fields = []
        
        # Look for ID fields and common data fields
        patterns = [
            r'(?i)([a-zA-Z_]+(?:_id|Id))',
            r'"([a-zA-Z_]+)"[:\s]*"?([a-zA-Z0-9_]+)"?',
        ]
        
        found = set()
        for pattern in patterns:
            matches = re.findall(pattern, content)
            for match in matches:
                field_name = match[0] if isinstance(match, tuple) else match
                if 1 < len(field_name) < 50:
                    found.add(field_name)
        
        for field in found:
            fields.append({
                "name": field,
                "type": "identifier" if field.endswith(('_id', 'Id')) else "field",
                "is_key_field": field.endswith(('_id', 'Id')),
                "confidence": 0.7
            })
        
        return fields
    
    def _is_openapi_spec(self, json_data: Dict) -> bool:
        """Check if JSON is an OpenAPI specification"""
        return (
            'openapi' in json_data or 
            'swagger' in json_data or 
            ('info' in json_data and 'paths' in json_data)
        )
    
    def _extract_html_title(self, html_content: str) -> Optional[str]:
        """Extract title from HTML content"""
        title_match = re.search(r'<title[^>]*>([^<]+)</title>', html_content, re.IGNORECASE)
        return title_match.group(1).strip() if title_match else None
    
    def _extract_openapi_endpoints(self, openapi_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Extract detailed endpoint information from OpenAPI specification"""
        endpoints = []
        
        try:
            paths = openapi_data.get('paths', {})
            
            for path, path_data in paths.items():
                for method, operation_data in path_data.items():
                    if method.upper() not in ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS']:
                        continue
                    
                    # Extract basic info
                    endpoint = {
                        "method": method.upper(),
                        "path": path,
                        "summary": operation_data.get("summary", ""),
                        "description": operation_data.get("description", ""),
                        "deprecated": operation_data.get("deprecated", False),
                        "auth_required": bool(operation_data.get("security", [])),
                        "auth_type": self._extract_auth_type(operation_data.get("security", [])),
                    }
                    
                    # Extract parameters
                    parameters = operation_data.get("parameters", [])
                    path_params = {}
                    query_params = {}
                    
                    for param in parameters:
                        param_name = param.get("name", "")
                        param_info = {
                            "type": param.get("schema", {}).get("type", "string"),
                            "description": param.get("description", ""),
                            "required": param.get("required", False)
                        }
                        
                        if param.get("in") == "path":
                            path_params[param_name] = param_info
                        elif param.get("in") == "query":
                            query_params[param_name] = param_info
                    
                    endpoint["path_parameters"] = path_params
                    endpoint["query_parameters"] = query_params
                    
                    # Extract request body schema
                    request_body = operation_data.get("requestBody", {})
                    if request_body:
                        content = request_body.get("content", {})
                        for content_type, content_data in content.items():
                            schema = content_data.get("schema", {})
                            if schema:
                                endpoint["request_body"] = {
                                    "content_type": content_type,
                                    "schema": schema,
                                    "required": request_body.get("required", False)
                                }
                                break
                    else:
                        endpoint["request_body"] = {}
                    
                    # Extract response schemas
                    responses = operation_data.get("responses", {})
                    response_format = {}
                    response_codes = {}
                    
                    for status_code, response_data in responses.items():
                        response_codes[status_code] = response_data.get("description", "")
                        
                        content = response_data.get("content", {})
                        for content_type, content_data in content.items():
                            schema = content_data.get("schema", {})
                            if schema:
                                response_format[status_code] = {
                                    "content_type": content_type,
                                    "schema": schema
                                }
                                break
                    
                    endpoint["response_format"] = response_format
                    endpoint["response_codes"] = response_codes
                    
                    # Extract version from path or global info
                    version_match = re.search(r'/v(\d+)', path)
                    if version_match:
                        endpoint["version"] = f"v{version_match.group(1)}"
                    else:
                        endpoint["version"] = openapi_data.get("info", {}).get("version", "v1")
                    
                    endpoints.append(endpoint)
                    
        except Exception as e:
            logger.error(f"Error extracting OpenAPI endpoints: {e}")
        
        return endpoints
    
    def _extract_auth_type(self, security: List[Dict[str, Any]]) -> str:
        """Extract authentication type from security requirements"""
        if not security:
            return ""
        
        # Look at first security requirement
        if security and isinstance(security[0], dict):
            for auth_name in security[0].keys():
                if "bearer" in auth_name.lower() or "token" in auth_name.lower():
                    return "bearer"
                elif "api" in auth_name.lower() and "key" in auth_name.lower():
                    return "api_key"
                elif "oauth" in auth_name.lower():
                    return "oauth"
                elif "basic" in auth_name.lower():
                    return "basic"
        
        return "unknown"
