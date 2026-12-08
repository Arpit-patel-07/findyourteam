import { createRoleForProject } from "../services/roleService.js";

export async function createProjectRoleHandler(req, res, next) {
  try {
    const projectId = Number(req.params.projectId);
    
    if (!Number.isInteger(projectId) || projectId <= 0) {
      const err = new Error("Invalid project id");
      err.statusCode = 400;
      throw err;
    }

    const role = await createRoleForProject(projectId, req.user, req.body);

    res.status(201).json({
      success: true,
      data: { role },
    });
  } catch (err) {
    next(err);
  }
}
