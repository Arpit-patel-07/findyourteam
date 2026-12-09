import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import routes from "./routes/index.js"
import { notFoundHandler, errorHandler } from "./middleware/errorMiddleware.js";

const app = express();

registerTeamChatHandlers(io, socket);

app.use(helmet());
app.use(cors());
app.use(morgan("dev"));
app.use(express.json());

app.use("/api", routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
