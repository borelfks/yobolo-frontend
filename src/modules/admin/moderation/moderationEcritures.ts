import i18next from 'i18next'
import { data } from '@/data'
import { notifier, notifierConsultant, notifierEcole, notifierEntreprise, type NouvelleNotification } from '@/shared/utils/notifications'
import { compteAuteur, titreDe } from '@/shared/utils/publications'
import { ROUTES } from '@/shared/utils/routes'
import { cleCible, type Cible, type SignalementTraite } from './moderationRegles'

/**
 * Les écritures de la modération, partagées avec les signalements : masquer
 * ou rétablir un contenu du site (table `moderations`), décision sur un
 * signalement (sur les signalements du site eux-mêmes), journal d'activité.
 */

/** Masque (ou rétablit) un contenu du site : une ligne de `moderations`, que le site lit pour ne plus l'afficher. */
export async function ecrireStatut(cible: Cible, masquer: boolean, motif = '', par = '', message?: string) {
  const id = cleCible(cible)
  const dejaMasque = (await data.list('moderations')).some((m) => m.id === id)
  if (masquer) await data.put('moderations', { id, statut: 'Masqué', motif, le: new Date().toISOString(), par })
  else await data.remove('moderations', id)
  // Son auteur est prévenu, une fois (pas quand on remet un masquage déjà là).
  if (masquer && !dejaMasque) await prevenirDuMasquage(cible, motif, message)
}

/**
 * Prévient l'auteur d'un contenu que YIBOLO l'a masqué, avec le motif s'il y
 * en a un : l'école (formation, actualité, document, photo), l'entreprise
 * (offre), le consultant (service), la personne (publication, avis, commentaire).
 * `ecrit` : le message réécrit par l'administrateur dans « Masquer le contenu ».
 */
async function prevenirDuMasquage(cible: Cible, motif: string, ecrit?: string) {
  const fr = i18next.getFixedT('fr', 'common', 'notifications.moderation')
  const contenu = { publications: fr('contenus.publications'), commentaires: fr('contenus.commentaires'), avisEtablissements: fr('contenus.avisEtablissements'), avisAutoEcoles: fr('contenus.avisAutoEcoles'), avisConsultants: fr('contenus.avisConsultants'), formations: fr('contenus.formations'), actualites: fr('contenus.actualites'), documents: fr('contenus.documents'), medias: fr('contenus.medias'), offres: fr('contenus.offres'), servicesConsultant: fr('contenus.servicesConsultant') }[cible.table]
  const message = (nom: string, vers?: string): NouvelleNotification => ({
    type: 'info',
    titre: fr('titre'),
    // Le message réécrit par l'administrateur, sinon le message prévu avec le motif.
    texte: [fr('texte', { contenu, nom: nom.length > 80 ? `${nom.slice(0, 77)}…` : nom }), ecrit ?? (motif.trim() && fr('motif', { motif: motif.trim() }))].filter(Boolean).join(' '),
    vers,
  })
  const ligne = async <T extends { id: string }>(liste: Promise<T[]>) => (await liste).find((x) => x.id === cible.id)
  switch (cible.table) {
    case 'publications': {
      const p = await ligne(data.list('publications'))
      if (!p) return
      const auteur = compteAuteur(p, await data.list('comptes'))
      if (auteur) await notifier(auteur, message(titreDe(p), ROUTES.mesPublications))
      return
    }
    case 'commentaires': {
      const c = await ligne(data.list('commentaires'))
      if (c?.compteId) await notifier(c.compteId, message(c.texte, `${ROUTES.publication(c.publicationId)}#commentaires`))
      return
    }
    case 'avisEtablissements':
    case 'avisAutoEcoles':
    case 'avisConsultants': {
      const a = await ligne(data.list(cible.table))
      if (a?.compteId) await notifier(a.compteId, message(a.texte))
      return
    }
    case 'formations': {
      const f = await ligne(data.list('formations'))
      if (f) await notifierEcole(f.etablissementId, message(f.nom, ROUTES.pro.trainings))
      return
    }
    case 'actualites': {
      const x = await ligne(data.list('actualites'))
      if (x) await notifierEcole(x.etablissementId, message(x.titre, ROUTES.pro.contents()))
      return
    }
    case 'documents': {
      const x = await ligne(data.list('documents'))
      if (x) await notifierEcole(x.etablissementId, message(x.nom, ROUTES.pro.contents('documents')))
      return
    }
    case 'medias': {
      const m = await ligne(data.list('medias'))
      if (m?.etablissementId) await notifierEcole(m.etablissementId, message(m.rubrique ?? '', ROUTES.pro.profile('medias')))
      return
    }
    case 'offres': {
      const o = await ligne(data.list('offres'))
      if (o) await notifierEntreprise(o.entrepriseId, message(o.titre, ROUTES.entreprise.offre(o.id)))
      return
    }
    case 'servicesConsultant': {
      const s = await ligne(data.list('servicesConsultant'))
      if (s) await notifierConsultant(s.expertId, message(s.titre, ROUTES.espaceConsultant.services))
      return
    }
  }
}

/** Supprime un contenu du site. */
export async function supprimerContenu(cible: Cible) {
  await data.remove(cible.table, cible.id)
  await data.remove('moderations', cleCible(cible))
}

/**
 * Décision sur un signalement : il passe dans « Traités » avec la décision
 * (« Masqué », « Ignoré », « Auteur suspendu », « Supprimé »), l'administrateur
 * qui l'a prise et l'heure. Elle est notée sur chaque signalement reçu pour ce contenu.
 */
export async function deciderSignalement(s: SignalementTraite, decision: string, par: string) {
  const traitement = { statut: decision, par, le: new Date().toISOString() }
  for (const source of s.sources) await data.update(source.table, source.id, { traitement })
}

/** Remet un signalement « À traiter ». */
export async function rouvrirSignalement(s: SignalementTraite) {
  for (const source of s.sources) await data.update(source.table, source.id, { traitement: undefined })
}

