import {
  Application,
  Message,
  Project,
  ProjectRole,
  User,
} from "../models/index.js";

// Shared team membership check: Owner OR ACCEPTED applicant only
export async function verifyProjectTeamAccess(projectId, userId) {
  const project = await Project.findByPk(projectId, {
    include: [
      {
        model: User,
        as: "owner",
        attributes: ["id", "name", "email", "role", "companyName", "skills"],
      },
    ],
  });

  if (!project) {
    const err = new Error("Project not found");
    err.statusCode = 404;
    throw err;
  }

  if (project.ownerId === userId) {
    return { project, isOwner: true };
  }

  const acceptedApp = await Application.findOne({
    where: {
      projectId: project.id,
      userId,
      status: "ACCEPTED",
    },
  });

  if (!acceptedApp) {
    const err = new Error(
      "Access denied: only the project owner and accepted team members can access this workspace"
    );
    err.statusCode = 403;
    throw err;
  }

  return { project, isOwner: false };
}

// 1. Get project owner + accepted team members
export async function getProjectTeamMembers(projectId, currentUserId) {
  const { project } = await verifyProjectTeamAccess(projectId, currentUserId);

  const acceptedApps = await Application.findAll({
    where: {
      projectId: project.id,
      status: "ACCEPTED",
    },
    include: [
      {
        model: User,
        as: "applicant",
        attributes: [
          "id",
          "name",
          "email",
          "role",
          "skills",
          "weeklyHours",
          "githubUrl",
        ],
      },
      {
        model: ProjectRole,
        as: "role",
        attributes: ["id", "title"],
      },
    ],
    order: [["updatedAt", "ASC"]],
  });

  const members = acceptedApps.map((app) => {
    const plain = app.toJSON();
    return {
      user: plain.applicant,
      roleId: plain.roleId,
      roleTitle: plain.role ? plain.role.title : null,
      joinedAt: plain.updatedAt,
    };
  });

  return {
    projectId: project.id,
    projectTitle: project.title,
    owner: project.owner,
    members,
    totalTeamCount: 1 + members.length,
  };
}

// 2. Fetch group chat messages for a project
export async function getProjectMessages(projectId, currentUserId, query) {
  await verifyProjectTeamAccess(projectId, currentUserId);

  const parsedLimit = Number(query.limit);
  const limit =
    Number.isInteger(parsedLimit) && parsedLimit > 0 && parsedLimit <= 100
      ? parsedLimit
      : 50;

  const rows = await Message.findAll({
    where: { projectId },
    include: [
      {
        model: User,
        as: "sender",
        attributes: ["id", "name", "role"],
      },
    ],
    order: [["createdAt", "ASC"]],
    limit,
  });

  return rows.map((row) => row.toJSON());
}

// 3. Send a new message to the project group chat
export async function sendProjectMessage(projectId, currentUserId, body) {
  await verifyProjectTeamAccess(projectId, currentUserId);

  const content = body.content ? String(body.content).trim() : "";
  if (!content) {
    const err = new Error("Message content is required");
    err.statusCode = 400;
    throw err;
  }

  const created = await Message.create({
    projectId,
    senderId: currentUserId,
    content,
  });

  const fullMessage = await Message.findByPk(created.id, {
    include: [
      {
        model: User,
        as: "sender",
        attributes: ["id", "name", "role"],
      },
    ],
  });

  return fullMessage.toJSON();
}