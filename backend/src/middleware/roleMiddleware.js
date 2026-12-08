export function requireRole(...allowedRoles) {
    
  return (req, res, next) => {
    if (!req.user) {
      const err = new Error("Unauthorized");
      err.statusCode = 401;
      return next(err);
    }

    if (!allowedRoles.includes(req.user.role)) {
      const err = new Error(
        `Access denied. Required role: ${allowedRoles.join(" or ")}. Current role: ${req.user.role}`
      );
      err.statusCode = 403;
      return next(err);
    }

    next();
  };
}

export function requireVerifiedProfessional(req, res, next) {
  if (!req.user) {
    const err = new Error("Unauthorized");
    err.statusCode = 401;
    return next(err);
  }

  const isAllowed =
    req.user.role === "ADMIN" ||
    (req.user.role === "PROFESSIONAL" && req.user.isVerifiedProfessional);

  if (!isAllowed) {
    const err = new Error(
      "Only verified working professionals can create projects. Please submit your employee ID and verification documents to upgrade."
    );
    err.statusCode = 403;
    return next(err);
  }

  next();
}
