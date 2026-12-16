import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";

export default function StatsBar({ items }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
        gap: 2,
        mb: 3,
      }}
    >
      {items.map((item) => (
        <Paper key={item.label} sx={{ p: 2 }}>
          <Typography variant="h5" sx={{ color: "primary.main" }}>
            {item.value}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {item.label}
          </Typography>
        </Paper>
      ))}
    </Box>
  );
}
