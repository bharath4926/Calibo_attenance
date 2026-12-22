import { Box } from "@mui/material";

function DashboardLayout({ children }) {
  return (
    <Box sx={{ display: "flex" }}>
      {children}
    </Box>
  );
}

export default DashboardLayout;