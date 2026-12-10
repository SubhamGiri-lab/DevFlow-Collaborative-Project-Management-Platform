import test from 'node:test';
import assert from 'node:assert/strict';
import { listProjects, getProject } from '../src/controllers/project.controller.js';

function makePrisma(projects = [], _count = 0, error = null) {
  return {
    project: {
      findMany: async (args) => {
        if (error) throw error;
        let result = [...projects];
        // Apply where filter
        if (args.where) {
          if (args.where.organizationId) {
            result = result.filter(p => p.organizationId === args.where.organizationId);
          }
          if (args.where.status) {
            result = result.filter(p => p.status === args.where.status);
          }
        }
        // Apply pagination
        if (args.skip !== undefined) {
          result = result.slice(args.skip);
        }
        if (args.take !== undefined) {
          result = result.slice(0, args.take);
        }
        // Apply select
        if (args.select) {
          result = result.map(p => {
            const selected = {};
            for (const key of Object.keys(args.select)) {
              selected[key] = p[key];
            }
            return selected;
          });
        }
        return result;
      },
      count: async (args) => {
        if (error) throw error;
        let result = [...projects];
        if (args?.where) {
          if (args.where.organizationId) {
            result = result.filter(p => p.organizationId === args.where.organizationId);
          }
          if (args.where.status) {
            result = result.filter(p => p.status === args.where.status);
          }
        }
        return result.length;
      },
      findFirst: async (args) => {
        if (error) throw error;
        let result = [...projects];
        if (args.where) {
          if (args.where.id) {
            result = result.filter(p => p.id === args.where.id);
          }
          if (args.where.organizationId) {
            result = result.filter(p => p.organizationId === args.where.organizationId);
          }
        }
        if (args.select) {
          result = result.map(p => {
            const selected = {};
            for (const key of Object.keys(args.select)) {
              selected[key] = p[key];
            }
            return selected;
          });
        }
        return result[0] || null;
      },
    },
    membership: {
      findUnique: async () => null, // Not used in controller tests
    },
  };
}

function makeReq(userId = 'user-1', organizationId = 'org-1', query = {}) {
  return {
    user: { id: userId },
    params: { organizationId, projectId: 'proj-1' },
    query,
    membership: { userId, organizationId, role: 'MEMBER' },
  };
}

test('listProjects returns paginated projects for member', async () => {
  const projects = [
    { id: 'p1', organizationId: 'org-1', name: 'Project Alpha', status: 'ACTIVE', description: null, createdAt: new Date('2024-01-01'), updatedAt: new Date('2024-01-01') },
    { id: 'p2', organizationId: 'org-1', name: 'Project Beta', status: 'ACTIVE', description: null, createdAt: new Date('2024-01-02'), updatedAt: new Date('2024-01-02') },
    { id: 'p3', organizationId: 'org-1', name: 'Project Gamma', status: 'ARCHIVED', description: null, createdAt: new Date('2024-01-03'), updatedAt: new Date('2024-01-03') },
    { id: 'p4', organizationId: 'org-1', name: 'Project Delta', status: 'ON_HOLD', description: null, createdAt: new Date('2024-01-04'), updatedAt: new Date('2024-01-04') },
    { id: 'p5', organizationId: 'org-1', name: 'Project Epsilon', status: 'COMPLETED', description: null, createdAt: new Date('2024-01-05'), updatedAt: new Date('2024-01-05') },
  ];
  const prisma = makePrisma(projects, projects.length);
  const req = makeReq('user-1', 'org-1');
  req.prisma = prisma;
  const res = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  let nextError;
  await listProjects(req, res, (err) => { nextError = err; });
  assert.equal(nextError, undefined);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.data.items.length, 5);
  assert.equal(res.body.data.pagination.total, 5);
  assert.equal(res.body.data.pagination.page, 1);
  assert.equal(res.body.data.pagination.limit, 20);
});

test('listProjects filters by status', async () => {
  const projects = [
    { id: 'p1', organizationId: 'org-1', name: 'Project Alpha', status: 'ACTIVE', description: null, createdAt: new Date('2024-01-01'), updatedAt: new Date('2024-01-01') },
    { id: 'p3', organizationId: 'org-1', name: 'Project Gamma', status: 'ARCHIVED', description: null, createdAt: new Date('2024-01-03'), updatedAt: new Date('2024-01-03') },
  ];
  const prisma = makePrisma(projects, projects.length);
  const req = makeReq('user-1', 'org-1', { status: 'ARCHIVED' });
  req.prisma = prisma;
  const res = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  let nextError;
  await listProjects(req, res, (err) => { nextError = err; });
  assert.equal(nextError, undefined);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.data.items.length, 1);
  assert.equal(res.body.data.items[0].name, 'Project Gamma');
  assert.equal(res.body.data.items[0].status, 'ARCHIVED');
  assert.equal(res.body.data.pagination.total, 1);
});

