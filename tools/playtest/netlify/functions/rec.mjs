// the game's door: adds films (core.mjs)
import { getStore } from '@netlify/blobs';
import { record } from '../../core.mjs';
export default (req) => record(req, getStore({ name: 'films', consistency: 'strong' }));
export const config = { path: '/api/rec', rateLimit: { windowLimit: 200, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
