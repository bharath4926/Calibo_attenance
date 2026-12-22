import {
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
} from "@mui/material";

import DashboardIcon from "@mui/icons-material/Dashboard";
import SchoolIcon from "@mui/icons-material/School";
import PersonIcon from "@mui/icons-material/Person";
import ClassIcon from "@mui/icons-material/Class";
import AssessmentIcon from "@mui/icons-material/Assessment";

function Sidebar() {
  return (
    <Drawer
      variant="permanent"
      sx={{
        width: 240,
        "& .MuiDrawer-paper": {
          width: 240,
          background: "#0f172a",
          color: "white",
        },
      }}
    >
      <h2 style={{ textAlign: "center" }}>
        CALIBO
      </h2>

      <List>
        <ListItemButton>
          <ListItemIcon>
            <DashboardIcon sx={{ color: "white" }} />
          </ListItemIcon>
          <ListItemText primary="Dashboard" />
        </ListItemButton>

        <ListItemButton>
          <ListItemIcon>
            <SchoolIcon sx={{ color: "white" }} />
          </ListItemIcon>
          <ListItemText primary="Learners" />
        </ListItemButton>

        <ListItemButton>
          <ListItemIcon>
            <PersonIcon sx={{ color: "white" }} />
          </ListItemIcon>
          <ListItemText primary="Trainers" />
        </ListItemButton>

        <ListItemButton>
          <ListItemIcon>
            <ClassIcon sx={{ color: "white" }} />
          </ListItemIcon>
          <ListItemText primary="Batches" />
        </ListItemButton>

        <ListItemButton>
          <ListItemIcon>
            <AssessmentIcon sx={{ color: "white" }} />
          </ListItemIcon>
          <ListItemText primary="Reports" />
        </ListItemButton>
      </List>
    </Drawer>
  );
}

export default Sidebar;