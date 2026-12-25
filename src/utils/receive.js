/**
 * receive.js : runs first on the trainer. Imports the progress carried by the
 * URL fragment, clears the fragment, and says so when something is missing.
 */
import { PARAM, unpack, importInto } from './handover.js'

export const OLD_ADDRESS = 'https://verif-permis.amadou-g.workers.dev/'

function message({ status, lost, skipped }) {
  if (status === 'invalid') return 'Ta progression de l’ancienne adresse n’a pas pu être lue. Elle y est toujours enregistrée.'
  if (status === 'failed') return 'Ta progression n’a pas pu être enregistrée ici (stockage plein ou bloqué). Elle reste à l’ancienne adresse.'
  if (status !== 'imported') return ''
  if (skipped.length || lost.answers || lost.attempts || lost.history) {
    return 'Ta progression a été reprise, mais pas en entier. Les données complètes restent enregistrées à l’ancienne adresse.'
  }
  return 'Ta progression de l’ancienne adresse a été reprise.'
}

export function receiveHandover() {
  if (!location.hash.startsWith(PARAM)) return
  const hash = location.hash
  history.replaceState(null, '', location.pathname + location.search)
  let result
  try {
    result = importInto(localStorage, unpack(hash))
  } catch {
    result = { status: 'failed' }
  }
  const text = message(result)
  if (!text) return
  const note = document.createElement('p')
  note.id = 'handover-note'
  note.setAttribute('role', 'status')
  note.textContent = text
  note.style.cssText = 'width:100%;max-width:700px;margin:12px auto 0;padding:10px 20px;text-align:center;font-size:.85rem;color:var(--text2)'
  document.querySelector('header')?.after(note)
}

receiveHandover()
