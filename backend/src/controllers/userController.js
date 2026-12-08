import { getUserById, updateUserProfile } from "../services/userService.js";

export async function me(req, res, next) {
  try {
    const user = await getUserById(req.user.id);

    res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (err) {
    next(err);
  }
}


export async function updateProfile(req, res, next) {

  try {
    const updatedUser = await updateUserProfile(req.user.id, req.body);

    res.status(200).json({
      success: true,
      data: { user: updatedUser },
    });
  } catch (err) {
    next(err);
  }
}
