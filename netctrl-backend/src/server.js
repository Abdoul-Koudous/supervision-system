const express    = require("express");
const cors       = require("cors");
const http       = require("http");
const { Server } = require("socket.io");
require("dotenv").config();

const authRoutes    = require("./routes/auth");
const devicesRoutes = require("./routes/devices");
const alertsRoutes  = require("./routes/alerts");
const reportsRoutes = require("./routes/reports");

const { initSocketService } = require("./services/socketService");

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, {
  cors: { origin: "http://localhost:5173", methods: ["GET", "POST"] }
});

// MIDDLEWARES
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

// ROUTES
app.use("/api/auth",    authRoutes);
app.use("/api/devices", devicesRoutes);
app.use("/api/alerts",  alertsRoutes);
app.use("/api/reports", reportsRoutes);

// HEALTH CHECK
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "NET-CTRL Backend opérationnel" });
});

// SOCKET.IO
initSocketService(io);

// DÉMARRAGE
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`✅ Serveur NET-CTRL démarré sur http://localhost:${PORT}`);
});