import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid
} from "@mui/material";

import Sidebar from "../components/Sidebar";

function AdminDashboard() {
  const cards = [
    { title: "Learners", value: 120 },
    { title: "Trainers", value: 15 },
    { title: "Batches", value: 10 },
    { title: "Attendance Today", value: "92%" },
  ];

  return (
    <Box sx={{ display: "flex" }}>
      <Sidebar />

      <Box sx={{ p: 4, flexGrow: 1 }}>
        <Typography variant="h4" mb={3}>
          Admin Dashboard
        </Typography>

        <Grid container spacing={3}>
          {cards.map((card, index) => (
            <Grid item xs={12} md={3} key={index}>
              <Card>
                <CardContent>
                  <Typography variant="h6">
                    {card.title}
                  </Typography>

                  <Typography variant="h3">
                    {card.value}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Box>
    </Box>
  );
}

export default AdminDashboard;