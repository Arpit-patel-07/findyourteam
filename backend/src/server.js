import http from "http";
import { Server } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import app from "./app.js";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { connectRedis, redisClient } from "./config/redis.js";
import "./models/index.js";
import { sequelize } from "./models/index.js";
import { authenticateSocket } from "./sockets/socketAuth.js";
import { registerTeamChatHandlers } from "./sockets/teamChatHandler.js";

async function databaseConnection() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });
    console.log("Database connection successful.");
    await bootstrap();
  } catch (error) {
    console.error("Database connection failed:", error);
    process.exit(1);
  }
}

async function bootstrap() {
  try {
    await connectDB();
    await connectRedis();

    const server = http.createServer(app);

    const io = new Server(server, {
      cors: {
        origin: env.clientUrl || process.env.CLIENT_URL || "*",
        methods: ["GET", "POST"],
      },
    });

    if (redisClient.isOpen) {
      const pubClient = redisClient.duplicate();
      const subClient = redisClient.duplicate();
      await Promise.all([pubClient.connect(), subClient.connect()]);
      io.adapter(createAdapter(pubClient, subClient));
      console.log("Socket.io Redis Pub/Sub adapter attached.");
    }

    app.set("io", io);

    // 1. Authenticate incoming socket connection first
    io.use(authenticateSocket);

    // 2. Register room joins, chat events, and disconnect cleanup here
    io.on("connection", (socket) => {
      console.log(
        `Authenticated socket connected: ${socket.id} (userId=${socket.user.id})`
      );

      // Personal room so targeted events (like application_updated) reach this user
      socket.join(`user:${socket.user.id}`);

      // Private team chat room events
      registerTeamChatHandlers(io, socket);

      socket.on("disconnect", (reason) => {
        console.log(
          `Socket disconnected: ${socket.id} (userId=${socket.user.id}) - ${reason}`
        );
      });
    });

    // 3. Start listening on the HTTP server (not app.listen)
    server.listen(env.port, () => {
      console.log(`FindYourTeam API running on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
}

databaseConnection();
