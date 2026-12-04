import { useState } from 'react'
import { useCollection } from '@/data'
import { etatOffre } from '@/shared/utils/emploi'
import { statutDe } from '@/modules/admin/utilisateurs/utilisateursRegles'
import { nomsDesDomaines } from '@/data/hooks'

/**
 * Tout ce que l'admin sait d'une entreprise : sa fiche (`entreprises`), son
 * domaine, ses comptes, ses offres (avec leur état et leurs candidatures), ses
 * candidatures, ses documents, puis son suivi (statut du compte, sanction,
 * historique). `null` si elle n'existe pas.
 */
export function useFicheEntreprise(id?: string) {
  const entreprises = useCollection('entreprises')
  const domaines = useCollection('domainesExpertise')
  const offres = useCollection('offres')
  const candidatures = useCollection('candidatures')
  const comptes = useCollection('comptes')
  const fichiers = useCollection('fichiers')
  const statuts = useCollection('statutsComptes')
  const historiques = useCollection('historiques')
  const departements = useCollection('departements')
  const arrondissements = useCollection('arrondissements')
  const [aujourdhui] = useState(() => new Date())
  const e = entreprises.find((x) => x.id === id)
  if (!e) return null
  const sesComptes = comptes.filter((c) => c.entrepriseId === e.id)
  const sesCandidatures = candidatures.filter((c) => c.entrepriseId === e.id).sort((a, b) => b.le.localeCompare(a.le))
  const sesOffres = offres
    .filter((o) => o.entrepriseId === e.id)
    .sort((a, b) => b.le.localeCompare(a.le))
    .map((o) => {
      const recues = sesCandidatures.filter((c) => c.offreId === o.id)
      return { ...o, etat: etatOffre(o, aujourdhui), recues: recues.length, nouvelles: recues.filter((c) => c.statut === 'nouvelle').length }
    })
  const ids = new Set([e.id, ...sesComptes.map((c) => c.id)])
  return {
    e,
    domaine: nomsDesDomaines(domaines, e.domaines).join(', ') || undefined,
    departement: departements.find((d) => d.id === e.departement)?.nom,
    arrondissement: arrondissements.find((a) => a.id === e.arrondissement)?.nom,
    comptes: sesComptes,
    offres: sesOffres,
    candidatures: sesCandidatures.map((c) => ({ ...c, offre: sesOffres.find((o) => o.id === c.offreId)?.titre ?? '—' })),
    extrait: fichiers.find((f) => f.id === e.rccmFichierId),
    certificat: fichiers.find((f) => f.id === e.niuFichierId),
    suivi: {
      statut: statutDe(statuts, e.id),
      sanction: statuts.find((s) => s.id === e.id && s.statut === 'Suspendu'),
      // Ce qui est noté sur l'entreprise ou sur ses comptes (réponses de l'assistance…).
      historique: historiques.filter((h) => ids.has(h.compteId)),
    },
  }
}

export type FicheEntrepriseDonnees = NonNullable<ReturnType<typeof useFicheEntreprise>>
export type OffreFiche = FicheEntrepriseDonnees['offres'][number]
export type CandidatureFiche = FicheEntrepriseDonnees['candidatures'][number]
