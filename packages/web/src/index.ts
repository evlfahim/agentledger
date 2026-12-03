import { WEB_VERSION } from './version.js';
export { WEB_VERSION } from './version.js';
export function webVersion(): string { return WEB_VERSION; }
export { dashboardHtml } from './dashboard.js';
export { createDashboardServer, startDashboard, type DashboardServerOptions } from './server.js';
