// The app writes to the address the site shows.
import { it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { CONTACT } from '../site.config.mjs'

it('the iPhone app and /aide give the same address', () => {
  const swift = readFileSync(new URL('../ios/Core/Sources/TroisPointsCore/Mail.swift', import.meta.url), 'utf8')
  expect(swift).toContain(`public static let contact = "${CONTACT}"`)
})
