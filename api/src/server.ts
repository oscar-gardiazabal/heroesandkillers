import app from "@/app";
import { startGameScheduler } from "@/services/scheduler";

const port = process.env.PORT || "80";
const server = app.listen(port);
console.log('Server running on %s', (server.address() as any).port);
startGameScheduler();