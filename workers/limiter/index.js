// One Durable Object per visitor (hashed address), shared by both addresses of the site.
import { hit } from './limit.js'

export class Limiter {
  constructor(ctx) {
    this.ctx = ctx
  }

  async fetch() {
    const now = Date.now()
    const { ok, scope, state } = hit(await this.ctx.storage.get('s'), now)
    if (ok) {
      await this.ctx.storage.put('s', state)
      // Forget the visitor once the day is over.
      await this.ctx.storage.setAlarm((state.day + 1) * 86_400_000 + 60_000)
    }
    return Response.json({ ok, scope })
  }

  async alarm() {
    await this.ctx.storage.deleteAll()
  }
}

export default {
  fetch: () => new Response('Not found', { status: 404 }),
}
