import { getYear } from 'date-fns'
import { data } from '@/data'
import type { Candidature, Compte, MotifRetrait, Offre } from '@/shared/types'
import { joindreFichier } from '@/shared/utils/fichiers'
import { notifierEntreprise } from '@/shared/utils/notifications'
import { ROUTES } from '@/shared/utils/routes'

/*
 * La candidature d'une personne (document du client, pages 6 et 7,
 * 2026-12-28) : « Postuler à cette offre » (Dossier, Vérification,
 * Confirmation) avec le CV YIBOLO tiré du profil professionnel vérifié, une
 * lettre de motivation préremplie et une pièce facultative ; puis son suivi et
 * la conversation avec l'entreprise.
 */

/** La référence d'une nouvelle candidature : « YB-CAN-2026-00482 », à la suite des références déjà données. */
export function nouvelleReferenceCandidature(candidatures: Candidature[], maintenant = new Date()) {
  const dernier = Math.max(0, ...candidatures.map((c) => Number(c.reference?.split('-').at(-1)) || 0))
  return `YB-CAN-${getYear(maintenant)}-${String(dernier + 1).padStart(5, '0')}`
}

/** Le nom court d'une personne sur un CV ou une carte (« Amina N. »). */
export const nomCourt = (nom: string) => {
  const [prenom, ...reste] = nom.trim().split(/\s+/)
  return reste.length ? `${prenom} ${reste.at(-1)!.charAt(0).toUpperCase()}.` : prenom
}

/** Ce qu'il faut pour envoyer une candidature. */
export type EnvoiCandidature = {
  offre: Offre & { entreprise: { nom: string } }
  compte: Compte
  /** Le poste, le niveau… en une ligne, pour la liste de l'entreprise. */
  resume?: string
  lettre: string
  /** Les pièces pertinentes, facultatives (plusieurs possibles). */
  pieces: File[]
  libelles: { cv: string; lettre: string; notifTitre: string; notifTexte: string }
}

/**
 * Envoie la candidature : le CV YIBOLO, la lettre et les pièces facultatives ;
 * elle porte « Profil vérifié » (on ne postule qu'avec un profil vérifié) et sa
 * référence. L'entreprise est prévenue. Renvoie la candidature créée.
 */
export async function envoyerCandidature({ offre, compte, resume, lettre, pieces, libelles }: EnvoiCandidature) {
  const toutes = await data.list('candidatures')
  const jointes: { nom: string; fichierId: string }[] = []
  for (const f of pieces) jointes.push({ nom: f.name, fichierId: (await joindreFichier(f)).id })
  const candidature = await data.create(
    'candidatures',
    {
      offreId: offre.id,
      entrepriseId: offre.entrepriseId,
      compteId: compte.id,
      nom: compte.name,
      ville: compte.ville,
      profil: resume,
      lettre: lettre.trim(),
      cvYibolo: true,
      pieces: [{ nom: libelles.cv }, { nom: libelles.lettre }, ...jointes],
      profilVerifie: true,
      statut: 'nouvelle',
      reference: nouvelleReferenceCandidature(toutes),
      notifications: true,
      le: new Date().toISOString(),
    },
    'cand',
  )
  await notifierEntreprise(offre.entrepriseId, { type: 'candidature', titre: libelles.notifTitre, texte: libelles.notifTexte, vers: ROUTES.entreprise.offre(offre.id) })
  return candidature
}

/**
 * Retirer sa candidature (document du client, pages 8 et 9 ; 2026-12-29) : elle reste dans
 * « Mes candidatures », « Retirée », avec son motif ; ses messages restent lisibles ; ses
 * entretiens partent ; l'entreprise est prévenue et ne la voit plus.
 */
export async function retirerCandidature(
  c: Candidature,
  entretiens: { id: string; candidatureId?: string }[],
  { motif, commentaire, notification }: { motif?: MotifRetrait; commentaire?: string; notification: { titre: string; texte: string } },
) {
  for (const x of entretiens.filter((x) => x.candidatureId === c.id)) await data.remove('entretiens', x.id)
  await data.update('candidatures', c.id, { statut: 'retiree', retireeLe: new Date().toISOString(), motifRetrait: motif, commentaireRetrait: commentaire?.trim() || undefined })
  await notifierEntreprise(c.entrepriseId, { type: 'candidature', titre: notification.titre, texte: notification.texte, vers: ROUTES.entreprise.candidatures(c.offreId) })
}

/** Le lieu d'une offre avec son pays, comme l'image du client : « Douala, Cameroun ». */
export const lieuOffre = (o: { ville: string; pays?: string }) => [o.ville, o.pays].filter(Boolean).join(', ')
