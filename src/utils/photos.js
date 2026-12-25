/**
 * The photo link of a question, only when the file really is in public/photos.
 * __PHOTOS__ is the list of those files, filled in by vite.config.js at build time.
 */
export function photoLink(file, available = __PHOTOS__) {
  if (!file || !available.includes(file)) return ''
  return `
          <a class="photo-hint" href="./photos/${file}" target="_blank">
            <span class="photo-icon">📷</span>
            <span>Voir la photo : ${file}</span>
          </a>`
}
