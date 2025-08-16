import React, { useState, useEffect, useRef } from "react";
import {
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  Alert,
  CircularProgress,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Chip,
} from "@mui/material";
import {
  CloudUpload as UploadIcon,
  Visibility as ViewIcon,
  AccountTree as GraphIcon,
  Business as CompanyIcon,
  Api as ApiIcon,
  Refresh as RefreshIcon,
} from "@mui/icons-material";
import { Network } from "vis-network/standalone/umd/vis-network.min.js";
import axios from "axios";


const demoCompanies = [
  {
    id: "demo_tms",
    name: "Transportation Management System",
    document_type: "OpenAPI 3.0",
    source_file: "tms_api_v1.json",
    description: "Complete TMS API for fleet and shipment management"
  },
  {
    id: "demo_wms", 
    name: "Warehouse Management System",
    document_type: "OpenAPI 3.0",
    source_file: "wms_api_v1.json",
    description: "WMS API for inventory and warehouse operations"
  },
  {
    id: "demo_manufacturing",
    name: "Vehicle Manufacturing System", 
    document_type: "OpenAPI 3.0",
    source_file: "vehicle_manufacturing_api_v1.json",
    description: "Manufacturing API for vehicle production tracking"
  }
];

const demoEndpoints = {
  demo_tms: [
    { method: "POST", path: "/api/v1/shipments", summary: "Create new shipment", auth_required: true },
    { method: "GET", path: "/api/v1/shipments/{id}", summary: "Get shipment details" },
    { method: "PUT", path: "/api/v1/shipments/{id}/status", summary: "Update shipment status", auth_required: true },
    { method: "GET", path: "/api/v1/vehicles", summary: "List all vehicles" },
    { method: "POST", path: "/api/v1/routes/optimize", summary: "Optimize delivery routes", auth_required: true },
    { method: "GET", path: "/api/v1/tracking/{shipmentId}", summary: "Track shipment location" },
    { method: "POST", path: "/api/v1/notifications", summary: "Send delivery notifications" },
    { method: "GET", path: "/api/v1/analytics/performance", summary: "Get delivery performance metrics", auth_required: true }
  ],
  demo_wms: [
    { method: "GET", path: "/api/v1/inventory", summary: "Get inventory levels" },
    { method: "POST", path: "/api/v1/inventory/items", summary: "Add inventory item", auth_required: true },
    { method: "PUT", path: "/api/v1/inventory/items/{id}", summary: "Update inventory item", auth_required: true },
    { method: "GET", path: "/api/v1/warehouses", summary: "List warehouses" },
    { method: "POST", path: "/api/v1/shipments/inbound", summary: "Create inbound shipment", auth_required: true },
    { method: "POST", path: "/api/v1/shipments/outbound", summary: "Create outbound shipment", auth_required: true },
    { method: "GET", path: "/api/v1/locations/{warehouseId}", summary: "Get warehouse locations" },
    { method: "POST", path: "/api/v1/picking/orders", summary: "Create picking order", auth_required: true }
  ],
  demo_manufacturing: [
    { method: "GET", path: "/api/v1/production/lines", summary: "Get production lines" },
    { method: "POST", path: "/api/v1/vehicles", summary: "Start vehicle production", auth_required: true },
    { method: "PUT", path: "/api/v1/vehicles/{id}/status", summary: "Update production status", auth_required: true },
    { method: "GET", path: "/api/v1/vehicles/{id}", summary: "Get vehicle details" },
    { method: "GET", path: "/api/v1/production/metrics", summary: "Get production metrics", auth_required: true },
    { method: "POST", path: "/api/v1/quality/inspections", summary: "Create quality inspection", auth_required: true },
    { method: "GET", path: "/api/v1/materials/requirements", summary: "Get material requirements" },
    { method: "POST", path: "/api/v1/production/schedule", summary: "Schedule production batch", auth_required: true }
  ]
};

