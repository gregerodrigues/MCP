import React, { useState, useEffect } from "react";
import {
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Alert,
  CircularProgress,
  Chip,
  List,
  ListItem,
  ListItemText,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  LinearProgress,
  Button,
} from "@mui/material";
import {
  ExpandMore as ExpandMoreIcon,
  Api as ApiIcon,
  Schema as SchemaIcon,
  Tag as TagIcon,
  Assessment as MetricsIcon,
  Refresh as RefreshIcon,
} from "@mui/icons-material";
import { useParams } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import axios from "axios";

const APIAnalysis = ({ selectedDocument }) => {
  const { docId } = useParams();
  const [analysisData, setAnalysisData] = useState(null);
  const [summaryData, setSummaryData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (docId) {
      fetchAnalysisData();
    }
  }, [docId]);

  const fetchAnalysisData = async () => {
    try {
      setLoading(true);

      // Fetch complexity analysis and summary in parallel
      const [complexityResponse, summaryResponse] = await Promise.all([
        axios.post("/graph/query", {
          query: `
            MATCH (d:Document {id: $doc_id})
            OPTIONAL MATCH (d)-[:HAS_ENDPOINT]->(e:Endpoint)
            OPTIONAL MATCH (d)-[:HAS_SCHEMA]->(s:Schema)
            OPTIONAL MATCH (d)-[:HAS_TAG]->(t:Tag)
            RETURN 
              count(DISTINCT e) as endpoint_count,
              count(DISTINCT s) as schema_count,
              count(DISTINCT t) as tag_count
          `,
          parameters: { doc_id: docId },
        }),
        fetchDocumentSummary(),
      ]);

      // Get method distribution
      const methodResponse = await axios.post("/graph/query", {
        query: `
          MATCH (d:Document {id: $doc_id})-[:HAS_ENDPOINT]->(e:Endpoint)
          RETURN e.method as method, count(e) as count
          ORDER BY count DESC
        `,
        parameters: { doc_id: docId },
      });

      // Get tag distribution
      const tagResponse = await axios.post("/graph/query", {
        query: `
          MATCH (d:Document {id: $doc_id})-[:HAS_TAG]->(t:Tag)
          OPTIONAL MATCH (e:Endpoint)-[:TAGGED_WITH]->(t)
          RETURN t.name as tag, count(e) as endpoint_count
          ORDER BY endpoint_count DESC
          LIMIT 10
        `,
        parameters: { doc_id: docId },
      });

      // Get endpoint complexity
      const endpointComplexityResponse = await axios.post("/graph/query", {
        query: `
          MATCH (d:Document {id: $doc_id})-[:HAS_ENDPOINT]->(e:Endpoint)
          OPTIONAL MATCH (e)-[:HAS_PARAMETER]->(p:Parameter)
          RETURN e.path as endpoint, e.method as method, count(p) as param_count
          ORDER BY param_count DESC
          LIMIT 10
        `,
        parameters: { doc_id: docId },
      });

      // Get schema complexity
      const schemaComplexityResponse = await axios.post("/graph/query", {
        query: `
          MATCH (d:Document {id: $doc_id})-[:HAS_SCHEMA]->(s:Schema)
          OPTIONAL MATCH (s)-[:HAS_PROPERTY]->(prop:Property)
          RETURN s.name as schema, count(prop) as property_count
          ORDER BY property_count DESC
          LIMIT 10
        `,
        parameters: { doc_id: docId },
      });

      setAnalysisData({
        overview: complexityResponse.data.data[0] || {},
        methodDistribution: methodResponse.data.data || [],
        tagDistribution: tagResponse.data.data || [],
        endpointComplexity: endpointComplexityResponse.data.data || [],
        schemaComplexity: schemaComplexityResponse.data.data || [],
      });

      setSummaryData(summaryResponse);
      setError(null);
    } catch (err) {
      console.error("Error fetching analysis data:", err);
      setError("Failed to fetch analysis data");
    } finally {
      setLoading(false);
    }
  };

  const fetchDocumentSummary = async () => {
    try {
      const response = await axios.get(`/documents/${docId}`);
      return response.data;
    } catch (err) {
      console.error("Error fetching document summary:", err);
      return null;
    }
  };

  const calculateComplexityScore = (data) => {
    if (!data.overview) return 0;

    const { endpoint_count = 0, schema_count = 0 } = data.overview;
    const avgParams =
      data.endpointComplexity.length > 0
        ? data.endpointComplexity.reduce(
            (sum, item) => sum + item.param_count,
            0
          ) / data.endpointComplexity.length
        : 0;

    let score = 0;
    score += Math.min(endpoint_count * 0.5, 30); // 0-30 points
    score += Math.min(schema_count * 0.4, 20); // 0-20 points
    score += Math.min(avgParams * 2, 25); // 0-25 points

    return Math.min(score, 100);
  };

  const getComplexityLevel = (score) => {
    if (score < 30) return { level: "Low", color: "success" };
    if (score < 60) return { level: "Medium", color: "warning" };
    return { level: "High", color: "error" };
  };

  const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884D8"];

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
            Analyzing API structure...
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
          <Button onClick={fetchAnalysisData} sx={{ ml: 2 }}>
            <RefreshIcon sx={{ mr: 1 }} />
            Retry
          </Button>
        </Alert>
      </Container>
    );
  }

  const complexityScore = calculateComplexityScore(analysisData);
  const complexity = getComplexityLevel(complexityScore);

  return (
    <Container maxWidth="xl">
      <Typography variant="h4" gutterBottom>
        API Analysis
      </Typography>

      {selectedDocument && (
        <Typography variant="subtitle1" color="text.secondary" gutterBottom>
          Document: {selectedDocument.filename}
        </Typography>
      )}

      <Grid container spacing={3}>
        {/* Overview Cards */}
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <ApiIcon color="primary" sx={{ mr: 2 }} />
                <Box>
                  <Typography variant="h4" component="div">
                    {analysisData?.overview?.endpoint_count || 0}
                  </Typography>
                  <Typography color="text.secondary">Endpoints</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <SchemaIcon color="secondary" sx={{ mr: 2 }} />
                <Box>
                  <Typography variant="h4" component="div">
                    {analysisData?.overview?.schema_count || 0}
                  </Typography>
                  <Typography color="text.secondary">Schemas</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <TagIcon color="success" sx={{ mr: 2 }} />
                <Box>
                  <Typography variant="h4" component="div">
                    {analysisData?.overview?.tag_count || 0}
                  </Typography>
                  <Typography color="text.secondary">Tags</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <MetricsIcon color="info" sx={{ mr: 2 }} />
                <Box>
                  <Typography variant="h4" component="div">
                    {complexityScore.toFixed(0)}
                  </Typography>
                  <Typography color="text.secondary">
                    Complexity Score
                  </Typography>
                  <Chip
                    label={complexity.level}
                    color={complexity.color}
                    size="small"
                    sx={{ mt: 0.5 }}
                  />
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Complexity Analysis */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Complexity Analysis
              </Typography>
              <Box mb={2}>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Overall Complexity: {complexity.level} (
                  {complexityScore.toFixed(1)}/100)
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={complexityScore}
                  color={complexity.color}
                  sx={{ height: 8, borderRadius: 4 }}
                />
              </Box>
              <Typography variant="body2" color="text.secondary">
                {complexity.level === "Low" &&
                  "Simple API with few endpoints and schemas"}
                {complexity.level === "Medium" &&
                  "Moderately complex API with reasonable structure"}
                {complexity.level === "High" &&
                  "Complex API with many endpoints and intricate relationships"}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Charts */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                HTTP Method Distribution
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={analysisData?.methodDistribution || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="method" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#8884d8" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Tag Distribution
              </Typography>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={analysisData?.tagDistribution?.slice(0, 5) || []}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ tag, endpoint_count }) =>
                      `${tag} (${endpoint_count})`
                    }
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="endpoint_count"
                  >
                    {(analysisData?.tagDistribution?.slice(0, 5) || []).map(
                      (entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      )
                    )}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Detailed Analysis */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Most Complex Endpoints
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Method</TableCell>
                      <TableCell>Endpoint</TableCell>
                      <TableCell align="right">Parameters</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(analysisData?.endpointComplexity || [])
                      .slice(0, 5)
                      .map((row, index) => (
                        <TableRow key={index}>
                          <TableCell>
                            <Chip
                              label={row.method}
                              size="small"
                              color={
                                row.method === "GET"
                                  ? "primary"
                                  : row.method === "POST"
                                  ? "secondary"
                                  : row.method === "PUT"
                                  ? "warning"
                                  : row.method === "DELETE"
                                  ? "error"
                                  : "default"
                              }
                            />
                          </TableCell>
                          <TableCell sx={{ fontSize: "0.8rem" }}>
                            {row.endpoint}
                          </TableCell>
                          <TableCell align="right">{row.param_count}</TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Most Complex Schemas
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Schema Name</TableCell>
                      <TableCell align="right">Properties</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(analysisData?.schemaComplexity || [])
                      .slice(0, 5)
                      .map((row, index) => (
                        <TableRow key={index}>
                          <TableCell>{row.schema}</TableCell>
                          <TableCell align="right">
                            {row.property_count}
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Document Summary */}
        {summaryData && (
          <Grid item xs={12}>
            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="h6">Document Information</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <Grid container spacing={2}>
                  <Grid item xs={12} md={6}>
                    <Typography variant="subtitle2" gutterBottom>
                      Basic Information
                    </Typography>
                    <Typography variant="body2">
                      <strong>Filename:</strong> {summaryData.filename}
                    </Typography>
                    <Typography variant="body2">
                      <strong>Type:</strong> {summaryData.type}
                    </Typography>
                    <Typography variant="body2">
                      <strong>Uploaded:</strong>{" "}
                      {new Date(summaryData.timestamp * 1000).toLocaleString()}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    {summaryData.parsed_data?.info && (
                      <>
                        <Typography variant="subtitle2" gutterBottom>
                          API Information
                        </Typography>
                        <Typography variant="body2">
                          <strong>Title:</strong>{" "}
                          {summaryData.parsed_data.info.title}
                        </Typography>
                        <Typography variant="body2">
                          <strong>Version:</strong>{" "}
                          {summaryData.parsed_data.info.version}
                        </Typography>
                        {summaryData.parsed_data.info.description && (
                          <Typography variant="body2" sx={{ mt: 1 }}>
                            <strong>Description:</strong>{" "}
                            {summaryData.parsed_data.info.description.substring(
                              0,
                              200
                            )}
                            ...
                          </Typography>
                        )}
                      </>
                    )}
                  </Grid>
                </Grid>
              </AccordionDetails>
            </Accordion>
          </Grid>
        )}
      </Grid>
    </Container>
  );
};

export default APIAnalysis;
