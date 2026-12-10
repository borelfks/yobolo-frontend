import type { MoyenPaiement } from '@/shared/types'
import { numeroValide } from '@/shared/utils/telephone'

/*
 * Le paiement d'un rendez-vous (simulé : aucun argent n'est débité) : le moyen,
 * le numéro de Mobile Money ou la carte. Les erreurs sont des clés du
 * namespace `consultation` (`paiement.erreurs.*`).
 */

export type SaisiePaiement = { moyen: MoyenPaiement; numero: string; carte: string; expiration: string; cvc: string }
export const SAISIE_VIDE: SaisiePaiement = { moyen: 'mtn', numero: '', carte: '', expiration: '', cvc: '' }

/** Les erreurs d'une saisie (vide : on peut payer). */
export function erreursPaiement(p: SaisiePaiement, maintenant: Date): Partial<Record<'numero' | 'carte' | 'expiration' | 'cvc', 'numero' | 'carte' | 'expiration' | 'cvc'>> {
  if (p.moyen !== 'carte') return numeroValide(p.numero) ? {} : { numero: 'numero' }
  const e: Partial<Record<'carte' | 'expiration' | 'cvc', 'carte' | 'expiration' | 'cvc'>> = {}
  if (p.carte.replace(/\D/g, '').length !== 16) e.carte = 'carte'
  const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(p.expiration.trim())
  const mois = m ? Number(m[1]) : 0
  const annee = m ? 2000 + Number(m[2]) : 0
  if (!m || mois < 1 || mois > 12 || annee * 12 + mois < maintenant.getFullYear() * 12 + maintenant.getMonth() + 1) e.expiration = 'expiration'
  if (!/^\d{3}$/.test(p.cvc.trim())) e.cvc = 'cvc'
  return e
}

/** Ce qui identifie le payeur (masqué ensuite sur le reçu). */
export const numeroDuPaiement = (p: SaisiePaiement) => (p.moyen === 'carte' ? p.carte : p.numero)
