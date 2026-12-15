import { data } from '@/data'
import type { ProfilPro } from '@/shared/types'

/*
 * L'enregistrement du profil professionnel (table `profilsPro`, un par compte).
 * Un profil validé par YIBOLO qui change de métier, de diplôme / certification
 * ou de CV repart en vérification (canevas : « Un changement … est revérifié »).
 */

/** Un profil neuf : rien n'est rempli ; il est visible des entreprises une fois validé (Paramètres › Emploi). */
export const profilVide = (compteId: string): ProfilPro => ({
  id: compteId,
  compteId,
  metiers: [],
  domaines: [],
  specialites: [],
  disponibilite: 'immediate',
  contrats: [],
  villes: [],
  modes: [],
  permis: [],
  apropos: '',
  diplomes: [],
  experiences: [],
  competences: [],
  outils: [],
  langues: [],
  visibilite: { profil: true, salaire: false, ageNationalite: false, whatsapp: true },
})

/** Ce qui manque pour envoyer le profil à YIBOLO (clés de profil.manques). */
export function manquesProfil(p: ProfilPro) {
  return (
    [
      ['metier', !p.metiers.some((m) => m.trim())],
      ['domaine', p.domaines.length === 0],
      ['niveau', !p.niveau],
      ['experience', !p.experience],
      ['cv', !p.cvFichierId],
    ] as const
  )
    .filter(([, manque]) => manque)
    .map(([cle]) => cle)
}

/** Un changement que YIBOLO revérifie sur un profil validé. */
const sensible = (avant: ProfilPro, apres: ProfilPro) =>
  JSON.stringify(avant.metiers) !== JSON.stringify(apres.metiers) || avant.cvFichierId !== apres.cvFichierId || JSON.stringify(avant.diplomes) !== JSON.stringify(apres.diplomes)

/**
 * Enregistre le profil d'un compte. `envoyer` : il part à YIBOLO (« En attente »).
 * Renvoie `revalide` quand un profil validé repart en vérification.
 */
export async function enregistrerProfil(compteId: string, avant: ProfilPro | undefined, changements: Partial<ProfilPro>, { envoyer = false } = {}) {
  const depart = avant ?? profilVide(compteId)
  const apres: ProfilPro = { ...depart, ...changements }
  const revalide = !envoyer && depart.statut === 'Validé' && sensible(depart, apres)
  if (envoyer || revalide) Object.assign(apres, { statut: 'En attente', le: new Date().toISOString(), motifRefus: undefined })
  await data.put('profilsPro', apres)
  return { profil: apres, revalide }
}
