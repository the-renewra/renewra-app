import { requireAuth } from '@clerk/clerk-sdk-node';

// Clerk middleware: attaches req.auth and req.user for downstream use
export default requireAuth;
