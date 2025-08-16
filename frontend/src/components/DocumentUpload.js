import React, { useState, useCallback } from "react";
import {
  Container,
  Paper,
  Typography,
  Box,
  Button,
  Alert,
  LinearProgress,
  Card,
  CardContent,
  Grid,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider,
} from "@mui/material";
import {
  CloudUpload as UploadIcon,
  Description as FileIcon,
  CheckCircle as SuccessIcon,
  Error as ErrorIcon,
} from "@mui/icons-material";
import { useDropzone } from "react-dropzone";
import axios from "axios";

const DocumentUpload = ({ onDocumentUploaded }) => {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadResult, setUploadResult] = useState(null);
  const [error, setError] = useState(null);
  const [urlInput, setUrlInput] = useState("");
  const [fileType, setFileType] = useState("auto");

  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles.length > 0) {
      handleFileUpload(acceptedFiles[0]);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive, acceptedFiles } =
    useDropzone({
      onDrop,
      accept: {
        "application/json": [".json"],
        "application/x-yaml": [".yaml", ".yml"],
        "text/yaml": [".yaml", ".yml"],
        "application/pdf": [".pdf"],
        "text/markdown": [".md"],
        "text/plain": [".txt"],
      },
      multiple: false,
      maxSize: 50 * 1024 * 1024, // 50MB
    });

  const handleFileUpload = async (file) => {
    setUploading(true);
    setUploadProgress(0);
    setError(null);
    setUploadResult(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await axios.post("/upload", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        onUploadProgress: (progressEvent) => {
          const progress = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          setUploadProgress(progress);
        },
      });

      setUploadResult(response.data);
      if (onDocumentUploaded) {
        onDocumentUploaded(response.data);
      }
    } catch (err) {
      console.error("Upload error:", err);
      setError(err.response?.data?.detail || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleUrlUpload = async () => {
    if (!urlInput.trim()) {
      setError("Please enter a valid URL");
      return;
    }

    setUploading(true);
    setError(null);
    setUploadResult(null);

    try {
      const response = await axios.post("/parse/openapi", {
        url: urlInput.trim(),
        file_type: "openapi",
      });

      setUploadResult(response.data);
      if (onDocumentUploaded) {
        onDocumentUploaded(response.data);
      }
    } catch (err) {
      console.error("URL upload error:", err);
      setError(err.response?.data?.detail || "Failed to fetch from URL");
    } finally {
      setUploading(false);
    }
  };

  const getSupportedFormats = () => [
    { ext: ".json", desc: "OpenAPI/Swagger JSON specifications" },
    { ext: ".yaml/.yml", desc: "OpenAPI/Swagger YAML specifications" },
    { ext: ".pdf", desc: "PDF documents (parsed with Docling)" },
    { ext: ".md", desc: "Markdown documentation" },
    { ext: ".txt", desc: "Plain text files" },
  ];

  return (
    <Container maxWidth="lg">
      <Typography variant="h4" gutterBottom>
        Upload API Documentation
      </Typography>

      <Typography variant="body1" color="text.secondary" paragraph>
        Upload your API documentation files to parse and visualize their
        structure. Supports OpenAPI/Swagger specs, PDFs, and various text
        formats.
      </Typography>

      <Grid container spacing={4}>
        {/* File Upload */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                File Upload
              </Typography>

              <Paper
                {...getRootProps()}
                sx={{
                  p: 4,
                  border: "2px dashed",
                  borderColor: isDragActive ? "primary.main" : "grey.300",
                  bgcolor: isDragActive ? "primary.light" : "grey.50",
                  cursor: "pointer",
                  textAlign: "center",
                  "&:hover": {
                    borderColor: "primary.main",
                    bgcolor: "primary.light",
                  },
                }}
              >
                <input {...getInputProps()} />
                <UploadIcon
                  sx={{ fontSize: 48, color: "primary.main", mb: 2 }}
                />
                <Typography variant="h6" gutterBottom>
                  {isDragActive
                    ? "Drop the file here"
                    : "Drag & drop a file here"}
                </Typography>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  or click to select a file
                </Typography>
                <Button variant="contained" sx={{ mt: 2 }}>
                  Choose File
                </Button>
              </Paper>

              {acceptedFiles.length > 0 && (
                <Box mt={2}>
                  <Typography variant="subtitle2" gutterBottom>
                    Selected File:
                  </Typography>
                  <Box display="flex" alignItems="center">
                    <FileIcon sx={{ mr: 1 }} />
                    <Typography variant="body2">
                      {acceptedFiles[0].name} (
                      {Math.round(acceptedFiles[0].size / 1024)} KB)
                    </Typography>
                  </Box>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* URL Upload */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                URL Import
              </Typography>

              <TextField
                fullWidth
                label="OpenAPI Specification URL"
                placeholder="https://api.example.com/openapi.json"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                sx={{ mb: 2 }}
              />

              <Button
                variant="contained"
                fullWidth
                onClick={handleUrlUpload}
                disabled={uploading || !urlInput.trim()}
              >
                Import from URL
              </Button>

              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Import OpenAPI specifications directly from URLs
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Progress and Results */}
        <Grid item xs={12}>
          {uploading && (
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Processing Document...
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={uploadProgress}
                  sx={{ mb: 1 }}
                />
                <Typography variant="body2" color="text.secondary">
                  {uploadProgress}% complete
                </Typography>
              </CardContent>
            </Card>
          )}

          {error && (
            <Alert
              severity="error"
              icon={<ErrorIcon />}
              action={
                <Button
                  color="inherit"
                  size="small"
                  onClick={() => setError(null)}
                >
                  Dismiss
                </Button>
              }
            >
              {error}
            </Alert>
          )}

          {uploadResult && (
            <Alert severity="success" icon={<SuccessIcon />}>
              <Typography variant="subtitle2" gutterBottom>
                Document processed successfully!
              </Typography>
              <Typography variant="body2">{uploadResult.message}</Typography>
              {uploadResult.graph_id && (
                <Box mt={1}>
                  <Button size="small" href={`/graph/${uploadResult.graph_id}`}>
                    View Graph
                  </Button>
                  <Button
                    size="small"
                    href={`/analysis/${uploadResult.graph_id}`}
                    sx={{ ml: 1 }}
                  >
                    View Analysis
                  </Button>
                </Box>
              )}
            </Alert>
          )}
        </Grid>

        {/* Supported Formats */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Supported Formats
              </Typography>
              <Grid container spacing={2}>
                {getSupportedFormats().map((format, index) => (
                  <Grid item xs={12} sm={6} md={4} key={index}>
                    <Box display="flex" alignItems="center">
                      <FileIcon color="primary" sx={{ mr: 1 }} />
                      <Box>
                        <Typography variant="subtitle2">
                          {format.ext}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {format.desc}
                        </Typography>
                      </Box>
                    </Box>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Features */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                What happens after upload?
              </Typography>
              <Grid container spacing={3}>
                <Grid item xs={12} sm={4}>
                  <Box textAlign="center">
                    <FileIcon color="primary" sx={{ fontSize: 40, mb: 1 }} />
                    <Typography variant="subtitle1" gutterBottom>
                      Document Parsing
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Extract endpoints, schemas, and relationships from your
                      API documentation
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Box textAlign="center">
                    <UploadIcon color="primary" sx={{ fontSize: 40, mb: 1 }} />
                    <Typography variant="subtitle1" gutterBottom>
                      Graph Creation
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Build a knowledge graph in Neo4j showing API structure and
                      connections
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Box textAlign="center">
                    <SuccessIcon color="primary" sx={{ fontSize: 40, mb: 1 }} />
                    <Typography variant="subtitle1" gutterBottom>
                      Visualization
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Interactive graph visualization and detailed API analysis
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
};

export default DocumentUpload;
