import { Project, ProjectRole } from "../models/index.js";

// 4. Define / add a role for a particular project
export async function createRoleForProject(projectId, currentUser, body) {

  const project = await Project.findByPk(projectId);
  
  if (!project) {
    const err = new Error("Project not found");
    err.statusCode = 404;
    throw err;
  }

  if (project.ownerId !== currentUser.id && currentUser.role !== "ADMIN") {
    const err = new Error(
      "Only the project owner can define roles for this project"
    );
    err.statusCode = 403;
    throw err;
  }

  const title = body.title ? String(body.title).trim() : "";
  if (!title) {
    const err = new Error("Role title is required");
    err.statusCode = 400;
    throw err;
  }

  const slotsTotal = Number(body.slotsTotal) > 0 ? Number(body.slotsTotal) : 1;
  const requiredSkills = Array.isArray(body.requiredSkills)
    ? body.requiredSkills
    : [];

  const role = await ProjectRole.create({
    projectId: project.id,
    title,
    requiredSkills,
    slotsTotal,
    slotsFilled: 0,
  });

  const plain = role.toJSON();
  return {
    ...plain,
    remainingSlots: plain.slotsTotal - plain.slotsFilled,
  };
}