test('listProjects paginates with page and limit', async () => {
  const projects = [
    { id: 'p1', organizationId: 'org-1', name: 'Project Alpha', status: 'ACTIVE', description: null, createdAt: new Date('2024-01-01'), updatedAt: new Date('2024-01-01') },
    { id: 'p2', organizationId: 'org-1', name: 'Project Beta', status: 'ACTIVE', description: null, createdAt: new Date('2024-01-02'), updatedAt: new Date('2024-01-02') },
    { id: 'p3', organizationId: 'org-1', name: 'Project Gamma', status: 'ARCHIVED', description: null, createdAt: new Date('2024-01-03'), updatedAt: new Date('2024-01-03') },
    { id: 'p4', organizationId: 'org-1', name: 'Project Delta', status: 'ON_HOLD', description: null, createdAt: new Date('2024-01-04'), updatedAt: new Date('2024-01-04') },
    { id: 'p5', organizationId: 'org-1', name: 'Project Epsilon', status: 'COMPLETED', description: null, createdAt: new Date('2024-01-05'), updatedAt: new Date('2024-01-05') },
  ];
  const prisma = makePrisma(projects, projects.length);
  const req = makeReq('user-1', 'org-1', { page: '2', limit: '2' });
  req.prisma = prisma;
  const res = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  let nextError;
  await listProjects(req, res, (err) => { nextError = err; });
  assert.equal(nextError, undefined);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.data.items.length, 2);
  assert.equal(res.body.data.pagination.page, 2);
  assert.equal(res.body.data.pagination.limit, 2);
  assert.equal(res.body.data.pagination.total, 5);
  assert.equal(res.body.data.pagination.totalPages, 3);
  assert.equal(res.body.data.pagination.hasNextPage, true);
  assert.equal(res.body.data.pagination.hasPrevPage, true);
});

test('listProjects rejects invalid status', async () => {
  const prisma = makePrisma([], 0);
  const req = makeReq('user-1', 'org-1', { status: 'INVALID' });
  req.prisma = prisma;
  const res = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  let nextError;
  await listProjects(req, res, (err) => { nextError = err; });
  assert.ok(nextError);
  assert.equal(nextError.statusCode, 400);
  assert.match(nextError.message, /Invalid status/);
});

test('listProjects handles empty result set', async () => {
  const prisma = makePrisma([], 0);
  const req = makeReq('user-1', 'org-1', { status: 'ARCHIVED' });
  req.prisma = prisma;
  const res = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  let nextError;
  await listProjects(req, res, (err) => { nextError = err; });
  assert.equal(nextError, undefined);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.data.items.length, 0);
  assert.equal(res.body.data.pagination.total, 0);
  assert.equal(res.body.data.pagination.totalPages, 0);
  assert.equal(res.body.data.pagination.hasNextPage, false);
  assert.equal(res.body.data.pagination.hasPrevPage, false);
});

test('getProject returns single project by ID', async () => {
  const projects = [
    { id: 'p1', organizationId: 'org-1', name: 'Project Alpha', status: 'ACTIVE', description: 'Description', createdAt: new Date('2024-01-01'), updatedAt: new Date('2024-01-01') },
  ];
  const prisma = makePrisma(projects, projects.length);
  const req = makeReq('user-1', 'org-1');
  req.params.projectId = 'p1';
  req.prisma = prisma;
  const res = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  let nextError;
  await getProject(req, res, (err) => { nextError = err; });
  assert.equal(nextError, undefined);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.data.id, 'p1');
  assert.equal(res.body.data.name, 'Project Alpha');
});

test('getProject returns 404 for non-existent project', async () => {
  const prisma = makePrisma([], 0);
  const req = makeReq('user-1', 'org-1');
  req.params.projectId = 'non-existent';
  req.prisma = prisma;
  const res = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  let nextError;
  await getProject(req, res, (err) => { nextError = err; });
  assert.ok(nextError);
  assert.equal(nextError.statusCode, 404);
  assert.match(nextError.message, /Project not found/);
});

test('getProject enforces tenant isolation (project not found in other org)', async () => {
  const projects = [
    { id: 'p1', organizationId: 'org-1', name: 'Project Alpha', status: 'ACTIVE', description: null, createdAt: new Date('2024-01-01'), updatedAt: new Date('2024-01-01') },
  ];
  const prisma = makePrisma(projects, projects.length);
  const req = makeReq('user-1', 'org-2'); // Different org
  req.params.projectId = 'p1';
  req.prisma = prisma;
  const res = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  let nextError;
  await getProject(req, res, (err) => { nextError = err; });
  assert.ok(nextError);
  assert.equal(nextError.statusCode, 404);
  assert.match(nextError.message, /Project not found/);
});