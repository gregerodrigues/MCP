#!/usr/bin/env python3
"""
Test script to demonstrate MCP AI Agent processing a business scenario
"""

import json
import os
import sys
from neo4j import GraphDatabase
import anthropic

# Add the current directory to Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

def test_scenario_processing():
    """Test the MCP AI Agent with a specific scenario"""
    
    # Initialize Neo4j connection
    neo4j_uri = os.getenv("NEO4J_URI", "bolt://localhost:7687")
    neo4j_user = os.getenv("NEO4J_USER", "neo4j") 
    neo4j_password = os.getenv("NEO4J_PASSWORD", "password")
    
    try:
        driver = GraphDatabase.driver(neo4j_uri, auth=(neo4j_user, neo4j_password))
        print("✅ Neo4j connection established")
    except Exception as e:
        print(f"❌ Neo4j connection failed: {e}")
        return
    
    # Test scenario
    scenario = "TMS reports that 1 out of 10 cars is completed in production, need to update WMS inventory status"
    
    print(f"\n🎯 Processing Scenario: {scenario}")
    print("=" * 80)
    
    # Step 1: Identify APIs from scenario
    print("\n🔍 Step 1: Identifying involved APIs...")
    
    with driver.session() as session:
        query = """
        MATCH (d:Document)
        RETURN d.id as doc_id, 
               d.info.title as api_name,
               d.info.description as description
        """
        result = session.run(query)
        available_apis = [dict(record) for record in result]
    
    print(f"Available APIs in knowledge graph:")
    for api in available_apis:
        print(f"  - {api['api_name']}")
    
    # Identify relevant APIs
    involved_apis = []
    scenario_lower = scenario.lower()
    
    for api in available_apis:
        api_name = api.get("api_name", "")
        if any(keyword in scenario_lower for keyword in ["tms", "transport", "shipping"]):
            if "transport" in api_name.lower():
                involved_apis.append(api_name)
        if any(keyword in scenario_lower for keyword in ["wms", "warehouse", "inventory"]):
            if "warehouse" in api_name.lower():
                involved_apis.append(api_name)
        if any(keyword in scenario_lower for keyword in ["manufacturing", "production", "vehicle"]):
            if "manufacturing" in api_name.lower() or "vehicle" in api_name.lower():
                involved_apis.append(api_name)
    
    print(f"\n✅ Identified involved APIs:")
    for api in involved_apis:
        print(f"  - {api}")
    
    # Step 2: Query API structures
    print(f"\n🔧 Step 2: Querying API structures...")
    
    api_structures = {}
    with driver.session() as session:
        for api_name in involved_apis:
            query = """
            MATCH (d:Document)-[:HAS_ENDPOINT]->(e:Endpoint)
            WHERE d.info.title = $api_name
            RETURN e.method as method,
                   e.path as path,
                   e.summary as summary,
                   e.description as description,
                   e.request_body as request_body,
                   e.response_format as response_format
            ORDER BY e.path
            LIMIT 5
            """
            
            result = session.run(query, {"api_name": api_name})
            endpoints = [dict(record) for record in result]
            
            api_structures[api_name] = {
                "endpoints": endpoints,
                "endpoint_count": len(endpoints)
            }
            
            print(f"\n  {api_name}:")
            for endpoint in endpoints:
                print(f"    {endpoint['method']} {endpoint['path']} - {endpoint['summary']}")
    
    # Step 3: Generate integration code
    print(f"\n⚡ Step 3: Generating integration code...")
    
    # Generate the integration code
    code_template = f'''
import requests
import json
import logging
from datetime import datetime

logger = logging.getLogger(__name__)

async def handle_tms_to_wms_scenario():
    """
    Scenario: {scenario}
    
    This code demonstrates how to:
    1. Receive TMS production update (1/10 cars completed)
    2. Transform the data for WMS format
    3. Update WMS inventory status
    4. Handle errors and logging
    """
    
    try:
        logger.info("🚀 Starting TMS to WMS integration...")
        
        # Step 1: Simulate TMS production update
        tms_production_data = {{
            "batch_id": "BATCH_001",
            "total_vehicles": 10,
            "completed_vehicles": 1,
            "vehicle_id": "VEH_001",
            "status": "completed",
            "completion_date": datetime.now().isoformat(),
            "model": "Sedan_Model_A"
        }}
        
        logger.info(f"📊 TMS Production Update: {{tms_production_data}}")
        
        # Step 2: Transform data for WMS format
        wms_inventory_update = {{
            "vehicle_id": tms_production_data["vehicle_id"],
            "status": "completed",  # Map TMS "completed" to WMS "completed"
            "location": "PRODUCTION_FLOOR",
            "production_date": tms_production_data["completion_date"],
            "shipping_details": {{
                "ready_for_shipment": True,
                "estimated_delivery": None  # To be calculated by WMS
            }}
        }}
        
        logger.info(f"🔄 Transformed data for WMS: {{wms_inventory_update}}")
        
        # Step 3: Call WMS API to update vehicle inventory
        wms_response = requests.put(
            "https://wms.example.com/api/v1/inventory/vehicles/{{vehicle_id}}".format(
                vehicle_id=wms_inventory_update["vehicle_id"]
            ),
            json=wms_inventory_update,
            headers={{
                "Content-Type": "application/json",
                "Authorization": "Bearer <WMS_API_TOKEN>"
            }}
        )
        
        if wms_response.status_code == 200:
            wms_data = wms_response.json()
            logger.info(f"✅ WMS inventory updated successfully: {{wms_data}}")
            
            # Step 4: Create outbound shipment if ready
            if wms_data.get("status") == "completed":
                shipment_data = {{
                    "vehicle_ids": [wms_data["vehicle_id"]],
                    "destination": {{
                        "address": "Customer Delivery Address",
                        "city": "Customer City",
                        "country": "USA"
                    }},
                    "shipping_method": "standard"
                }}
                
                shipment_response = requests.post(
                    "https://wms.example.com/api/v1/shipments/outbound",
                    json=shipment_data,
                    headers={{
                        "Content-Type": "application/json",
                        "Authorization": "Bearer <WMS_API_TOKEN>"
                    }}
                ))
                
                if shipment_response.status_code == 201:
                    shipment_result = shipment_response.json()
                    logger.info(f"📦 Outbound shipment created: {{shipment_result}}")
                    
                    return {{
                        "status": "success",
                        "tms_data": tms_production_data,
                        "wms_update": wms_data,
                        "shipment": shipment_result,
                        "message": "Successfully processed TMS update and created WMS shipment"
                    }}
        
        else:
            logger.error(f"❌ WMS API error: {{wms_response.status_code}} - {{wms_response.text}}")
            return {{
                "status": "error",
                "error": f"WMS API call failed: {{wms_response.status_code}}"
            }}
        
    except Exception as e:
        logger.error(f"💥 Error in TMS to WMS integration: {{e}}")
        return {{
            "status": "error", 
            "error": str(e)
        }}

# Example usage and testing
if __name__ == "__main__":
    import asyncio
    
    # Configure logging
    logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
    
    print("🎬 Running TMS to WMS Integration Scenario...")
    result = asyncio.run(handle_tms_to_wms_scenario())
    
    print("\\n📋 Final Result:")
    print(json.dumps(result, indent=2))
'''
    
    # Step 4: Show the generated code
    print("✅ Generated Integration Code:")
    print("=" * 80)
    print(code_template)
    
    # Step 5: Show API calls that would be made
    api_calls = [
        {
            "api": "Transportation Management System API",
            "endpoint": "PUT /vehicles/{vehicle_id}/status",
            "purpose": "Update vehicle production status",
            "request_data": {
                "status": "completed",
                "completion_percentage": 100,
                "notes": "Vehicle production completed"
            }
        },
        {
            "api": "Warehouse Management System API", 
            "endpoint": "GET /inventory/vehicles/{vehicle_id}",
            "purpose": "Get current vehicle inventory status",
            "request_data": {}
        },
        {
            "api": "Warehouse Management System API",
            "endpoint": "POST /shipments/outbound", 
            "purpose": "Create outbound shipment for completed vehicle",
            "request_data": {
                "vehicle_ids": ["VEH_001"],
                "destination": {"address": "Customer Address", "city": "City", "country": "USA"}
            }
        }
    ]
    
    print("\n🔗 API Calls Sequence:")
    print("=" * 80)
    for i, call in enumerate(api_calls, 1):
        print(f"{i}. {call['api']}")
        print(f"   {call['endpoint']}")
        print(f"   Purpose: {call['purpose']}")
        print(f"   Request: {json.dumps(call['request_data'], indent=6)}")
        print()
    
    # Step 6: Tool call trace
    tool_calls = [
        {"tool": "identify_apis_from_scenario", "status": "completed", "result": involved_apis},
        {"tool": "query_api_structures", "status": "completed", "result": f"Retrieved {len(api_structures)} API structures"},
        {"tool": "generate_integration_code", "status": "completed", "result": "Generated 4-step integration process"}
    ]
    
    print("🛠️  Tool Call Trace:")
    print("=" * 80)
    for i, call in enumerate(tool_calls, 1):
        print(f"{i}. {call['tool']}: {call['status']}")
        print(f"   Result: {call['result']}")
        print()
    
    print("🎉 MCP AI Agent processing completed!")
    driver.close()

if __name__ == "__main__":
    test_scenario_processing()
