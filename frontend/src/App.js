import React, { useState } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { Box } from "@mui/material";

import Navbar from "./components/Navbar";
import Dashboard from "./components/Dashboard";
import DocumentUpload from "./components/DocumentUpload";
import GraphVisualization from "./components/GraphVisualization";
import APIAnalysis from "./components/APIAnalysis";
import UnifiedUploadGraph from "./components/UnifiedUploadGraph";
import MCPDemo from "./components/MCPDemo";

const theme = createTheme({
  palette: {
    mode: "dark",
    primary: {
      main: "#00d4ff",
      light: "#4de6ff",
      dark: "#0099cc",
    },
    secondary: {
      main: "#ff6b9d",
      light: "#ff9bb8",
      dark: "#cc5579",
    },
    background: {
      default: "#0a0e1a",
      paper: "rgba(255, 255, 255, 0.08)",
    },
    text: {
      primary: "#ffffff",
      secondary: "rgba(255, 255, 255, 0.8)",
    },
    success: {
      main: "#00ff88",
      light: "#4dffaa",
      dark: "#00cc6a",
    },
    warning: {
      main: "#ffb347",
      light: "#ffc875",
      dark: "#cc8f39",
    },
    error: {
      main: "#ff4757",
      light: "#ff6b7a",
      dark: "#cc3946",
    },
  },
  typography: {
    fontFamily:
      "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    h1: {
      fontWeight: 700,
      fontSize: "3rem",
      background: "linear-gradient(45deg, #00d4ff 30%, #ff6b9d 90%)",
      WebkitBackgroundClip: "text",
      WebkitTextFillColor: "transparent",
    },
    h4: {
      fontWeight: 600,
      fontSize: "2rem",
    },
    h5: {
      fontWeight: 500,
    },
    h6: {
      fontWeight: 600,
    },
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          background: "rgba(255, 255, 255, 0.08)",
          backdropFilter: "blur(20px)",
          border: "1px solid rgba(0, 212, 255, 0.2)",
          borderRadius: "16px",
          boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4)",
          "&:hover": {
            border: "1px solid rgba(0, 212, 255, 0.3)",
            boxShadow: "0 12px 40px rgba(0, 212, 255, 0.1)",
          },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: "12px",
          textTransform: "none",
          fontWeight: 600,
          padding: "12px 24px",
        },
        contained: {
          background: "linear-gradient(45deg, #00d4ff 30%, #ff6b9d 90%)",
          boxShadow: "0 4px 20px rgba(0, 212, 255, 0.3)",
          "&:hover": {
            background: "linear-gradient(45deg, #4de6ff 30%, #ff9bb8 90%)",
            boxShadow: "0 6px 25px rgba(0, 212, 255, 0.4)",
            transform: "translateY(-2px)",
          },
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          background: "rgba(10, 14, 26, 0.95)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid rgba(0, 212, 255, 0.2)",
        },
      },
    },
  },
});

function App() {
  const [documents, setDocuments] = useState([]);
  const [selectedDocument, setSelectedDocument] = useState(null);

  const handleDocumentUploaded = (newDocument) => {
    setDocuments((prev) => [...prev, newDocument]);
  };

  const handleDocumentSelected = (document) => {
    setSelectedDocument(document);
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            minHeight: "100vh",
            background:
              "linear-gradient(135deg, #0a0e1a 0%, #1a2332 50%, #0f1419 100%)",
            position: "relative",
            "&::before": {
              content: '""',
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background:
                "radial-gradient(circle at 20% 50%, rgba(0, 212, 255, 0.15) 0%, transparent 70%), radial-gradient(circle at 80% 20%, rgba(255, 107, 157, 0.15) 0%, transparent 70%), radial-gradient(circle at 40% 80%, rgba(0, 255, 136, 0.1) 0%, transparent 70%)",
              zIndex: -1,
            },
          }}
        >
          <Navbar />
          <Box
            component="main"
            sx={{
              flexGrow: 1,
              p: 3,
              position: "relative",
              zIndex: 1,
            }}
          >
            <Routes>
              <Route path="/" element={<UnifiedUploadGraph />} />
              <Route
                path="/dashboard"
                element={
                  <Dashboard
                    documents={documents}
                    onDocumentSelected={handleDocumentSelected}
                  />
                }
              />
              <Route
                path="/upload"
                element={
                  <DocumentUpload onDocumentUploaded={handleDocumentUploaded} />
                }
              />
              <Route
                path="/graph/:docId"
                element={
                  <GraphVisualization selectedDocument={selectedDocument} />
                }
              />
              <Route
                path="/analysis/:docId"
                element={<APIAnalysis selectedDocument={selectedDocument} />}
              />
              <Route path="/mcp-demo" element={<MCPDemo />} />
            </Routes>
          </Box>
        </Box>
      </Router>
    </ThemeProvider>
  );
}

export default App;
