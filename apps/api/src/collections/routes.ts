import { Hono } from 'hono';
import {
  collectionTokenSchema,
  createCollectionRequestSchema,
  updateCollectionRequestSchema,
  type Collection,
  type CollectionWithNotes,
} from '@agent-qa/core';
import { HttpError } from '../http/errors.js';
import {
  createCollection as defaultCreateCollection,
  loadCollection as defaultLoadCollection,
  updateCollection as defaultUpdateCollection,
} from './service.js';

export type CollectionRouteServices = {
  createCollection: (input: { label: string }) => Promise<Collection>;
  loadCollection: (token: string) => Promise<CollectionWithNotes>;
  updateCollection: (token: string, input: { label?: string | undefined }) => Promise<Collection>;
};

export function createCollectionRoutes(
  services: CollectionRouteServices = {
    createCollection: defaultCreateCollection,
    loadCollection: defaultLoadCollection,
    updateCollection: defaultUpdateCollection,
  },
) {
  const routes = new Hono();

  routes.post('/', async (c) => {
    const body = createCollectionRequestSchema.parse(await c.req.json());
    const collection = await services.createCollection(body);

    return c.json({ collection }, 201);
  });

  routes.get('/:token', async (c) => {
    const token = parseCollectionToken(c.req.param('token'));
    const collection = await services.loadCollection(token);

    return c.json({ collection });
  });

  routes.patch('/:token', async (c) => {
    const token = parseCollectionToken(c.req.param('token'));
    const body = updateCollectionRequestSchema.parse(await c.req.json());
    const collection = await services.updateCollection(token, body);

    return c.json({ collection });
  });

  return routes;
}

function parseCollectionToken(value: string) {
  const token = collectionTokenSchema.safeParse(value);

  if (!token.success) {
    throw new HttpError(400, 'invalid_collection_token', 'Invalid collection token', token.error.issues);
  }

  return token.data;
}
