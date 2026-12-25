import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'

// A work branch once replaced the official site. Only ci.yml may deploy, and only from main.
const dir = new URL('../.github/workflows/', import.meta.url)
const DEPLOYS = /wrangler|deploy|pages-action|\/pages\/projects|\/workers\/scripts/i
const read = (name) => readFileSync(new URL(name, dir), 'utf8')

describe('deployments', () => {
  it.each(readdirSync(dir).filter((f) => f !== 'ci.yml'))('%s deploys nothing', (name) => {
    expect(read(name)).not.toMatch(DEPLOYS)
  })

  it('ci.yml deploys only on a push to main', () => {
    const jobs = read('ci.yml').split(/^jobs:$/m)[1].split(/^(?=  [\w-]+:$)/m)
    const deploying = jobs.filter((job) => /wrangler|deploy-pages/.test(job))
    expect(deploying.length).toBeGreaterThan(0)
    for (const job of deploying) {
      expect(job).toMatch(/^    if: github\.ref == 'refs\/heads\/main' && github\.event_name == 'push'$/m)
    }
  })
})
