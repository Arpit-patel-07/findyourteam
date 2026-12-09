import { Op } from "sequelize";
import { sequelize, Project, ProjectRole, User } from "../models/index.js";

function attachSlotCounts(projectData) {
  const roles = projectData.roles || [];
  let totalRemainingSlots = 0;

  const updatedRoles = roles.map((role) => {
    const slotsTotal = role.slotsTotal || 0;
    const slotsFilled = role.slotsFilled || 0;
    const remainingSlots =
      slotsTotal - slotsFilled > 0 ? slotsTotal - slotsFilled : 0;
    totalRemainingSlots += remainingSlots;

    return {
      ...role,
      remainingSlots,
    };
  });

  return {
    ...projectData,
    roles: updatedRoles,
    totalRemainingSlots,
  };
}

// 1. Create project + optional initial roles in a transaction
export async function createProject(ownerId, body) {
  const title = body.title ? String(body.title).trim() : "";
  const summary = body.summary ? String(body.summary).trim() : "";
  const stage = body.stage || "IDEA";
  const compensationType = body.compensationType || "UNPAID_COLLAB";
  const stipendAmount = body.stipendAmount ?? null;
  const stipendPeriod = body.stipendPeriod ?? null;
  const revenueShareDetails = body.revenueShareDetails ?? null;
  const status = body.status || "OPEN";
  const roles = Array.isArray(body.roles) ? body.roles : [];

  if (!title || !summary) {
    const err = new Error("title and summary are required");
    err.statusCode = 400;
    throw err;
  }

  if (
    compensationType === "PAID_STIPEND" &&
    (stipendAmount === null || stipendAmount === "")
  ) {
    const err = new Error("stipendAmount is required for PAID_STIPEND");
    err.statusCode = 400;
    throw err;
  }

  const tx = await sequelize.transaction();

  try {
    const project = await Project.create(
      {
        ownerId,
        title,
        summary,
        stage,
        compensationType,
        stipendAmount:
          compensationType === "PAID_STIPEND" ? Number(stipendAmount) : null,
        stipendPeriod:
          compensationType === "PAID_STIPEND" ? stipendPeriod || "MONTHLY" : null,
        revenueShareDetails:
          compensationType === "REVENUE_SHARE" ? revenueShareDetails : null,
        status,
      },
      { transaction: tx }
    );

    const createdRoles = [];
    for (let i = 0; i < roles.length; i++) {
      const r = roles[i];
      if (!r || !r.title) continue;

      const roleRow = await ProjectRole.create(
        {
          projectId: project.id,
          title: String(r.title).trim(),
          requiredSkills: Array.isArray(r.requiredSkills) ? r.requiredSkills : [],
          slotsTotal: Number(r.slotsTotal) > 0 ? Number(r.slotsTotal) : 1,
          slotsFilled: 0,
        },
        { transaction: tx }
      );
      createdRoles.push(roleRow.toJSON());
    }

    await tx.commit();

    return {
      ...project.toJSON(),
      roles: createdRoles,
    };
  } catch (err) {
    await tx.rollback();
    throw err;
  }
}

// 2. Get all projects with filters (?tech, ?compensation, ?minStipend, ?persona, ?stage)
export async function getAllProjects(query) {

    const cacheKey = buildProjectFeedCacheKey(query);
    const cachedProjects = await getCachedProjectFeed(cacheKey);
    
    if (cachedProjects) {
        return cachedProjects;
    }

  const where = {};

  if (query.compensation) {
    where.compensationType = query.compensation;
  }

  if (query.stage) {
    where.stage = query.stage;
  }

  if (query.minStipend !== undefined && query.minStipend !== "") {
    const min = Number(query.minStipend);
    if (!Number.isNaN(min)) {
      where.stipendAmount = { [Op.gte]: min };
    }
  }

  const ownerWhere = {};
  if (query.persona) {
    ownerWhere.role = String(query.persona).toUpperCase();
  }

  const rows = await Project.findAll({
    where,
    include: [
      {
        model: User,
        as: "owner",
        where: Object.keys(ownerWhere).length > 0 ? ownerWhere : undefined,
        attributes: [
          "id",
          "name",
          "role",
          "isVerifiedProfessional",
          "companyName",
          "skills",
        ],
      },
      {
        model: ProjectRole,
        as: "roles",
      },
    ],
    order: [["createdAt", "DESC"]],
  });

  let list = rows.map((row) => attachSlotCounts(row.toJSON()));

  if (query.tech) {
    const wantedTechs = String(query.tech)
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter((item) => item.length > 0);

    if (wantedTechs.length > 0) {
      list = list.filter((project) => {
        const allSkills = [];

        for (const role of project.roles || []) {
          for (const skill of role.requiredSkills || []) {
            allSkills.push(String(skill).toLowerCase());
          }
        }

        if (project.owner && Array.isArray(project.owner.skills)) {
          for (const skill of project.owner.skills) {
            allSkills.push(String(skill).toLowerCase());
          }
        }

        for (const wanted of wantedTechs) {
          for (const has of allSkills) {
            if (has.includes(wanted)) {
              return true;
            }
          }
        }

        return false;
      });
    }
  }

  return list;
}

// 3. Get single project by ID with owner, roles, and remaining open slots
export async function getProjectById(projectId) {

  const project = await Project.findByPk(projectId, {
    include: [
      {
        model: User,
        as: "owner",
        attributes: { exclude: ["passwordHash"] },
      },
      {
        model: ProjectRole,
        as: "roles",
      },
    ],
  });

  if (!project) {
    const err = new Error("Project not found");
    err.statusCode = 404;
    throw err;
  }

  return attachSlotCounts(project.toJSON());
}
