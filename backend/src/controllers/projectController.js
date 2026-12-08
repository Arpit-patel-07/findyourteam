import {
  createProject,
  getAllProjects,
  getProjectById,
} from "../services/projectService.js";
import { createRoleForProject } from "../services/roleService.js";

export async function createProjectHandler(req, res, next) {
  try {
    const project = await createProject(req.user.id, req.body);

    res.status(201).json({
      success: true,
      data: { project },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAllProjectsHandler(req, res, next) {
  try {
    const projects = await getAllProjects(req.query);

    res.status(200).json({
      success: true,
      count: projects.length,
      data: { projects },
    });
  } catch (err) {
    next(err);
  }
}

export async function getProjectByIdHandler(req, res, next) {
  try {
    const projectId = Number(req.params.id);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      const err = new Error("Invalid project id");
      err.statusCode = 400;
      throw err;
    }

    const project = await getProjectById(projectId);

    res.status(200).json({
      success: true,
      data: { project },
    });
  } catch (err) {
    next(err);
  }
}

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
