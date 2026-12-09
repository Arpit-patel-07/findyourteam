import jwt from "jsonwebtoken";
import { User } from "../models/index.js";

function extractSocketToken(socket) {
  const authToken = socket.handshake.auth?.token;
  
  if (authToken) {
    return String(authToken).replace(/^Bearer\s+/i, "").trim();
  }

  const header = socket.handshake.headers?.authorization;
  if (header && header.startsWith("Bearer ")) {
    return header.slice(7).trim();
  }

  return null;
}

export async function authenticateSocket(socket, next) {
  try {
    const token = extractSocketToken(socket);

    if (!token) {
      const err = new Error("Authentication token required");
      err.data = { statusCode: 401 };
      return next(err);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.id || decoded.userId || decoded.sub;

    const user = await User.findByPk(userId, {
      attributes: ["id", "name", "email", "role", "isVerifiedProfessional"],
    });

    if (!user) {
      const err = new Error("User not found");
      err.data = { statusCode: 401 };
      return next(err);
    }

    socket.user = user.toJSON();
    return next();
  } catch (err) {
    err.data = { statusCode: 401 };
    return next(err);
  }
}