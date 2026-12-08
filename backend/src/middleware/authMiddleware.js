import jwt from "jsonwebtoken";
import { User } from "../models/index.js";

const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_change_me";

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      const err = new Error("Authentication token is missing");
      err.statusCode = 401;
      throw err;
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, JWT_SECRET);

    const user = await User.findByPk(decoded.id, {
      attributes: { exclude: ["passwordHash"] },
    });


    if (!user) {
      const err = new Error("User account no longer exists");
      err.statusCode = 401;
      throw err;
    }

    req.user = user;
    next();
  } catch (err) {
    
    if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
      err.message = "Invalid or expired token";
      err.statusCode = 401;
    }
    next(err);
  }
}
