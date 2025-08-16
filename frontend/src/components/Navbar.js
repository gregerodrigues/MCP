import React from "react";
import { AppBar, Toolbar, Typography, Button, Box, Chip } from "@mui/material";
import { Link, useLocation } from "react-router-dom";
import {
  Dashboard as DashboardIcon,
  Upload as UploadIcon,
  AccountTree as GraphIcon,
  Analytics as AnalyticsIcon,
  SmartToy as AIIcon,
  AutoAwesome as SparkleIcon,
} from "@mui/icons-material";

const Navbar = () => {
  const location = useLocation();

  const navItems = [
    { path: "/", label: "AI Graph Parser", icon: <GraphIcon />, isMain: true },
    { path: "/dashboard", label: "Dashboard", icon: <DashboardIcon /> },
    { path: "/upload", label: "Upload", icon: <UploadIcon /> },
    {
      path: "/mcp-demo",
      label: "MCP AI",
      icon: <AIIcon />,
      isSpecial: true,
    },
  ];

  return (
    <AppBar position="sticky" elevation={0}>
      <Toolbar sx={{ py: 1 }}>
        <Box sx={{ display: "flex", alignItems: "center", flexGrow: 1 }}>
          <SparkleIcon sx={{ mr: 1, color: "primary.main" }} />
          <Typography
            variant="h6"
            component="div"
            sx={{
              fontWeight: 700,
              background: "linear-gradient(45deg, #00d4ff 30%, #ff6b9d 90%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              fontSize: "1.4rem",
            }}
          >
            Interconnector
          </Typography>
          <Chip
            label="v2.0"
            size="small"
            sx={{
              ml: 2,
              background: "linear-gradient(45deg, #ff6b9d 30%, #00ff88 90%)",
              color: "white",
              fontWeight: 600,
            }}
          />
        </Box>
        <Box sx={{ display: "flex", gap: 1 }}>
          {navItems.map((item) => (
            <Button
              key={item.path}
              color="inherit"
              component={Link}
              to={item.path}
              startIcon={item.icon}
              variant={location.pathname === item.path ? "contained" : "text"}
              sx={{
                borderRadius: "12px",
                textTransform: "none",
                fontWeight: 600,
                px: 3,
                ...(item.isSpecial && {
                  background:
                    location.pathname === item.path
                      ? "linear-gradient(45deg, #ff6b9d 30%, #00ff88 90%)"
                      : "rgba(255, 107, 157, 0.1)",
                  "&:hover": {
                    background:
                      "linear-gradient(45deg, #ff6b9d 30%, #00ff88 90%)",
                  },
                }),
                ...(location.pathname === item.path &&
                  !item.isSpecial && {
                    background:
                      "linear-gradient(45deg, #00d4ff 30%, #ff6b9d 90%)",
                  }),
                ...(location.pathname !== item.path && {
                  "&:hover": {
                    backgroundColor: "rgba(255, 255, 255, 0.1)",
                  },
                }),
              }}
            >
              {item.label}
            </Button>
          ))}
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;
