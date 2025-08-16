import React, { useState, useEffect, useRef } from "react";
import {
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Alert,
  CircularProgress,
  Paper,
  IconButton,
  Tooltip,
} from "@mui/material";
import {
  Refresh as RefreshIcon,
  ZoomIn as ZoomInIcon,
  ZoomOut as ZoomOutIcon,
  CenterFocusStrong as CenterIcon,
  Download as DownloadIcon,
  Fullscreen as FullscreenIcon,
} from "@mui/icons-material";
import { useParams } from "react-router-dom";
import axios from "axios";

// Import vis.js for graph visualization
import { Network } from "vis-network/standalone/umd/vis-network.min.js";

const GraphVisualization = ({ selectedDocument }) => {
  const { docId } = useParams();
  const [graphData, setGraphData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [selectedEdge, setSelectedEdge] = useState(null);
  const [filterType, setFilterType] = useState("all");
  const [networkInstance, setNetworkInstance] = useState(null);
  const networkRef = useRef(null);

  useEffect(() => {
    if (docId) {
      fetchGraphData();
    }
  }, [docId]);

  const fetchGraphData = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/graph/${docId}/visualization`);
      setGraphData(response.data);
      setError(null);
    } catch (err) {
      console.error("Error fetching graph data:", err);
      setError("Failed to fetch graph data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (graphData && networkRef.current) {
      initializeNetwork();
    }
  }, [graphData, filterType]);

  const initializeNetwork = () => {
    if (!graphData || !networkRef.current) return;

    // Filter data based on selected type
    let filteredNodes = graphData.nodes;
    let filteredEdges = graphData.edges;

    if (filterType !== "all") {
      filteredNodes = graphData.nodes.filter(
        (node) => node.group === filterType
      );
      const nodeIds = new Set(filteredNodes.map((node) => node.id));
      filteredEdges = graphData.edges.filter(
        (edge) => nodeIds.has(edge.from) && nodeIds.has(edge.to)
      );
    }

    const data = {
      nodes: filteredNodes,
      edges: filteredEdges,
    };

    const options = {
      nodes: {
        shape: "dot",
        size: 20,
        font: {
          size: 12,
          color: "#333333",
        },
        borderWidth: 2,
        shadow: true,
        color: {
          border: "#2B7CE9",
          background: "#97C2FC",
          highlight: {
            border: "#2B7CE9",
            background: "#D2E5FF",
          },
        },
      },
      edges: {
        width: 2,
        color: {
          color: "#848484",
          highlight: "#848484",
        },
        arrows: {
          to: {
            enabled: true,
            scaleFactor: 1,
            type: "arrow",
          },
        },
        smooth: {
          type: "continuous",
        },
        font: {
          size: 10,
          color: "#666666",
        },
      },
      physics: {
        stabilization: { iterations: 150 },
        barnesHut: {
          gravitationalConstant: -2000,
          centralGravity: 0.1,
          springLength: 100,
          springConstant: 0.05,
          damping: 0.09,
          avoidOverlap: 0.1,
        },
      },
      interaction: {
        hover: true,
        selectConnectedEdges: false,
        tooltipDelay: 300,
      },
      layout: {
        improvedLayout: true,
      },
    };

    // Color nodes by type
    const colorMap = {
      Document: "#FF6B6B",
      Endpoint: "#4ECDC4",
      Schema: "#45B7D1",
      Tag: "#FFA07A",
      Parameter: "#98D8C8",
      Response: "#F7DC6F",
      Property: "#BB8FCE",
      Heading: "#85C1E9",
    };

    data.nodes = data.nodes.map((node) => ({
      ...node,
      color: {
        background: colorMap[node.group] || "#97C2FC",
        border: "#2B7CE9",
      },
    }));

    const network = new Network(networkRef.current, data, options);

    // Event handlers
    network.on("selectNode", (event) => {
      if (event.nodes.length > 0) {
        const nodeId = event.nodes[0];
        const node = data.nodes.find((n) => n.id === nodeId);
        setSelectedNode(node);
        setSelectedEdge(null);
      }
    });

    network.on("selectEdge", (event) => {
      if (event.edges.length > 0) {
        const edgeId = event.edges[0];
        const edge = data.edges.find((e) => e.id === edgeId);
        setSelectedEdge(edge);
        setSelectedNode(null);
      }
    });

    network.on("deselectNode", () => {
      setSelectedNode(null);
    });

    network.on("deselectEdge", () => {
      setSelectedEdge(null);
    });

    setNetworkInstance(network);
  };

  const handleZoomIn = () => {
    if (networkInstance) {
      const scale = networkInstance.getScale();
      networkInstance.moveTo({ scale: scale * 1.2 });
    }
  };

  const handleZoomOut = () => {
    if (networkInstance) {
      const scale = networkInstance.getScale();
      networkInstance.moveTo({ scale: scale * 0.8 });
    }
  };

  const handleCenter = () => {
    if (networkInstance) {
      networkInstance.fit();
    }
  };

  const handleRefresh = () => {
    fetchGraphData();
  };

  const handleDownload = () => {
    if (networkInstance) {
      const canvas = networkInstance.canvas.frame.canvas;
      const link = document.createElement("a");
      link.download = `api-graph-${docId}.png`;
      link.href = canvas.toDataURL();
      link.click();
    }
  };

  const getUniqueGroups = () => {
    if (!graphData) return [];
    const groups = new Set(graphData.nodes.map((node) => node.group));
    return Array.from(groups).sort();
  };

  if (loading) {
    return (
      <Container maxWidth="lg">
        <Box
          display="flex"
          justifyContent="center"
          alignItems="center"
          minHeight="400px"
        >
          <CircularProgress />
          <Typography variant="h6" sx={{ ml: 2 }}>
            Loading graph visualization...
          </Typography>
        </Box>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="lg">
        <Alert severity="error">
          {error}
          <Button onClick={handleRefresh} sx={{ ml: 2 }}>
            Retry
          </Button>
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl">
      <Typography variant="h4" gutterBottom>
        API Graph Visualization
      </Typography>

      {selectedDocument && (
        <Typography variant="subtitle1" color="text.secondary" gutterBottom>
          Document: {selectedDocument.filename}
        </Typography>
      )}

      <Grid container spacing={3}>
        {/* Controls */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center" gap={2} flexWrap="wrap">
                <FormControl size="small" sx={{ minWidth: 120 }}>
                  <InputLabel>Filter</InputLabel>
                  <Select
                    value={filterType}
                    label="Filter"
                    onChange={(e) => setFilterType(e.target.value)}
                  >
                    <MenuItem value="all">All Nodes</MenuItem>
                    {getUniqueGroups().map((group) => (
                      <MenuItem key={group} value={group}>
                        {group}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <Box display="flex" gap={1}>
                  <Tooltip title="Zoom In">
                    <IconButton onClick={handleZoomIn}>
                      <ZoomInIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Zoom Out">
                    <IconButton onClick={handleZoomOut}>
                      <ZoomOutIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Center">
                    <IconButton onClick={handleCenter}>
                      <CenterIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Refresh">
                    <IconButton onClick={handleRefresh}>
                      <RefreshIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Download">
                    <IconButton onClick={handleDownload}>
                      <DownloadIcon />
                    </IconButton>
                  </Tooltip>
                </Box>

                {graphData && (
                  <Box display="flex" gap={1} alignItems="center">
                    <Chip
                      label={`${graphData.stats.node_count} nodes`}
                      size="small"
                    />
                    <Chip
                      label={`${graphData.stats.edge_count} edges`}
                      size="small"
                    />
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Main Visualization */}
        <Grid item xs={12} lg={8}>
          <Card>
            <CardContent>
              <div
                ref={networkRef}
                style={{
                  width: "100%",
                  height: "600px",
                  border: "1px solid #ccc",
                  borderRadius: "4px",
                }}
              />
            </CardContent>
          </Card>
        </Grid>

        {/* Node/Edge Details */}
        <Grid item xs={12} lg={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Selection Details
              </Typography>

              {selectedNode && (
                <Paper elevation={1} sx={{ p: 2, mb: 2 }}>
                  <Typography variant="subtitle1" gutterBottom>
                    Node: {selectedNode.label}
                  </Typography>
                  <Chip
                    label={selectedNode.group}
                    size="small"
                    color="primary"
                    sx={{ mb: 1 }}
                  />
                  {selectedNode.title && (
                    <Typography variant="body2" color="text.secondary">
                      {selectedNode.title}
                    </Typography>
                  )}
                  {selectedNode.properties && (
                    <Box mt={1}>
                      <Typography
                        variant="caption"
                        display="block"
                        gutterBottom
                      >
                        Properties:
                      </Typography>
                      {Object.entries(selectedNode.properties).map(
                        ([key, value]) => (
                          <Typography key={key} variant="body2" component="div">
                            <strong>{key}:</strong> {String(value)}
                          </Typography>
                        )
                      )}
                    </Box>
                  )}
                </Paper>
              )}

              {selectedEdge && (
                <Paper elevation={1} sx={{ p: 2, mb: 2 }}>
                  <Typography variant="subtitle1" gutterBottom>
                    Relationship: {selectedEdge.label}
                  </Typography>
                  <Typography variant="body2">
                    From: {selectedEdge.from}
                  </Typography>
                  <Typography variant="body2">To: {selectedEdge.to}</Typography>
                </Paper>
              )}

              {!selectedNode && !selectedEdge && (
                <Typography color="text.secondary">
                  Click on a node or edge to see details
                </Typography>
              )}

              {/* Legend */}
              <Box mt={3}>
                <Typography variant="subtitle2" gutterBottom>
                  Node Types
                </Typography>
                <Box display="flex" flexDirection="column" gap={1}>
                  {getUniqueGroups().map((group) => (
                    <Box key={group} display="flex" alignItems="center" gap={1}>
                      <Box
                        sx={{
                          width: 12,
                          height: 12,
                          borderRadius: "50%",
                          bgcolor:
                            {
                              Document: "#FF6B6B",
                              Endpoint: "#4ECDC4",
                              Schema: "#45B7D1",
                              Tag: "#FFA07A",
                              Parameter: "#98D8C8",
                              Response: "#F7DC6F",
                              Property: "#BB8FCE",
                              Heading: "#85C1E9",
                            }[group] || "#97C2FC",
                        }}
                      />
                      <Typography variant="body2">{group}</Typography>
                    </Box>
                  ))}
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
};

export default GraphVisualization;