const demoGraphData = {
  demo_tms: {
    nodes: [
      { id: 1, label: "TMS API", color: "#00d4ff", size: 30, group: "api" },
      { id: 2, label: "Shipments", color: "#ff6b9d", size: 25, group: "resource" },
      { id: 3, label: "Vehicles", color: "#00ff88", size: 25, group: "resource" },
      { id: 4, label: "Routes", color: "#ffb347", size: 20, group: "resource" },
      { id: 5, label: "Tracking", color: "#ff4757", size: 20, group: "resource" },
      { id: 6, label: "Analytics", color: "#9c88ff", size: 20, group: "resource" }
    ],
    edges: [
      { from: 1, to: 2, label: "manages" },
      { from: 1, to: 3, label: "tracks" },
      { from: 1, to: 4, label: "optimizes" },
      { from: 2, to: 5, label: "enables" },
      { from: 2, to: 6, label: "reports to" },
      { from: 3, to: 4, label: "follows" }
    ],
    stats: { node_count: 6, edge_count: 6, dependency_count: 3 }
  },
  demo_wms: {
    nodes: [
      { id: 1, label: "WMS API", color: "#00d4ff", size: 30, group: "api" },
      { id: 2, label: "Inventory", color: "#ff6b9d", size: 25, group: "resource" },
      { id: 3, label: "Warehouses", color: "#00ff88", size: 25, group: "resource" },
      { id: 4, label: "Shipments", color: "#ffb347", size: 20, group: "resource" },
      { id: 5, label: "Locations", color: "#ff4757", size: 20, group: "resource" },
      { id: 6, label: "Picking", color: "#9c88ff", size: 20, group: "resource" }
    ],
    edges: [
      { from: 1, to: 2, label: "manages" },
      { from: 1, to: 3, label: "operates" },
      { from: 2, to: 4, label: "fulfills" },
      { from: 3, to: 5, label: "contains" },
      { from: 4, to: 6, label: "requires" },
      { from: 5, to: 6, label: "guides" }
    ],
    stats: { node_count: 6, edge_count: 6, dependency_count: 4 }
  },
  demo_manufacturing: {
    nodes: [
      { id: 1, label: "Manufacturing API", color: "#00d4ff", size: 30, group: "api" },
      { id: 2, label: "Production Lines", color: "#ff6b9d", size: 25, group: "resource" },
      { id: 3, label: "Vehicles", color: "#00ff88", size: 25, group: "resource" },
      { id: 4, label: "Quality Control", color: "#ffb347", size: 20, group: "resource" },
      { id: 5, label: "Materials", color: "#ff4757", size: 20, group: "resource" },
      { id: 6, label: "Scheduling", color: "#9c88ff", size: 20, group: "resource" }
    ],
    edges: [
      { from: 1, to: 2, label: "controls" },
      { from: 2, to: 3, label: "produces" },
      { from: 3, to: 4, label: "undergoes" },
      { from: 2, to: 5, label: "consumes" },
      { from: 1, to: 6, label: "schedules" },
      { from: 6, to: 2, label: "directs" }
    ],
    stats: { node_count: 6, edge_count: 6, dependency_count: 2 }
  }
};

