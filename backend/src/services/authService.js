import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {User} from "../models/index.js"

const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_change_me";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

function signToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

function sanitizeUser(user) {
  const data = user.toJSON ? user.toJSON() : { ...user };
  delete data.passwordHash;
  return data;
}

export async function registerUser({
    name, 
    email, 
    password,
    skills = [],
    weeklyHours = 10,
    bio = null,
    githubUrl = null,
    portfolioUrl = null,
}){
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({where : {email : normalizedEmail}});

    if(existing){
        const err = new Error("Email is already registered");
        err.statusCode = 409;
        throw err;
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
        name : name.trim(),
        email : normalizedEmail,
        passwordHash : passwordHash,
        role : "STUDENT",
        isVerifiedProfessional : false,
        skills : skills,
        weeklyHours : weeklyHours,
        bio : bio,
        githubUrl : githubUrl,
        portfolioUrl : portfolioUrl,
    });

    const token = signToken(user);
    return  {user : sanitizeUser(user), token};
}

export async function loginUser({ email, password }) {

  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({ where: { email: normalizedEmail } });
  if (!user) {
    const err = new Error("Invalid email or password");
    err.statusCode = 401;
    throw err;
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);

  if (!isMatch) {
    const err = new Error("Invalid email or password");
    err.statusCode = 401;
    throw err;
  }

  const token = signToken(user);
  
  return { user: sanitizeUser(user), token };
}
