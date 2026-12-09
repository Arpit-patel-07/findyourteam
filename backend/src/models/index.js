import { sequelize } from "../config/db.js";
import { User } from "./User.js";
import { VerificationRequest } from "./VerificationRequest.js";
import { Project } from "./Project.js";
import { ProjectRole } from "./ProjectRole.js";
import { Application } from "./Application.js";
import { Message } from "./Message.js";

// User <-> VerificationRequest
User.hasMany(VerificationRequest, {
  foreignKey: "userId",
  as: "verificationRequests",
  onDelete: "CASCADE",
});
VerificationRequest.belongsTo(User, {
  foreignKey: "userId",
  as: "user",
});

// User <-> Project (owner)
User.hasMany(Project, {
  foreignKey: "ownerId",
  as: "ownedProjects",
});
Project.belongsTo(User, {
  foreignKey: "ownerId",
  as: "owner",
});

// Project <-> ProjectRole
Project.hasMany(ProjectRole, {
  foreignKey: "projectId",
  as: "roles",
  onDelete: "CASCADE",
});
ProjectRole.belongsTo(Project, {
  foreignKey: "projectId",
  as: "project",
});

// ProjectRole <-> Application
ProjectRole.hasMany(Application, {
  foreignKey: "roleId",
  as: "applications",
  onDelete: "CASCADE",
});
Application.belongsTo(ProjectRole, {
  foreignKey: "roleId",
  as: "role",
});

// User <-> Application (applicant)
User.hasMany(Application, {
  foreignKey: "applicantId",
  as: "applications",
});
Application.belongsTo(User, {
  foreignKey: "applicantId",
  as: "applicant",
});

// Project <-> Message
Project.hasMany(Message, {
  foreignKey: "projectId",
  as: "messages",
  onDelete: "CASCADE",
});
Message.belongsTo(Project, {
  foreignKey: "projectId",
  as: "project",
});

// User <-> Message (sender)
User.hasMany(Message, {
  foreignKey: "senderId",
  as: "messages",
});
Message.belongsTo(User, {
  foreignKey: "senderId",
  as: "sender",
});

export {
  sequelize,
  User,
  VerificationRequest,
  Project,
  ProjectRole,
  Application,
  Message,
};
