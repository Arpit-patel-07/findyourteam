import {
  generateProjectScope,
  analyzeProjectMatch,
} from "../services/aiService.js";

export async function generateProjectHandler(req, res, next) {
  try {
    const scope = await generateProjectScope(req.body);

    res.status(200).json({
      success: true,
      data: { scope },
    });
  } catch (err) {
    next(err);
  }
}

export async function matchAnalysisHandler(req, res, next) {
    
  try {
    const projectId = req.body?.projectId;
    const analysis = await analyzeProjectMatch(req.user.id, projectId);

    res.status(200).json({
      success: true,
      data: { analysis },
    });
  } catch (err) {
    next(err);
  }
}
