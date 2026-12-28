// the team's door: watches films, with the password PLAYTEST_KEY from the site's settings (core.mjs)
import { getStore } from '@netlify/blobs';
import { watch } from '../../core.mjs';
export default (req) => watch(req, getStore({ name: 'films', consistency: 'strong' }), Netlify.env.get('PLAYTEST_KEY'));
export const config = { path: '/api/watch', rateLimit: { windowLimit: 200, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
