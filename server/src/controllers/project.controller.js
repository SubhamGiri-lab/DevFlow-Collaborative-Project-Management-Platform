import { parsePagination, createPaginatedResult } from '../utils/pagination.js';
import { prisma as defaultPrisma } from '../config/database.js';
import { httpError } from '../middleware/role.middleware.js';

const VALID_STATUSES = new Set(['ACTIVE', 'ARCHIVED', 'ON_HOLD', 'COMPLETED']);

function normalizeStatus(value) {
  if (value === undefined || value === null) return undefined;
  const str = String(value).trim().toUpperCase();
  return str.length === 0 ? undefined : str;
}

function getPrisma(req) {
  return req.prisma ?? defaultPrisma;
}

export async function listProjects(req, res, next) {
  try {
    const { page, limit, skip, take } = parsePagination(req.query);

    const statusFilter = normalizeStatus(req.query.status);
    if (statusFilter && !VALID_STATUSES.has(statusFilter)) {
      return next(httpError(400, `Invalid status. Allowed: ${[...VALID_STATUSES].join(', ')}`));
    }

    const organizationId = req.params.organizationId;
    if (!organizationId) {
      return next(httpError(400, 'Organization ID route parameter is required'));
    }

    const prisma = getPrisma(req);
    const where = { organizationId };
    if (statusFilter) where.status = statusFilter;

    const [items, total] = await Promise.all([
      prisma.project.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          description: true,
          status: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.project.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      message: 'Projects fetched successfully',
      data: createPaginatedResult(items, { page, limit, total }),
    });
  } catch (err) {
    next(err);
  }
}

export async function getProject(req, res, next) {
  try {
    const organizationId = req.params.organizationId;
    const projectId = req.params.projectId;

    const prisma = getPrisma(req);
    const project = await prisma.project.findFirst({
      where: { id: projectId, organizationId },
      select: {
        id: true,
        name: true,
        description: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!project) {
      return next(httpError(404, 'Project not found'));
    }

    res.status(200).json({
      success: true,
      message: 'Project fetched successfully',
      data: project,
    });
  } catch (err) {
    next(err);
  }
}