import "dotenv/config";
import { app } from "./app.js";
import { startScheduler } from "./automations/scheduler.js";
import { logger } from "./utils/logger.js";

const port = Number(process.env.PORT || 3000);

app.listen(port, () => {
  logger.info(`UseAssistIA backend em execucao`, { port });
  if (process.env.ENABLE_SCHEDULER !== "false") startScheduler();
});
