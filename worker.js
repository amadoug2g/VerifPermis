/**
 * worker.js — Cloudflare Worker
 * /api/evaluate → correction par Workers AI (voir server/evaluate.js)
 * Tout le reste → assets statiques
 */
import { handleEvaluate } from './server/evaluate.js'

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === '/api/evaluate') return handleEvaluate(request, env)
    return env.ASSETS.fetch(request)
  },
}
