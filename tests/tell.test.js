/**
 * tell.test.js : the "me prévenir" function against a pretend mail service. Never the real one.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import http from 'node:http'
import { onRequest, examDate } from '../pages/functions/api/tell.js'

const got = []
let status = 200, mail, env, n = 0
beforeAll(async () => {
  mail = http.createServer((q, r) => { let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => { got.push({ h: q.headers, b: JSON.parse(b) }); r.writeHead(status).end('{}') }) })
  await new Promise((r) => mail.listen(0, r))
  env = { RESEND_KEY: 'k', MAIL_TO: 'me@example.com', RESEND_URL: `http://localhost:${mail.address().port}/` }
})
afterAll(() => mail.close())

const send = (body, { ip = `ip${n++}`, method = 'POST', vars = env, headers = {} } = {}) => onRequest({
  env: vars,
  request: new Request('https://x.test/api/tell', { method, headers: { 'cf-connecting-ip': ip, ...headers }, ...(method === 'POST' && { body: typeof body === 'string' ? body : JSON.stringify(body) }) }),
})
const call = async (body, options) => (await send(body, options)).status

describe('the function', () => {
  it('answers 405 to anything but POST, and 503 without its secrets', async () => {
    expect(await call(undefined, { method: 'GET' })).toBe(405)
    expect(await call(undefined, { method: 'GET', vars: {} })).toBe(405)
    expect(await call({ email: 'a@b.fr' }, { vars: {} })).toBe(503)
    expect(await call({ email: 'a@b.fr' }, { vars: { RESEND_KEY: 'k' } })).toBe(503)
  })

  it('sends one e-mail that answers to the visitor, never cached', async () => {
    const res = await send({ email: ' lou@example.com ', phone: ['Android', 'x'], exam: '2027-03-05', beta: true, from: 'top' })
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('no-store')
    const m = got.at(-1).b
    expect([m.to, m.reply_to, m.from, m.subject]).toEqual([['me@example.com'], 'lou@example.com', '100 Vérifs <onboarding@resend.dev>', '100 Vérifs : quelqu’un attend la sortie'])
    for (const part of ['E-mail : lou@example.com', 'Téléphone : Android\n', 'Examen : 5 mars 2027', 'Test avant la sortie : Volontaire', 'un seul e-mail, le jour de la sortie.', 'depuis le haut de la page']) expect(m.text).toContain(part)
    expect(m.text + m.html).not.toMatch(/invitation/i)
    expect(m.html).toContain('mailto:lou@example.com?subject=100%20V%C3%A9rifs')
    expect(got.at(-1).h.authorization).toBe('Bearer k')
  })

  it('says "Non précisé" for what was left empty, and uses MAIL_FROM when set', async () => {
    await call({ email: 'a@b.fr', exam: '' }, { vars: { ...env, MAIL_FROM: 'Sender <sender@example.com>' } })
    const m = got.at(-1).b
    expect(m.text).toContain('Téléphone : Non précisé\nExamen : Non précisé\nTest avant la sortie : Non')
    expect(m.text).toContain('depuis le bas de la page')
    expect(m.text).not.toContain('invitation')
    expect(m.from).toBe('Sender <sender@example.com>')
  })

  it('lets nothing written become markup, and strips control characters', async () => {
    expect(await call({ email: "a'&b@c.fr", phone: '<img>', beta: 'yes' })).toBe(200)
    expect(got.at(-1).b.html).not.toContain("a'&b")
    expect(got.at(-1).b.html).toContain('a&#39;&#38;b@c.fr')
    expect(got.at(-1).b.text).toContain('Test avant la sortie : Non')
    await call({ email: '\u0007lou@example.com\u202e' })
    expect(got.at(-1).b.reply_to).toBe('lou@example.com')
  })

  it('refuses nonsense and large bodies; robots get nothing sent', async () => {
    const before = got.length
    for (const email of ['', 'a', 'a@b', 'a@b.fr, c@d.fr', 'a b@c.fr', 'a@b.fr\nBcc: c@d.fr', 7, null]) expect(await call({ email }), String(email)).toBe(400)
    for (const exam of ['demain', '2027-02-30', '2027-13-01', 20270305, '<b>']) expect(await call({ email: 'a@b.fr', exam }), String(exam)).toBe(400)
    expect(await call('x{')).toBe(400)
    expect(await call('null')).toBe(400)
    expect(await call({ email: 'a@b.fr', x: 'é'.repeat(3000) })).toBe(413)
    expect(await call('{}', { headers: { 'content-length': '999999' } })).toBe(413)
    expect(await call({ email: 'bot@b.fr', site: 'http://x' })).toBe(200)
    expect(got.length).toBe(before)
  })

  it('accepts a past exam date', () => {
    expect(examDate('2001-01-01')).toBe('1 janvier 2001')
    expect(examDate(undefined)).toBe('')
  })

  it('stops the sixth try in an hour from one visitor', async () => {
    const codes = []
    for (let i = 0; i < 6; i++) codes.push(await call({ email: 'a@b.fr' }, { ip: 'same' }))
    expect(codes).toEqual([200, 200, 200, 200, 200, 429])
    expect(await call({ email: 'a@b.fr' }, { ip: 'other' })).toBe(200)
  })

  it('answers 502 when the mail service fails or cannot be reached', async () => {
    status = 500
    expect(await call({ email: 'a@b.fr' })).toBe(502)
    status = 200
    expect(await call({ email: 'a@b.fr' }, { vars: { ...env, RESEND_URL: 'http://localhost:1/' } })).toBe(502)
  })
})
