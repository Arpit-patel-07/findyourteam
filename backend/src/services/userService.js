import {User} from "../models/index.js";

export async function getUserById(userId) {

    const user = await User.findByPk(userId, {
        attributes : {exclude : ["passwordHash"]},
    });

    if(!user){
        const err = new Error("User not found");
        err.statusCode = 404;
        throw err;
    }

    return user;
}

export async function updateUserProfile(userId, payload) {

    const user = await getUserById(userId);

    if(payload.name !== undefined){
        user.name = String(payload.name).trim();
    }

    if(payload.skills !== undefined){
        user.skills = payload.skills;
    }

    if (payload.weeklyHours !== undefined) {
        user.weeklyHours = Number(payload.weeklyHours);
    }

    if (payload.bio !== undefined) {
        user.bio = payload.bio;
    }

    if (payload.githubUrl !== undefined) {
        user.githubUrl = payload.githubUrl;
    }

    if (payload.portfolioUrl !== undefined) {
        user.portfolioUrl = payload.portfolioUrl;
    }

    await user.save();
    return user;
}
