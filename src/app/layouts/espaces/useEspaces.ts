import { createContext, use } from 'react'
import { useTranslation } from 'react-i18next'
import { POUR_TOUS, useCollectionWhenReady } from '@/data'
import { estEspace, genreEspace, genresLibres } from '@/modules/compte/auth/espaces'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import type { Compte } from '@/shared/types'
import { imageParDefaut, photoDePersonne } from '@/shared/utils/photos'

/*
 * Les espaces d'une personne, vus par les cadres : ce que montre un espace
 * (nom, type, photo), ses notifications non lues, et le passage de l'un à l'autre.
 */

/** Une demande de passage : l'espace visé (null : l'espace personnel), la page à ouvrir ensuite (sinon son tableau de bord), et quoi faire si l'on annule. */
export type DemandeBascule = { cible: Compte | null; vers?: string; onAnnuler?: () => void }

export type ValeurBascule = {
  /** Demande confirmation (« Passer à … ? »), puis passe dans l'espace. */
  demanderBascule: (demande: DemandeBascule) => void
  /** Une demande ou un passage en cours : les gardes attendent. */
  enCours: boolean
}

export const ContexteBascule = createContext<ValeurBascule | null>(null)

/** Le passage d'un espace à l'autre (`BasculeEspaceProvider`). */
export function useBasculeEspace(): ValeurBascule {
  const valeur = use(ContexteBascule)
  if (!valeur) throw new Error('useBasculeEspace hors de BasculeEspaceProvider')
  return valeur
}

/** Ce qu'on montre d'un espace dans « Mes espaces » et à son ouverture. */
export type ResumeEspace = {
  nom: string
  /** « Espace personnel », « École – IPES », « Entreprise », « Consultant ». */
  type: string
  photo: string
  initiales: string
  /** Une organisation (école, entreprise) : photo carrée ; une personne ou un consultant : ronde. */
  carree: boolean
}

const initialesDe = (nom: string) =>
  nom
    .split(/\s+/)
    .map((m) => m[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

/** Le résumé de chaque espace (ou de la personne elle-même), lu dans les tables de l'école, de l'entreprise, du consultant. */
export function useResumeEspace() {
  const { t } = useTranslation('layout')
  const ecoles = useCollectionWhenReady('etablissements')
  const entreprises = useCollectionWhenReady('entreprises')
  const experts = useCollectionWhenReady('experts')
  return (c: Compte): ResumeEspace => {
    if (!estEspace(c)) return { nom: c.name, type: t('espaces.personnel'), photo: photoDePersonne(c.avatar, c.civilite), initiales: initialesDe(c.name), carree: false }
    const genre = genreEspace(c)
    if (genre === 'entreprise') {
      const e = entreprises.find((x) => x.id === c.entrepriseId)
      return { nom: e?.nom ?? c.name, type: t('compte.roleEntreprise'), photo: c.avatar || e?.logo || imageParDefaut('entreprise'), initiales: e?.sigle ? e.sigle.slice(0, 3).toUpperCase() : initialesDe(e?.nom ?? c.name), carree: true }
    }
    if (genre === 'consultant') {
      const x = experts.find((e) => e.id === c.consultantId)
      return { nom: x?.nom ?? c.name, type: t('compte.roleConsultant'), photo: c.avatar || x?.photo || photoDePersonne(undefined, x?.civilite ?? c.civilite), initiales: initialesDe(x?.nom ?? c.name), carree: false }
    }
    const e = ecoles.find((x) => x.id === c.ecoleId)
    // Le nom du compte de l'école (« IPC Yaoundé »), comme dans l'en-tête du menu du canevas.
    return { nom: c.name, type: t('compte.roleEcole', { type: t(`schoolType.${e?.type ?? 'IPES'}`) }), photo: c.avatar || e?.vignette || e?.image || imageParDefaut('ecole'), initiales: initialesDe(c.name), carree: true }
  }
}

/**
 * Les notifications non lues d'un compte (école : table `notifications` de
 * son établissement ; les autres : `notificationsCompte`). Elles servent à la
 * cloche de l'espace actif et à la pastille des autres espaces dans le menu.
 */
export function useNonLuesDe() {
  const pro = useCollectionWhenReady('notifications')
  const perso = useCollectionWhenReady('notificationsCompte')
  return (c: Compte | null) => {
    if (!c) return 0
    if (c.ecoleId) return pro.filter((n) => (!n.etablissementId || n.etablissementId === c.ecoleId) && !n.lu).length
    return perso.filter((n) => (n.compteId === c.id || n.compteId === POUR_TOUS) && n.type !== 'preRegistration' && n.type !== 'session' && !n.lu).length
  }
}

/**
 * « Mes espaces » de la personne connectée : elle, ses espaces et ses espaces
 * suspendus (grisés) ; les types qu'elle peut encore créer ; et s'il y a des
 * non lues ailleurs que dans l'espace actif. Rien pour l'équipe YIBOLO.
 */
export function useMesEspaces() {
  const { personne, espaces, suspendus, account } = useSession()
  const nonLues = useNonLuesDe()
  const estPersonne = personne?.role === 'utilisateur'
  const mesEspaces = estPersonne ? [personne, ...espaces, ...suspendus] : []
  const libres = estPersonne ? genresLibres(personne, [...espaces, ...suspendus]) : []
  const ailleurs = mesEspaces.some((c) => c.id !== account?.id && !suspendus.includes(c) && nonLues(c) > 0)
  return { mesEspaces, libres, ailleurs }
}
