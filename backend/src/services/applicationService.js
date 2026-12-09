import {
  sequelize,
  Application,
  Project,
  ProjectRole,
  User,
} from "../models/index.js";

// 1. Apply to a specific role on a project
export async function applyToProjectRole(projectId, roleId, userId, body) {

  const project = await Project.findByPk(projectId);

  if (!project) {
    const err = new Error("Project not found");
    err.statusCode = 404;
    throw err;
  }

  if (project.status !== "OPEN") {
    const err = new Error("This project is no longer accepting applications");
    err.statusCode = 400;
    throw err;
  }

  // Project owner cannot apply to their own project
  if (project.ownerId === userId) {
    const err = new Error("You cannot apply to your own project");
    err.statusCode = 400;
    throw err;
  }

  const role = await ProjectRole.findOne({
    where: { id: roleId, projectId: project.id },
  });

  if (!role) {
    const err = new Error("Role not found for this project");
    err.statusCode = 404;
    throw err;
  }

  // Check if role still has open slots
  if (role.slotsFilled >= role.slotsTotal) {
    const err = new Error("All slots for this role are already filled");
    err.statusCode = 400;
    throw err;
  }

  // Prevent duplicate active applications by the same user for the same role
  const existing = await Application.findOne({
    where: {
      projectId: project.id,
      roleId: role.id,
      userId,
    },
  });

  if (existing && existing.status !== "WITHDRAWN") {
    const err = new Error("You have already applied for this role");
    err.statusCode = 409;
    throw err;
  }

  const pitch = body.pitch ? String(body.pitch).trim() : null;

  // If previously withdrawn, allow re-applying by resetting to PENDING
  if (existing && existing.status === "WITHDRAWN") {
    existing.status = "PENDING";
    existing.pitch = pitch;
    await existing.save();
    return existing.toJSON();
  }

  const application = await Application.create({
    projectId: project.id,
    roleId: role.id,
    userId,
    pitch,
    status: "PENDING",
  });

  return application.toJSON();
}

// 2. Get all applications submitted by the logged-in user
export async function getMyApplications(userId) {

  const rows = await Application.findAll({
    where: { userId },
    include: [
      {
        model: Project,
        as: "project",
        attributes: ["id", "title", "stage", "compensationType", "stipendAmount", "status"],
      },
      {
        model: ProjectRole,
        as: "role",
        attributes: ["id", "title", "requiredSkills", "slotsTotal", "slotsFilled"],
      },
    ],
    order: [["createdAt", "DESC"]],
  });

  return rows.map((row) => row.toJSON());
}

// 3. Get all applications received for a project (Project owner or Admin only)
export async function getProjectApplications(projectId, currentUser, query) {
  const project = await Project.findByPk(projectId);
  if (!project) {
    const err = new Error("Project not found");
    err.statusCode = 404;
    throw err;
  }

  if (project.ownerId !== currentUser.id && currentUser.role !== "ADMIN") {
    const err = new Error("Only the project owner can view project applications");
    err.statusCode = 403;
    throw err;
  }

  const where = { projectId: project.id };

  if (query.status) {
    where.status = String(query.status).toUpperCase();
  }

  if (query.roleId) {
    where.roleId = Number(query.roleId);
  }

  const rows = await Application.findAll({
    where,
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
          "bio",
          "githubUrl",
          "portfolioUrl",
        ],
      },
      {
        model: ProjectRole,
        as: "role",
        attributes: ["id", "title", "slotsTotal", "slotsFilled"],
      },
    ],
    order: [["createdAt", "DESC"]],
  });

  return rows.map((row) => row.toJSON());
}

// 4. Update application status (ACCEPTED / REJECTED by owner, WITHDRAWN by applicant)
export async function updateApplicationStatus(applicationId, currentUser, body) {
  const nextStatus = body.status ? String(body.status).toUpperCase() : "";
  const allowedStatuses = ["ACCEPTED", "REJECTED", "WITHDRAWN"];

  if (!allowedStatuses.includes(nextStatus)) {
    const err = new Error("status must be ACCEPTED, REJECTED, or WITHDRAWN");
    err.statusCode = 400;
    throw err;
  }

  const tx = await sequelize.transaction();

  try {
    const application = await Application.findByPk(applicationId, {
      include: [
        { model: Project, as: "project" },
        { model: ProjectRole, as: "role" },
      ],
      transaction: tx,
      lock: tx.LOCK.UPDATE,
    });

    if (!application) {
      const err = new Error("Application not found");
      err.statusCode = 404;
      throw err;
    }

    const isApplicant = application.userId === currentUser.id;
    const isOwner =
      application.project.ownerId === currentUser.id || currentUser.role === "ADMIN";

    // Rule A: Applicant can only WITHDRAW their own PENDING application
    if (nextStatus === "WITHDRAWN") {
      if (!isApplicant) {
        const err = new Error("Only the applicant can withdraw this application");
        err.statusCode = 403;
        throw err;
      }
      if (application.status !== "PENDING") {
        const err = new Error("Only PENDING applications can be withdrawn");
        err.statusCode = 400;
        throw err;
      }

      application.status = "WITHDRAWN";
      await application.save({ transaction: tx });
      await tx.commit();
      return application.toJSON();
    }

    // Rule B: Only project owner/admin can ACCEPT or REJECT
    if (!isOwner) {
      const err = new Error("Only the project owner can accept or reject applications");
      err.statusCode = 403;
      throw err;
    }

    if (application.status !== "PENDING") {
      const err = new Error(`Application is already ${application.status}`);
      err.statusCode = 400;
      throw err;
    }

    if (nextStatus === "REJECTED") {
      application.status = "REJECTED";
      await application.save({ transaction: tx });
      await tx.commit();
      return application.toJSON();
    }

    // Rule C: ACCEPTING -> check slot availability + increment slotsFilled atomically
    const role = await ProjectRole.findByPk(application.roleId, {
      transaction: tx,
      lock: tx.LOCK.UPDATE,
    });

    if (role.slotsFilled >= role.slotsTotal) {
      const err = new Error("Cannot accept: all slots for this role are already filled");
      err.statusCode = 400;
      throw err;
    }

    application.status = "ACCEPTED";
    await application.save({ transaction: tx });

    role.slotsFilled = role.slotsFilled + 1;
    await role.save({ transaction: tx });

    await tx.commit();

    return {
      ...application.toJSON(),
      role: {
        ...role.toJSON(),
        remainingSlots: role.slotsTotal - role.slotsFilled,
      },
    };
  } catch (err) {
    await tx.rollback();
    throw err;
  }
}