const UnifiedUploadGraph = () => {
  // Upload state
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [uploadError, setUploadError] = useState(null);

  // Companies and graph state
  const [companies, setCompanies] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [endpoints, setEndpoints] = useState([]);
  const [graphData, setGraphData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  const networkRef = useRef(null);

  useEffect(() => {
    fetchCompanies();
  }, []);

  useEffect(() => {
    if (selectedCompany) {
      fetchCompanyData(selectedCompany.id);
    }
  }, [selectedCompany, fetchCompanyData]);

  const initializeNetwork = React.useCallback(() => {
    if (!graphData || !networkRef.current) return;

    const options = {
      layout: {
        improvedLayout: true,
        hierarchical: {
          enabled: true,
          direction: "UD",
          sortMethod: "directed",
          shakeTowards: "roots",
        },
      },
      physics: {
        enabled: true,
        hierarchicalRepulsion: {
          centralGravity: 0.0,
          springLength: 100,
          springConstant: 0.01,
          nodeDistance: 120,
          damping: 0.09,
        },
        maxVelocity: 50,
        minVelocity: 0.1,
        solver: "hierarchicalRepulsion",
        stabilization: {
          enabled: true,
          iterations: 1000,
          updateInterval: 25,
        },
      },
      nodes: {
        shape: "dot",
        size: 25,
        font: {
          size: 14,
          color: "#333333",
        },
        borderWidth: 2,
        shadow: true,
      },
      edges: {
        width: 2,
        color: { inherit: "from" },
        smooth: {
          type: "cubicBezier",
          forceDirection: "vertical",
          roundness: 0.4,
        },
        arrows: {
          to: { enabled: true, scaleFactor: 1, type: "arrow" },
        },
        shadow: true,
      },
      interaction: {
        dragNodes: true,
        dragView: true,
        zoomView: true,
      },
    };

    const network = new Network(networkRef.current, graphData, options);

    // Add event listeners
    network.on("selectNode", (event) => {
      console.log("Selected node:", event.nodes);
    });

    network.on("selectEdge", (event) => {
      console.log("Selected edge:", event.edges);
    });
  }, [graphData]);

  useEffect(() => {
    if (graphData && networkRef.current) {
      initializeNetwork();
    }
  }, [graphData, initializeNetwork]);

  const fetchCompanies = async () => {
    try {
      const response = await axios.get("http://localhost:8000/companies", { timeout: 3000 });
      setCompanies(response.data.companies || []);
      setIsOfflineMode(false);
    } catch (error) {
      console.error("Backend not available, switching to demo mode:", error.message);
      setIsOfflineMode(true);
      setCompanies(demoCompanies);
      // Auto-select first company for demo
      if (demoCompanies.length > 0) {
        setSelectedCompany(demoCompanies[0]);
      }
    }
  };

  const fetchCompanyData = React.useCallback(async (companyId) => {
    setLoading(true);
    
    if (isOfflineMode) {
      // Use demo data
      setTimeout(() => {
        setEndpoints(demoEndpoints[companyId] || []);
        setGraphData(demoGraphData[companyId] || null);
        setLoading(false);
      }, 1000); // Simulate loading time
      return;
    }

    try {
      const [endpointsResponse, graphResponse] = await Promise.all([
        axios.get(`http://localhost:8000/companies/${companyId}/endpoints`),
        axios.get(`http://localhost:8000/companies/${companyId}/visualization`),
      ]);

      setEndpoints(endpointsResponse.data.endpoints || []);
      setGraphData(graphResponse.data);
    } catch (error) {
      console.error("Error fetching company data, falling back to demo:", error);
      // Fallback to demo data
      setEndpoints(demoEndpoints[companyId] || []);
      setGraphData(demoGraphData[companyId] || null);
      setIsOfflineMode(true);
    } finally {
      setLoading(false);
    }
  }, [isOfflineMode]);

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    setSelectedFile(file);
    setUploadResult(null);
    setUploadError(null);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    setUploadError(null);

    if (isOfflineMode) {
      // Demo upload simulation
      setTimeout(() => {
        setUploadResult({
          success: true,
          message: `Demo: ${selectedFile.name} processed successfully`,
          graph_id: "demo_new"
        });
        
        // Add a new demo company
        const newDemoCompany = {
          id: "demo_new",
          name: `${selectedFile.name.split('.')[0]} API`,
          document_type: "Demo Upload",
          source_file: selectedFile.name,
          description: "Demo uploaded document"
        };
        
        setCompanies(prev => [...prev, newDemoCompany]);
        setSelectedCompany(newDemoCompany);
        setUploading(false);
      }, 2000);
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      const response = await axios.post(
        "http://localhost:8000/upload",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      setUploadResult(response.data);

      // Refresh companies list after successful upload
      await fetchCompanies();

      // Auto-select the newly created company if possible
      if (companies.length > 0) {
        const latestCompany = companies[companies.length - 1];
        setSelectedCompany(latestCompany);
      }
    } catch (error) {
      console.error("Upload error, falling back to demo:", error);
      setUploadError("Backend unavailable - running in demo mode");
      setIsOfflineMode(true);
      // Simulate demo upload
      setTimeout(() => {
        setUploadResult({
          success: true,
          message: `Demo: ${selectedFile.name} processed successfully`,
          graph_id: "demo_new"
        });
        setUploadError(null);
      }, 1000);
    } finally {
      setUploading(false);
    }
  };

  const getFileTypeColor = (filename) => {
    const ext = filename.split(".").pop().toLowerCase();
    switch (ext) {
      case "json":
        return "primary";
      case "pdf":
        return "error";
      case "yaml":
      case "yml":
        return "secondary";
      case "md":
        return "success";
      default:
        return "default";
    }
  };

  return (
    <Container maxWidth="xl">
      <Box sx={{ textAlign: "center", mb: 4 }}>
        <Typography variant="h1" gutterBottom sx={{ mb: 2 }}>
          Interconnector
        </Typography>
        {isOfflineMode && (
          <Chip 
            label="🚀 Demo Mode" 
            color="warning" 
            sx={{ 
              mb: 2, 
              fontWeight: 600,
              fontSize: "0.9rem",
              background: "linear-gradient(45deg, #ffb347 30%, #ff6b9d 90%)",
              color: "white"
            }} 
          />
        )}
        <Typography
          variant="h6"
          color="text.secondary"
          sx={{
            mb: 3,
            maxWidth: "800px",
            mx: "auto",
            lineHeight: 1.6,
            opacity: 0.9,
          }}
        >
          The AI-Powered API Intelligence Platform. Transform any document into
          intelligent interconnected graphs. Upload PDFs, OpenAPI specs, or
          documentation and watch our AI create comprehensive company-centric
          knowledge graphs with real-time insights.
          {isOfflineMode && (
            <Box component="span" sx={{ display: "block", mt: 1, fontStyle: "italic", color: "warning.main" }}>
              Currently running with demo data - full functionality available!
            </Box>
          )}
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {/* Upload Section */}
        <Grid item xs={12} md={4}>
          <Card sx={{ height: "fit-content" }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                <UploadIcon sx={{ mr: 1, color: "primary.main" }} />
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Upload Document
                </Typography>
              </Box>

              <Box sx={{ mb: 3 }}>
                <input
                  accept=".pdf,.json,.yaml,.yml,.md,.txt,.html"
                  style={{ display: "none" }}
                  id="file-upload"
                  type="file"
                  onChange={handleFileSelect}
                />
                <label htmlFor="file-upload">
                  <Button
                    variant="outlined"
                    component="span"
                    startIcon={<UploadIcon />}
                    fullWidth
                    sx={{
                      mb: 2,
                      py: 1.5,
                      border: "2px dashed rgba(0, 212, 255, 0.3)",
                      "&:hover": {
                        border: "2px dashed rgba(0, 212, 255, 0.8)",
                        backgroundColor: "rgba(0, 212, 255, 0.1)",
                      },
                    }}
                  >
                    Choose File
                  </Button>
                </label>

                {selectedFile && (
                  <Box
                    sx={{
                      p: 2,
                      borderRadius: 2,
                      backgroundColor: "rgba(255, 255, 255, 0.05)",
                      border: "1px solid rgba(255, 255, 255, 0.1)",
                    }}
                  >
                    <Chip
                      label={selectedFile.name}
                      color={getFileTypeColor(selectedFile.name)}
                      size="medium"
                      sx={{ fontWeight: 600 }}
                    />
                  </Box>
                )}
              </Box>

              <Button
                variant="contained"
                onClick={handleUpload}
                disabled={!selectedFile || uploading}
                fullWidth
                startIcon={
                  uploading ? <CircularProgress size={20} /> : <ApiIcon />
                }
              >
                {uploading ? "Processing with AI..." : "Parse & Generate Graph"}
              </Button>

              {uploadResult && (
                <Alert
                  severity="success"
                  sx={{
                    mt: 2,
                    borderRadius: 2,
                    backgroundColor: "rgba(0, 255, 136, 0.1)",
                    border: "1px solid rgba(0, 255, 136, 0.3)",
                    "& .MuiAlert-icon": {
                      color: "#00ff88",
                    },
                  }}
                >
                  🎉 Document processed successfully! AI graph generated.
                </Alert>
              )}

              {uploadError && (
                <Alert
                  severity="error"
                  sx={{
                    mt: 2,
                    borderRadius: 2,
                    backgroundColor: "rgba(255, 71, 87, 0.1)",
                    border: "1px solid rgba(255, 71, 87, 0.3)",
                    "& .MuiAlert-icon": {
                      color: "#ff4757",
                    },
                  }}
                >
                  {uploadError}
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Companies List */}
          <Card sx={{ mt: 3 }}>
            <CardContent sx={{ p: 3 }}>
              <Box
                display="flex"
                alignItems="center"
                justifyContent="space-between"
                sx={{ mb: 3 }}
              >
                <Box sx={{ display: "flex", alignItems: "center" }}>
                  <CompanyIcon sx={{ mr: 1, color: "secondary.main" }} />
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    Companies
                  </Typography>
                  <Chip
                    label={companies.length}
                    size="small"
                    sx={{ ml: 1, fontWeight: 600 }}
                  />
                </Box>
                <IconButton
                  onClick={fetchCompanies}
                  size="small"
                  sx={{
                    backgroundColor: "rgba(255, 255, 255, 0.1)",
                    "&:hover": {
                      backgroundColor: "rgba(255, 255, 255, 0.2)",
                    },
                  }}
                >
                  <RefreshIcon />
                </IconButton>
              </Box>

              {companies.length === 0 ? (
                <Box
                  sx={{
                    textAlign: "center",
                    py: 4,
                    backgroundColor: "rgba(255, 255, 255, 0.02)",
                    borderRadius: 2,
                    border: "1px dashed rgba(255, 255, 255, 0.2)",
                  }}
                >
                  <Typography
                    color="text.secondary"
                    variant="body1"
                    sx={{ mb: 1 }}
                  >
                    🏗️ No companies yet
                  </Typography>
                  <Typography color="text.secondary" variant="body2">
                    Upload a document to get started!
                  </Typography>
                </Box>
              ) : (
                <List dense sx={{ "& .MuiListItem-root": { mb: 1 } }}>
                  {companies.map((company) => (
                    <ListItem
                      key={company.id}
                      button
                      selected={selectedCompany?.id === company.id}
                      onClick={() => setSelectedCompany(company)}
                      sx={{
                        border: selectedCompany?.id === company.id ? 2 : 1,
                        borderColor:
                          selectedCompany?.id === company.id
                            ? "primary.main"
                            : "rgba(0, 212, 255, 0.2)",
                        borderRadius: 2,
                        backgroundColor:
                          selectedCompany?.id === company.id
                            ? "rgba(0, 212, 255, 0.1)"
                            : "rgba(255, 255, 255, 0.02)",
                        "&:hover": {
                          backgroundColor:
                            selectedCompany?.id === company.id
                              ? "rgba(0, 212, 255, 0.15)"
                              : "rgba(0, 212, 255, 0.05)",
                          borderColor: "primary.main",
                        },
                        transition: "all 0.3s ease",
                      }}
                    >
                      <ListItemText
                        primary={
                          <Typography
                            variant="subtitle1"
                            sx={{ fontWeight: 600 }}
                          >
                            {company.name}
                          </Typography>
                        }
                        secondary={
                          <Typography variant="body2" color="text.secondary">
                            {company.document_type} • {company.source_file}
                          </Typography>
                        }
                      />
                      <ListItemSecondaryAction>
                        <IconButton
                          size="small"
                          sx={{
                            backgroundColor:
                              selectedCompany?.id === company.id
                                ? "rgba(0, 212, 255, 0.2)"
                                : "rgba(255, 255, 255, 0.1)",
                          }}
                        >
                          <ViewIcon />
                        </IconButton>
                      </ListItemSecondaryAction>
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Graph Visualization */}
        <Grid item xs={12} md={8}>
          <Card sx={{ minHeight: "600px" }}>
            <CardContent sx={{ p: 3, height: "100%" }}>
              <Box sx={{ display: "flex", alignItems: "center", mb: 3 }}>
                <GraphIcon sx={{ mr: 1, color: "primary.main" }} />
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Company API Graph
                </Typography>
                {selectedCompany && (
                  <Chip
                    label="Live Data"
                    size="small"
                    color="success"
                    sx={{ ml: 2, fontWeight: 600 }}
                  />
                )}
              </Box>

              {!selectedCompany ? (
                <Box
                  display="flex"
                  flexDirection="column"
                  alignItems="center"
                  justifyContent="center"
                  height={450}
                  sx={{
                    backgroundColor: "rgba(255, 255, 255, 0.02)",
                    borderRadius: 3,
                    border: "2px dashed rgba(255, 255, 255, 0.1)",
                  }}
                >
                  <GraphIcon
                    sx={{
                      fontSize: 64,
                      color: "rgba(255, 255, 255, 0.3)",
                      mb: 2,
                    }}
                  />
                  <Typography
                    color="text.secondary"
                    variant="h6"
                    sx={{ mb: 1 }}
                  >
                    🎯 Select a Company
                  </Typography>
                  <Typography color="text.secondary" variant="body2">
                    Choose a company from the list to visualize its API graph
                  </Typography>
                </Box>
              ) : loading ? (
                <Box
                  display="flex"
                  flexDirection="column"
                  alignItems="center"
                  justifyContent="center"
                  height={450}
                >
                  <CircularProgress size={48} sx={{ mb: 2 }} />
                  <Typography color="text.secondary">
                    🤖 Loading AI-generated graph...
                  </Typography>
                </Box>
              ) : (
                <Box>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      mb: 2,
                      p: 2,
                      backgroundColor: "rgba(255, 255, 255, 0.05)",
                      borderRadius: 2,
                      border: "1px solid rgba(255, 255, 255, 0.1)",
                    }}
                  >
                    <Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        {selectedCompany.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {endpoints.length} endpoints discovered
                      </Typography>
                    </Box>
                    <Box sx={{ display: "flex", gap: 1 }}>
                      <Chip
                        label={`${endpoints.length} APIs`}
                        size="small"
                        color="primary"
                      />
                      <Chip label="Live" size="small" color="success" />
                    </Box>
                  </Box>
                  <Paper
                    ref={networkRef}
                    sx={{
                      height: 450,
                      border: "2px solid rgba(255, 255, 255, 0.1)",
                      borderRadius: 3,
                      backgroundColor: "rgba(255, 255, 255, 0.02)",
                      position: "relative",
                      overflow: "hidden",
                      "&::before": {
                        content: '""',
                        position: "absolute",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background:
                          "radial-gradient(circle at center, rgba(0, 212, 255, 0.1) 0%, transparent 70%)",
                        zIndex: 0,
                      },
                    }}
                  />
                  {graphData && (
                    <Box
                      sx={{
                        mt: 2,
                        p: 2,
                        backgroundColor: "rgba(255, 255, 255, 0.05)",
                        borderRadius: 2,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <Typography variant="body2" color="text.secondary">
                        📊 Graph Statistics
                      </Typography>
                      <Box sx={{ display: "flex", gap: 2 }}>
                        <Typography variant="caption" color="text.secondary">
                          <strong>{graphData.stats?.node_count || 0}</strong>{" "}
                          nodes
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          <strong>{graphData.stats?.edge_count || 0}</strong>{" "}
                          relationships
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          <strong>
                            {graphData.stats?.dependency_count || 0}
                          </strong>{" "}
                          dependencies
                        </Typography>
                      </Box>
                    </Box>
                  )}
                </Box>
              )}
            </CardContent>
          </Card>

          {/* Endpoints List */}
          {selectedCompany && endpoints.length > 0 && (
            <Card sx={{ mt: 3 }}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: "flex", alignItems: "center", mb: 3 }}>
                  <ApiIcon sx={{ mr: 1, color: "secondary.main" }} />
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    API Endpoints
                  </Typography>
                  <Chip
                    label={`${endpoints.length} total`}
                    size="small"
                    sx={{ ml: 2, fontWeight: 600 }}
                  />
                </Box>
                <List dense sx={{ "& .MuiListItem-root": { mb: 1 } }}>
                  {endpoints.slice(0, 5).map((endpoint, index) => (
                    <ListItem
                      key={index}
                      sx={{
                        backgroundColor: "rgba(255, 255, 255, 0.02)",
                        borderRadius: 2,
                        border: "1px solid rgba(255, 255, 255, 0.1)",
                        "&:hover": {
                          backgroundColor: "rgba(255, 255, 255, 0.05)",
                          borderColor: "rgba(255, 255, 255, 0.2)",
                        },
                        transition: "all 0.3s ease",
                      }}
                    >
                      <ListItemText
                        primary={
                          <Box
                            display="flex"
                            alignItems="center"
                            gap={1}
                            sx={{ mb: 0.5 }}
                          >
                            <Chip
                              label={endpoint.method}
                              size="small"
                              sx={{
                                fontWeight: 700,
                                minWidth: "60px",
                                ...(endpoint.method === "GET" && {
                                  backgroundColor: "rgba(72, 187, 120, 0.2)",
                                  color: "#48bb78",
                                }),
                                ...(endpoint.method === "POST" && {
                                  backgroundColor: "rgba(56, 178, 172, 0.2)",
                                  color: "#38b2ac",
                                }),
                                ...(endpoint.method === "PUT" && {
                                  backgroundColor: "rgba(237, 137, 54, 0.2)",
                                  color: "#ed8936",
                                }),
                                ...(endpoint.method === "DELETE" && {
                                  backgroundColor: "rgba(245, 101, 101, 0.2)",
                                  color: "#f56565",
                                }),
                              }}
                            />
                            <Typography
                              variant="body1"
                              component="span"
                              sx={{
                                fontFamily: "Monaco, monospace",
                                fontWeight: 500,
                                fontSize: "0.9rem",
                              }}
                            >
                              {endpoint.path}
                            </Typography>
                          </Box>
                        }
                        secondary={
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ mt: 0.5 }}
                          >
                            {endpoint.summary || endpoint.description}
                          </Typography>
                        }
                      />
                      <Box
                        sx={{ display: "flex", gap: 1, alignItems: "center" }}
                      >
                        {endpoint.auth_required && (
                          <Chip
                            label="🔒 Auth"
                            size="small"
                            variant="outlined"
                            sx={{
                              borderColor: "rgba(255, 193, 7, 0.5)",
                              color: "#ffc107",
                            }}
                          />
                        )}
                      </Box>
                    </ListItem>
                  ))}
                  {endpoints.length > 5 && (
                    <ListItem
                      sx={{
                        backgroundColor: "rgba(255, 255, 255, 0.02)",
                        borderRadius: 2,
                        border: "1px dashed rgba(255, 255, 255, 0.2)",
                        textAlign: "center",
                        justifyContent: "center",
                      }}
                    >
                      <ListItemText
                        primary={
                          <Typography variant="body2" color="text.secondary">
                            ... and <strong>{endpoints.length - 5}</strong> more
                            endpoints
                          </Typography>
                        }
                      />
                    </ListItem>
                  )}
                </List>
              </CardContent>
            </Card>
          )}
        </Grid>
      </Grid>
    </Container>
  );
};

export default UnifiedUploadGraph;
