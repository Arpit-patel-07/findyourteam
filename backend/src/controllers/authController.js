import { registerUser, loginUser } from "../services/authService.js";

export async function register(req, res, next) {
  try {
    const { name, email, password, skills, weeklyHours, bio, githubUrl, portfolioUrl } = req.body;

    if (!name || !email || !password) {
      const err = new Error("name, email, and password are required");
      err.statusCode = 400;
      throw err;
    }

    const result = await registerUser({
      name,
      email,
      password,
      skills,
      weeklyHours,
      bio,
      githubUrl,
      portfolioUrl,
    });


    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      const err = new Error("email and password are required");
      err.statusCode = 400;
      throw err;
    }

    const result = await loginUser({ email, password });

    res.status(200).json({
      success: true,
      data: result,
    });
    
  } catch (err) {
    next(err);
  }
}
