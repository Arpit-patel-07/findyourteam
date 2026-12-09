import {
  getProjectTeamMembers,
  getProjectMessages,
  sendProjectMessage,
} from "../services/messageService.js";

export async function getProjectMembersHandler(req, res, next) {
  try {
    const projectId = Number(req.params.projectId);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      const err = new Error("Invalid projectId");
      err.statusCode = 400;
      throw err;
    }

    const team = await getProjectTeamMembers(projectId, req.user.id);

    res.status(200).json({
      success: true,
      data: team,
    });
  } catch (err) {
    next(err);
  }
}

export async function getProjectMessagesHandler(req, res, next) {
  try {
    const projectId = Number(req.params.projectId);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      const err = new Error("Invalid projectId");
      err.statusCode = 400;
      throw err;
    }

    const messages = await getProjectMessages(projectId, req.user.id, req.query);

    res.status(200).json({
      success: true,
      count: messages.length,
      data: { messages },
    });
  } catch (err) {
    next(err);
  }
}

export async function sendProjectMessageHandler(req, res, next) {
  try {
    const projectId = Number(req.params.projectId);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      const err = new Error("Invalid projectId");
      err.statusCode = 400;
      throw err;
    }

    const message = await sendProjectMessage(projectId, req.user.id, req.body);

    res.status(201).json({
      success: true,
      data: { message },
    });
  } catch (err) {
    next(err);
  }
}
