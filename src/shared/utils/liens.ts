import type { PositionCarte } from '@/shared/types'

/**
 * Liens vers des services extérieurs (plan, WhatsApp) et partage : de vraies
 * actions, sans clé ni compte (simples adresses web).
 */

/** L'adresse complète d'un lieu au Cameroun (« Avenue Germaine, Bastos, Yaoundé, Cameroun »). */
const adresseComplete = (parties: (string | undefined)[]) => [...parties.filter(Boolean), 'Cameroun'].join(', ')

/** Le plan Google Maps d'une adresse (au Cameroun). */
export function lienCarte(...parties: (string | undefined)[]) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(adresseComplete(parties))}`
}

/** La même carte, à intégrer dans une page (`<iframe>`), sans clé. */
export function carteIntegree(...parties: (string | undefined)[]) {
  return `https://maps.google.com/maps?q=${encodeURIComponent(adresseComplete(parties))}&z=15&output=embed`
}

/** Une conversation WhatsApp avec un numéro camerounais (« +237 690 12 34 56 » → wa.me/237690123456). */
export function lienWhatsApp(telephone: string, message?: string) {
  const chiffres = telephone.replace(/\D/g, '')
  const numero = chiffres.length === 9 ? `237${chiffres}` : chiffres
  return `https://wa.me/${numero}${message ? `?text=${encodeURIComponent(message)}` : ''}`
}

/** Un appel téléphonique. */
export function lienTelephone(telephone: string) {
  return `tel:${telephone.replace(/[^\d+]/g, '')}`
}

/** Ouvre un lien extérieur dans un nouvel onglet. */
export function ouvrir(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer')
}

/**
 * Partage une page : la feuille de partage du téléphone si elle existe,
 * sinon le lien est copié. Renvoie « partage » ou « copie » (pour le message).
 */
export async function partager(titre: string, url = window.location.href): Promise<'partage' | 'copie'> {
  if (navigator.share) {
    try {
      await navigator.share({ title: titre, url })
      return 'partage'
    } catch {
      // Partage annulé ou refusé : on copie le lien.
    }
  }
  await navigator.clipboard.writeText(url)
  return 'copie'
}

/** La carte d'un point précis, à intégrer dans une page, et son lien Google Maps. */
export const carteDuPoint = (p: PositionCarte) => `https://maps.google.com/maps?q=${p.lat},${p.lng}&z=17&output=embed`
export const lienDuPoint = (p: PositionCarte) => `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`

/**
 * Une position lue dans un lien Google Maps collé (« …/@3.8890,11.5130,17z »,
 * « …?q=3.889,11.513 », « …!3d3.889!4d11.513 ») ou dans des coordonnées
 * (« 3.8890, 11.5130 ») ; `null` si le texte n'en contient pas (un lien court
 * « maps.app.goo.gl » ne contient pas la position).
 */
export function positionDepuisTexte(texte: string): PositionCarte | null {
  const t = decodeURIComponent(texte.trim())
  const nombre = '(-?\\d{1,3}(?:\\.\\d+)?)'
  const motifs = [new RegExp(`!3d${nombre}!4d${nombre}`), new RegExp(`@${nombre},${nombre}`), new RegExp(`[?&](?:q|query|ll|center)=${nombre},\\s*${nombre}`), new RegExp(`^${nombre}\\s*[,;\\s]\\s*${nombre}$`)]
  for (const m of motifs.map((r) => r.exec(t))) {
    if (!m) continue
    const lat = Number(m[1])
    const lng = Number(m[2])
    if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng }
  }
  return null
}

/** Le point est au Cameroun (à peu près : entre 1,6° et 13,1° de latitude nord, 8,4° et 16,2° de longitude est). */
export const auCameroun = (p: PositionCarte) => p.lat >= 1.6 && p.lat <= 13.1 && p.lng >= 8.4 && p.lng <= 16.2

/** Le lien d'un site web saisi (« www.ipc.cm » → « https://www.ipc.cm »). */
export const lienSiteWeb = (site: string) => (/^https?:\/\//i.test(site.trim()) ? site.trim() : `https://${site.trim()}`)
