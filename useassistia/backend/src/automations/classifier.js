import { classifyClientIntent, heuristicIntent } from "../services/anthropic.js";

export const classifyStatus = async ({ message, profile }) => {
  if (!process.env.ANTHROPIC_API_KEY) return heuristicIntent(message);
  return classifyClientIntent({ message, profile });
};
