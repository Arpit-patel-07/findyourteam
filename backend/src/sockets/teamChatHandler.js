import {
  verifyProjectTeamAccess,
  sendProjectMessage,
} from "../services/messageService.js";

export function registerTeamChatHandlers(io, socket) {
  // 1. Join a project's private team room (owner or ACCEPTED member only)
  socket.on("join_team_room", async (payload, callback) => {
    try {
      const projectId = Number(payload?.projectId);
      if (!Number.isInteger(projectId) || projectId <= 0) {
        throw new Error("Valid projectId is required");
      }

      // Enforces owner OR ACCEPTED applicant check; throws 403/404 if denied
      await verifyProjectTeamAccess(projectId, socket.user.id);

      const roomName = `project:${projectId}`;
      await socket.join(roomName);

      const ackData = { projectId, room: roomName };
      socket.emit("joined_team_room", ackData);

      if (typeof callback === "function") {
        callback({ ok: true, ...ackData });
      }
    } catch (err) {
      const errorPayload = {
        message: err.message || "Access denied to project team room",
        statusCode: err.statusCode || 403,
      };
      socket.emit("socket_error", errorPayload);

      if (typeof callback === "function") {
        callback({ ok: false, error: errorPayload });
      }
    }
  });

  // 2. Leave a project room when switching workspaces
  socket.on("leave_team_room", async (payload, callback) => {
    const projectId = Number(payload?.projectId);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      return;
    }

    const roomName = `project:${projectId}`;
    await socket.leave(roomName);

    if (typeof callback === "function") {
      callback({ ok: true, room: roomName });
    }
  });

  // 3. Persist message to MySQL and broadcast live to room members
  socket.on("send_message", async (payload, callback) => {
    try {
      const projectId = Number(payload?.projectId);
      if (!Number.isInteger(projectId) || projectId <= 0) {
        throw new Error("Valid projectId is required");
      }

      const roomName = `project:${projectId}`;

      // Guard even if client emitted send_message without joining first
      if (!socket.rooms.has(roomName)) {
        await verifyProjectTeamAccess(projectId, socket.user.id);
        await socket.join(roomName);
      }

      const savedMessage = await sendProjectMessage(
        projectId,
        socket.user.id,
        { content: payload?.content }
      );

      const broadcastPayload = {
        projectId,
        message: savedMessage,
      };

      io.to(roomName).emit("new_message", broadcastPayload);

      if (typeof callback === "function") {
        callback({ ok: true, ...broadcastPayload });
      }
    } catch (err) {
      const errorPayload = {
        message: err.message || "Failed to send message",
        statusCode: err.statusCode || 400,
      };
      socket.emit("socket_error", errorPayload);

      if (typeof callback === "function") {
        callback({ ok: false, error: errorPayload });
      }
    }
  });
}