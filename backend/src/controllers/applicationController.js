import {
  applyToProjectRole,
  getMyApplications,
  getProjectApplications,
  updateApplicationStatus,
} from "../services/applicationService.js";

export async function applyToRoleHandler(req, res, next) {
  try {
    const projectId = Number(req.params.projectId);
    const roleId = Number(req.params.roleId);

    if (
      !Number.isInteger(projectId) ||
      projectId <= 0 ||
      !Number.isInteger(roleId) ||
      roleId <= 0
    ) {
      const err = new Error("Invalid projectId or roleId");
      err.statusCode = 400;
      throw err;
    }

    const application = await applyToProjectRole(
      projectId,
      roleId,
      req.user.id,
      req.body
    );

    // Emit new_application to the project owner's personal room if available
    const io = req.app.get("io");
    const ownerId = application?.projectOwnerId || application?.project?.ownerId;
    if (io && ownerId) {
      io.to(`user:${ownerId}`).emit("new_application", {
        projectId: application.projectId ?? projectId,
        applicationId: application.id,
        roleId: application.roleId ?? roleId,
        applicantId: req.user.id,
        applicantName: req.user.name,
        status: application.status || "PENDING",
      });
    }

    res.status(201).json({
      success: true,
      data: { application },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyApplicationsHandler(req, res, next) {
  try {
    const applications = await getMyApplications(req.user.id);

    res.status(200).json({
      success: true,
      count: applications.length,
      data: { applications },
    });
  } catch (err) {
    next(err);
  }
}

export async function getProjectApplicationsHandler(req, res, next) {
  try {
    const projectId = Number(req.params.projectId);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      const err = new Error("Invalid projectId");
      err.statusCode = 400;
      throw err;
    }

    const applications = await getProjectApplications(
      projectId,
      req.user,
      req.query
    );

    res.status(200).json({
      success: true,
      count: applications.length,
      data: { applications },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateApplicationStatusHandler(req, res, next) {
  try {
    const applicationId = Number(req.params.id);
    if (!Number.isInteger(applicationId) || applicationId <= 0) {
      const err = new Error("Invalid application id");
      err.statusCode = 400;
      throw err;
    }

    const application = await updateApplicationStatus(
      applicationId,
      req.user,
      req.body
    );

    // Emit application_updated to the applicant's personal room
    const io = req.app.get("io");
    const applicantId =
      application?.userId || application?.applicantId || application?.applicant?.id;
    if (io && applicantId) {
      io.to(`user:${applicantId}`).emit("application_updated", {
        applicationId: application.id ?? applicationId,
        projectId: application.projectId,
        roleId: application.roleId,
        status: application.status,
      });
    }

    res.status(200).json({
      success: true,
      data: { application },
    });
  } catch (err) {
    next(err);
  }
}