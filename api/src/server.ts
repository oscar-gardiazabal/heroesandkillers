import app from "@/app";
import { startGameScheduler } from "@/services/scheduler";

// https://stackoverflow.com/questions/31673587/error-unable-to-verify-the-first-certificate-in-nodejs
// require('https').globalAgent.options.ca = require('ssl-root-cas/latest').create();
process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = "0";

const port = process.env.PORT || "80";
const server = app.listen(port);
console.log('Server running on %s', (server.address() as any).port);
startGameScheduler();