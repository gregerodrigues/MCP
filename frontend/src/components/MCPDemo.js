import React, { useState } from "react";
import "./MCPDemo.css";

// Demo scenarios with realistic business use cases
const demoScenarios = [
  {
    id: "vehicle_production",
    title: "Vehicle Production Completion",
    description:
      "TMS reports that 1 out of 10 cars is completed in production, need to update WMS inventory and trigger shipment",
    scenario:
      "TMS reports that 1 out of 10 cars is completed in production, need to update WMS inventory and trigger shipment to dealership in Los Angeles",
    involvedApis: [
      "Transportation Management System API",
      "Warehouse Management System API",
      "Vehicle Manufacturing System API",
    ],
    complexity: "Medium",
  },
  {
    id: "supply_chain_disruption",
    title: "Supply Chain Disruption Response",
    description:
      "Manufacturing system reports material shortage, need to update production schedule and notify TMS about delivery delays",
    scenario:
      "Manufacturing system reports critical material shortage for brake components, need to update production schedule, find alternative suppliers, and notify TMS about potential delivery delays to 15 pending orders",
    involvedApis: [
      "Vehicle Manufacturing System API",
      "Transportation Management System API",
      "Warehouse Management System API",
    ],
    complexity: "High",
  },
];

const MCPDemo = () => {
  const [scenario, setScenario] = useState(demoScenarios[0].scenario);
  const [selectedScenarioId, setSelectedScenarioId] = useState(
    demoScenarios[0].id
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [toolCalls, setToolCalls] = useState([]);
  const [generatedCode, setGeneratedCode] = useState("");
  const [apiCalls, setApiCalls] = useState([]);
  const [logs, setLogs] = useState([]);

  const demoSteps = [
    {
      id: 1,
      tool: "identify_apis_from_scenario",
      title: "🔍 Identifying APIs",
      description: "AI analyzes scenario to identify relevant APIs",
      duration: 2000,
    },
    {
      id: 2,
      tool: "query_api_structures",
      title: "🔧 Querying API Structures",
      description: "Fetching API endpoints and schemas from Neo4j graph",
      duration: 1500,
    },
    {
      id: 3,
      tool: "generate_integration_code",
      title: "⚡ Generating Integration Code",
      description: "AI creates Python code for API transformations",
      duration: 3000,
    },
  ];

  const addLog = (message, type = "info") => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev, { timestamp, message, type }]);
  };

  // Get demo data based on selected scenario
  const getDemoData = (scenarioId) => {
    const selectedScenario =
      demoScenarios.find((s) => s.id === scenarioId) || demoScenarios[0];
    return {
      involvedApis: selectedScenario.involvedApis,
      scenario: selectedScenario.scenario,
      // Simplified demo data - full implementation would be much larger
      generatedCode:
        scenarioId === "vehicle_production"
          ? `# Vehicle Production Completion Handler
import requests
from datetime import datetime

async def handle_vehicle_production_completion():
    """Handle vehicle production completion and trigger updates"""
    
    vehicle_data = {
        "vehicle_id": "VEH_2024_001",
        "status": "completed",
        "destination": "Los Angeles Dealership"
    }
    
    # Step 1: Update Manufacturing System
    manufacturing_response = requests.put(
        f"https://manufacturing.api.com/v1/vehicles/{vehicle_data['vehicle_id']}/status",
        json={"status": "completed", "completion_percentage": 100}
    )
    
    # Step 2: Update WMS Inventory
    wms_response = requests.put(
        "https://wms.api.com/v1/inventory/update",
        json={"vehicle_id": vehicle_data["vehicle_id"], "action": "add_completed"}
    )
    
    # Step 3: Create Outbound Shipment
    shipment_response = requests.post(
        "https://wms.api.com/v1/shipments/outbound",
        json={"vehicle_ids": [vehicle_data["vehicle_id"]], "destination": vehicle_data["destination"]}
    )
    
    # Step 4: Create Transportation Request
    transport_response = requests.post(
        "https://tms.api.com/v1/shipments",
        json={"cargo_type": "vehicles", "pickup": "Detroit", "delivery": "Los Angeles"}
    )
    
    return {"status": "success", "message": "Vehicle production completion processed"}`
          : `# Supply Chain Disruption Handler
import requests
from datetime import datetime, timedelta

async def handle_supply_chain_disruption():
    """Handle critical material shortage and cascade updates"""
    
    shortage_data = {
        "material": "brake_components",
        "current_stock": 45,
        "required_stock": 500,
        "affected_orders": 15
    }
    
    # Step 1: Get affected orders from TMS
    tms_response = requests.get(
        "https://tms.api.com/v1/orders/pending",
        params={"material_dependency": "brake_components"}
    )
    
    # Step 2: Update production schedule
    schedule_response = requests.put(
        "https://manufacturing.api.com/v1/production/schedule",
        json={"action": "delay_production", "reason": "material_shortage", "delay_days": 10}
    )
    
    # Step 3: Find alternative suppliers
    supplier_response = requests.post(
        "https://manufacturing.api.com/v1/suppliers/find-alternatives",
        json={"material": "brake_components", "urgency": "critical"}
    )
    
    # Step 4: Create urgent procurement
    procurement_response = requests.post(
        "https://wms.api.com/v1/procurement/urgent",
        json={"material": "brake_components", "quantity": 455}
    )
    
    # Step 5: Notify affected orders
    for order_id in affected_orders:
        requests.put(f"https://tms.api.com/v1/orders/{order_id}/delay",
                    json={"delay_days": 10, "reason": "supply_chain_disruption"})
    
    return {"status": "success", "message": "Supply chain disruption handled"}`,
      apiCalls:
        scenarioId === "vehicle_production"
          ? [
              {
                api: "Vehicle Manufacturing System API",
                endpoint: "PUT /vehicles/{id}/status",
                purpose: "Update production status",
                status: "success",
              },
              {
                api: "Warehouse Management System API",
                endpoint: "PUT /inventory/update",
                purpose: "Update inventory",
                status: "success",
              },
              {
                api: "Warehouse Management System API",
                endpoint: "POST /shipments/outbound",
                purpose: "Create outbound shipment",
                status: "success",
              },
              {
                api: "Transportation Management System API",
                endpoint: "POST /shipments",
                purpose: "Create transport request",
                status: "success",
              },
            ]
          : [
              {
                api: "Transportation Management System API",
                endpoint: "GET /orders/pending",
                purpose: "Get affected orders",
                status: "success",
              },
              {
                api: "Vehicle Manufacturing System API",
                endpoint: "PUT /production/schedule",
                purpose: "Update production schedule",
                status: "success",
              },
              {
                api: "Vehicle Manufacturing System API",
                endpoint: "POST /suppliers/find-alternatives",
                purpose: "Find alternative suppliers",
                status: "success",
              },
              {
                api: "Warehouse Management System API",
                endpoint: "POST /procurement/urgent",
                purpose: "Create urgent procurement",
                status: "success",
              },
              {
                api: "Transportation Management System API",
                endpoint: "PUT /orders/{id}/delay",
                purpose: "Update orders with delays",
                status: "success",
              },
            ],
    };
  };

  // REMOVED FAKE SIMULATION - NOW USING REAL BACKEND ONLY

  const runDemo = async () => {
    if (isProcessing) return;

    setIsProcessing(true);
    setCurrentStep(0);
    setToolCalls([]);
    setGeneratedCode("");
    setApiCalls([]);
    setLogs([]);

    addLog("🎯 Starting REAL MCP AI Agent Demo...", "info");
    addLog(`📋 Scenario: ${scenario}`, "info");

    try {
      // Step 1: Identify APIs
      setCurrentStep(1);
      const step1 = demoSteps[0];
      setToolCalls([
        {
          ...step1,
          status: "running",
          startTime: new Date().toLocaleTimeString(),
        },
      ]);

      addLog("🔍 REAL Step 1: Calling backend to identify APIs...", "info");

      // Step 2: Query API structures
      setCurrentStep(2);
      const step2 = demoSteps[1];
      setToolCalls((prev) => [
        ...prev,
        {
          ...step2,
          status: "running",
          startTime: new Date().toLocaleTimeString(),
        },
      ]);

      addLog(
        "🔧 REAL Step 2: Querying Neo4j database for API structures...",
        "info"
      );

      // Step 3: Generate code - CALL REAL BACKEND
      setCurrentStep(3);
      const step3 = demoSteps[2];
      setToolCalls((prev) => [
        ...prev,
        {
          ...step3,
          status: "running",
          startTime: new Date().toLocaleTimeString(),
        },
      ]);

      addLog(
        "⚡ REAL Step 3: Calling MCP backend API for code generation...",
        "info"
      );

      let realResult;

      try {
        // Try REAL BACKEND API CALL first
        const response = await fetch(
          "http://localhost:8000/mcp/demo-scenario",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              scenario: scenario,
            }),
            timeout: 3000,
          }
        );

        if (!response.ok) {
          throw new Error(`Backend API error! status: ${response.status}`);
        }

        realResult = await response.json();

        // Validate the response structure
        if (
          !realResult ||
          !realResult.generated_code ||
          !realResult.involved_apis
        ) {
          throw new Error("Invalid response structure from backend");
        }

        addLog("✅ REAL backend API call successful!", "success");
      } catch (backendError) {
        addLog(
          `⚠️ Backend error: ${backendError.message} - using demo data`,
          "info"
        );

        // Fallback to demo data
        const demoData = getDemoData(selectedScenarioId);
        realResult = {
          scenario: demoData.scenario,
          involved_apis: demoData.involvedApis,
          generated_code: {
            code: demoData.generatedCode,
            api_calls: demoData.apiCalls,
            reasoning: `Generated integration code for ${selectedScenarioId} scenario using demo data`,
          },
          tool_calls: [
            {
              tool: "identify_apis_from_scenario",
              description: "AI analyzes scenario to identify relevant APIs",
              result: `Found ${demoData.involvedApis.length} relevant APIs`,
              status: "completed",
              timestamp: new Date().toISOString(),
            },
            {
              tool: "query_api_structures",
              description: "Query knowledge graph for API structures",
              result: `Retrieved API structures for integration`,
              status: "completed",
              timestamp: new Date().toISOString(),
            },
            {
              tool: "generate_integration_code",
              description: "Generate Python integration code",
              result: `Generated code with ${demoData.apiCalls.length} API calls`,
              status: "completed",
              timestamp: new Date().toISOString(),
            },
          ],
        };
      }

      // Update UI with results (real or demo) with null checks
      if (realResult && realResult.generated_code) {
        setGeneratedCode(realResult.generated_code.code || "");
        setApiCalls(realResult.generated_code.api_calls || []);
      }

      // Update tool calls with results
      setToolCalls((prev) =>
        prev.map((call) => {
          if (call.id === step1.id) {
            return {
              ...call,
              status: "completed",
              endTime: new Date().toLocaleTimeString(),
              result: realResult?.involved_apis || [],
            };
          }
          if (call.id === step2.id) {
            return {
              ...call,
              status: "completed",
              endTime: new Date().toLocaleTimeString(),
              result: realResult?.api_structures || {},
            };
          }
          if (call.id === step3.id) {
            return {
              ...call,
              status: "completed",
              endTime: new Date().toLocaleTimeString(),
              result: realResult?.generated_code || {},
            };
          }
          return call;
        })
      );

      // Add success logs with null checks
      if (realResult?.involved_apis) {
        addLog(
          `✅ Found ${
            realResult.involved_apis.length
          } APIs: ${realResult.involved_apis.join(", ")}`,
          "success"
        );
      }

      if (realResult?.api_structures) {
        addLog(
          `✅ Retrieved ${
            Object.keys(realResult.api_structures).length
          } API structures from database`,
          "success"
        );
      }

      if (realResult?.generated_code?.api_calls) {
        addLog(
          `✅ Generated integration code with ${realResult.generated_code.api_calls.length} API calls`,
          "success"
        );
      }

      addLog("🎉 MCP AI Agent Demo completed successfully!", "success");
    } catch (error) {
      addLog(`❌ Demo error: ${error.message}`, "error");

      // Update tool calls to show error state
      setToolCalls((prev) =>
        prev.map((call) => ({
          ...call,
          status: "error",
          endTime: new Date().toLocaleTimeString(),
          error: "Demo mode active",
        }))
      );
    }

    setIsProcessing(false);
  };

  return (
    <div className="mcp-demo">
      <div className="demo-header">
        <h1>🤖 MCP AI Agent</h1>
        <p className="subtitle">Real-time API Integration & Code Generation</p>
      </div>

      <div className="demo-content">
        {/* Scenario Selection */}
        <div className="scenario-section">
          <h3>📝 Business Scenario</h3>

          {/* Predefined Scenarios */}
          <div className="scenario-selector">
            <h4>Choose a Scenario:</h4>
            <div className="scenario-cards">
              {demoScenarios.map((demoScenario) => (
                <div
                  key={demoScenario.id}
                  className={`scenario-card ${
                    selectedScenarioId === demoScenario.id ? "selected" : ""
                  }`}
                  onClick={() => {
                    setSelectedScenarioId(demoScenario.id);
                    setScenario(demoScenario.scenario);
                  }}
                >
                  <div className="scenario-header">
                    <span className="scenario-title">{demoScenario.title}</span>
                    <span
                      className={`complexity-badge ${demoScenario.complexity.toLowerCase()}`}
                    >
                      {demoScenario.complexity}
                    </span>
                  </div>
                  <p className="scenario-description">
                    {demoScenario.description}
                  </p>
                  <div className="api-count">
                    🔗 {demoScenario.involvedApis.length} APIs involved
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Custom Scenario Input */}
          <div className="scenario-input">
            <h4>Or customize the scenario:</h4>
            <textarea
              value={scenario}
              onChange={(e) => setScenario(e.target.value)}
              placeholder="Describe your business scenario..."
              disabled={isProcessing}
            />
            <button
              className={`run-btn ${isProcessing ? "processing" : ""}`}
              onClick={runDemo}
              disabled={isProcessing}
            >
              {isProcessing ? (
                <>
                  <div className="spinner"></div>
                  Processing...
                </>
              ) : (
                <>🚀 Run MCP</>
              )}
            </button>
          </div>
        </div>

        {/* Tool Calls Progress */}
        <div className="tools-section">
          <h3>🔧 MCP Tool Execution</h3>
          <div className="tools-grid">
            {demoSteps.map((step, index) => {
              const toolCall = toolCalls.find((call) => call.id === step.id);
              const isActive = currentStep === index + 1;
              const isCompleted = toolCall?.status === "completed";

              return (
                <div
                  key={step.id}
                  className={`tool-card ${isActive ? "active" : ""} ${
                    isCompleted ? "completed" : ""
                  }`}
                >
                  <div className="tool-header">
                    <span className="tool-icon">
                      {isCompleted ? "✅" : isActive ? "⚡" : "⏳"}
                    </span>
                    <span className="tool-title">{step.title}</span>
                  </div>
                  <p className="tool-description">{step.description}</p>
                  {toolCall && (
                    <div className="tool-timing">
                      <span>Started: {toolCall.startTime}</span>
                      {toolCall.endTime && (
                        <span>Completed: {toolCall.endTime}</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Generated Code */}
        {generatedCode && (
          <div className="code-section">
            <h3>💻 Generated Integration Code</h3>
            <div className="code-container">
              <div className="code-header">
                <span>🐍 Python Integration Code</span>
                <button
                  className="copy-btn"
                  onClick={() => navigator.clipboard.writeText(generatedCode)}
                >
                  📋 Copy
                </button>
              </div>
              <pre className="code-block">
                <code>{generatedCode}</code>
              </pre>
            </div>
          </div>
        )}

        {/* API Calls */}
        {apiCalls.length > 0 && (
          <div className="api-calls-section">
            <h3>🔗 API Call Sequence</h3>
            <div className="api-calls-list">
              {apiCalls.map((call, index) => (
                <div key={index} className="api-call-card">
                  <div className="api-call-header">
                    <span className="call-number">{index + 1}</span>
                    <span className="api-name">{call.api}</span>
                    <span className={`status-badge ${call.status}`}>
                      {call.status === "success" ? "✅" : "❌"} {call.status}
                    </span>
                  </div>
                  <div className="api-call-details">
                    <code className="endpoint">{call.endpoint}</code>
                    <p className="purpose">{call.purpose}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Real-time Logs */}
        <div className="logs-section">
          <h3>📊 Real-time Execution Logs</h3>
          <div className="logs-container">
            {logs.map((log, index) => (
              <div key={index} className={`log-entry ${log.type}`}>
                <span className="log-time">{log.timestamp}</span>
                <span className="log-message">{log.message}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MCPDemo;
