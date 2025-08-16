// Company-Centric API Graph Schema Initialization
// Simple and powerful schema with Company and Endpoint nodes only

// ============================================
// CONSTRAINTS (Unique identification)
// ============================================

// Company constraints (merged with document info)
CREATE CONSTRAINT company_id_unique IF NOT EXISTS 
FOR (c:Company) REQUIRE c.id IS UNIQUE;

// Endpoint constraints (method + path combination)
CREATE CONSTRAINT endpoint_id_unique IF NOT EXISTS 
FOR (e:Endpoint) REQUIRE e.id IS UNIQUE;

// ============================================
// INDEXES (Performance optimization)
// ============================================

// Company indexes for fast lookups
CREATE INDEX company_name_idx IF NOT EXISTS 
FOR (c:Company) ON (c.name);

CREATE INDEX company_domain_idx IF NOT EXISTS 
FOR (c:Company) ON (c.domain);

CREATE INDEX company_document_type_idx IF NOT EXISTS 
FOR (c:Company) ON (c.document_type);

// Endpoint indexes for fast API lookups
CREATE INDEX endpoint_method_idx IF NOT EXISTS 
FOR (e:Endpoint) ON (e.method);

CREATE INDEX endpoint_path_idx IF NOT EXISTS 
FOR (e:Endpoint) ON (e.path);

CREATE INDEX endpoint_method_path_idx IF NOT EXISTS 
FOR (e:Endpoint) ON (e.method, e.path);

CREATE INDEX endpoint_auth_idx IF NOT EXISTS 
FOR (e:Endpoint) ON (e.auth_required);

CREATE INDEX endpoint_version_idx IF NOT EXISTS 
FOR (e:Endpoint) ON (e.version);

// ============================================
// SAMPLE QUERIES FOR VERIFICATION
// ============================================

// Show all constraints
// SHOW CONSTRAINTS;

// Show all indexes  
// SHOW INDEXES;

// Count nodes by type (run after importing data)
// MATCH (n) RETURN labels(n) as node_type, count(n) as count ORDER BY count DESC;

// ============================================
// COMPANY-CENTRIC QUERY PATTERNS
// ============================================

// Pattern 1: Get all endpoints for a company
// MATCH (c:Company {name: "Stripe"})-[:HAS_ENDPOINT]->(e:Endpoint)
// RETURN c.name, c.api_base_url, e.method, e.path, e.summary
// ORDER BY e.path;

// Pattern 2: Get complete company info with all endpoints
// MATCH (c:Company {name: "Stripe"})-[:HAS_ENDPOINT]->(e:Endpoint)
// RETURN c.name, c.domain, c.documentation_url, c.source_file,
//        collect({method: e.method, path: e.path, auth_required: e.auth_required}) as endpoints;

// Pattern 3: Find endpoints by authentication requirement
// MATCH (c:Company)-[:HAS_ENDPOINT]->(e:Endpoint {auth_required: true})
// RETURN c.name, e.method, e.path, e.auth_type;

// Pattern 4: Find API dependencies with company context
// MATCH (c1:Company)-[:HAS_ENDPOINT]->(target:Endpoint)-[dep:DEPENDS_ON]->(source:Endpoint)<-[:HAS_ENDPOINT]-(c2:Company)
// RETURN c1.name as target_company, target.path as dependent_endpoint,
//        c2.name as source_company, source.path as required_endpoint, dep.description;

// Pattern 5: Get endpoint details with request/response format
// MATCH (c:Company)-[:HAS_ENDPOINT]->(e:Endpoint {path: "/api/v1/users"})
// RETURN c.name, e.method, e.path, e.request_body, e.response_format, e.auth_required;

// ============================================
// INITIALIZATION COMPLETE
// ============================================

RETURN "Universal Business Graph Schema initialized successfully!" as status;
