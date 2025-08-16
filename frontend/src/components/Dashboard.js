import React, { useState, useEffect } from "react";
import {
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Alert,
} from "@mui/material";
import {
  Visibility as ViewIcon,
  Analytics as AnalyticsIcon,
  AccountTree as GraphIcon,
  Description as DocIcon,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const Dashboard = ({ documents, onDocumentSelected }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [serverDocuments, setServerDocuments] = useState([]);
  const [companies, setCompanies] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      // Fetch both documents and companies
      const [documentsResponse, companiesResponse] = await Promise.all([
        axios.get("/documents"),
        axios.get("/companies"),
      ]);

      setServerDocuments(documentsResponse.data.documents || []);
      setCompanies(companiesResponse.data.companies || []);
      setError(null);
    } catch (err) {
      console.error("Error fetching data:", err);
      setError("Failed to fetch data from server");
    } finally {
      setLoading(false);
    }
  };

  const handleViewGraph = (doc) => {
    onDocumentSelected(doc);
    navigate(`/graph/${doc.id}`);
  };

  const handleViewCompanyGraph = (company) => {
    navigate(`/company/${company.id}/graph`);
  };

  const handleViewCompanyEndpoints = (company) => {
    navigate(`/company/${company.id}/endpoints`);
  };

  const handleViewAnalysis = (doc) => {
    onDocumentSelected(doc);
    navigate(`/analysis/${doc.id}`);
  };

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp * 1000).toLocaleString();
  };

  const getFileTypeColor = (type) => {
    switch (type) {
      case ".json":
        return "primary";
      case ".yaml":
      case ".yml":
        return "secondary";
      case ".pdf":
        return "error";
      case ".md":
        return "success";
      default:
        return "default";
    }
  };

  if (loading) {
    return (
      <Container maxWidth="lg">
        <Typography variant="h4" gutterBottom>
          Loading documents...
        </Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg">
      <Typography variant="h4" gutterBottom>
        API Documentation Dashboard
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Summary Cards */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <DocIcon color="primary" sx={{ mr: 2 }} />
                <Box>
                  <Typography variant="h6" component="div">
                    {serverDocuments.length}
                  </Typography>
                  <Typography color="text.secondary">
                    Total Documents
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <GraphIcon color="secondary" sx={{ mr: 2 }} />
                <Box>
                  <Typography variant="h6" component="div">
                    {
                      serverDocuments.filter((doc) => doc.type === ".json")
                        .length
                    }
                  </Typography>
                  <Typography color="text.secondary">
                    API Specifications
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Box display="flex" alignItems="center">
                <AnalyticsIcon color="success" sx={{ mr: 2 }} />
                <Box>
                  <Typography variant="h6" component="div">
                    {
                      serverDocuments.filter((doc) => doc.type === ".pdf")
                        .length
                    }
                  </Typography>
                  <Typography color="text.secondary">PDF Documents</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Documents List */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Recent Documents
              </Typography>

              {serverDocuments.length === 0 ? (
                <Box textAlign="center" py={4}>
                  <Typography color="text.secondary" gutterBottom>
                    No documents uploaded yet
                  </Typography>
                  <Button
                    variant="contained"
                    onClick={() => navigate("/upload")}
                  >
                    Upload Your First Document
                  </Button>
                </Box>
              ) : (
                <List>
                  {serverDocuments.map((doc) => (
                    <ListItem key={doc.id} divider>
                      <ListItemText
                        primary={
                          <Box display="flex" alignItems="center" gap={1}>
                            <Typography variant="subtitle1">
                              {doc.filename}
                            </Typography>
                            <Chip
                              label={doc.type}
                              size="small"
                              color={getFileTypeColor(doc.type)}
                            />
                          </Box>
                        }
                        secondary={`Uploaded: ${formatTimestamp(
                          doc.timestamp
                        )}`}
                      />
                      <ListItemSecondaryAction>
                        <IconButton
                          edge="end"
                          onClick={() => handleViewGraph(doc)}
                          title="View Graph"
                          sx={{ mr: 1 }}
                        >
                          <GraphIcon />
                        </IconButton>
                        <IconButton
                          edge="end"
                          onClick={() => handleViewAnalysis(doc)}
                          title="View Analysis"
                        >
                          <AnalyticsIcon />
                        </IconButton>
                      </ListItemSecondaryAction>
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Quick Actions */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Quick Actions
              </Typography>
              <Box display="flex" gap={2} flexWrap="wrap">
                <Button
                  variant="contained"
                  startIcon={<DocIcon />}
                  onClick={() => navigate("/upload")}
                >
                  Upload Document
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<GraphIcon />}
                  disabled={serverDocuments.length === 0}
                  onClick={() => {
                    if (serverDocuments.length > 0) {
                      handleViewGraph(serverDocuments[0]);
                    }
                  }}
                >
                  View Latest Graph
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<AnalyticsIcon />}
                  disabled={serverDocuments.length === 0}
                  onClick={() => {
                    if (serverDocuments.length > 0) {
                      handleViewAnalysis(serverDocuments[0]);
                    }
                  }}
                >
                  Analyze API
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
};

export default Dashboard;
