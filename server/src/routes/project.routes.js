import { Router } from 'express';
import { authorizeRoles } from '../middleware/role.middleware.js';
import { listProjects, getProject } from '../controllers/project.controller.js';

const router = Router({ mergeParams: true });

// All project routes require authentication and org membership (MEMBER or higher)
router.use(authorizeRoles(['OWNER', 'ADMIN', 'MEMBER']));

// GET /api/v1/organizations/:organizationId/projects
// Query params: page, limit, status (ACTIVE, ARCHIVED, ON_HOLD, COMPLETED)
router.get('/', listProjects);

// GET /api/v1/organizations/:organizationId/projects/:projectId
router.get('/:projectId', getProject);

export default router;