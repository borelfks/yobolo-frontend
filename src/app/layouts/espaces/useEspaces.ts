import { createContext, use } from 'react'
import { useTranslation } from 'react-i18next'
import { POUR_TOUS, useCollectionWhenReady } from '@/data'
import { estEspace, genreEspace } from '@/modules/compte/auth/espaces'
import type { Compte } from '@/shared/types'

/*
 * Les espaces d'une personne, vus par les cadres : ce que montre un espace
 * (nom, type, photo), ses notifications non lues, et le passage de l'un à l'autre.
 */

/** Passer dans un espace (null : l'espace personnel), puis ouvrir `vers` (sinon le tableau de bord de l'espace). */
export type Basculer = (cible: Compte | null, vers?: string) => Promise<void>

export const ContexteBascule = createContext<Basculer | null>(null)

/** Le passage d'un espace à l'autre (`BasculeEspaceProvider`). */
export function useBasculeEspace(): Basculer {
  const basculer = use(ContexteBascule)
  if (!basculer) throw new Error('useBasculeEspace hors de BasculeEspaceProvider')
  return basculer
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
    if (!estEspace(c)) return { nom: c.name, type: t('espaces.personnel'), photo: c.avatar, initiales: initialesDe(c.name), carree: false }
    const genre = genreEspace(c)
    if (genre === 'entreprise') {
      const e = entreprises.find((x) => x.id === c.entrepriseId)
      return { nom: e?.nom ?? c.name, type: t('compte.roleEntreprise'), photo: c.avatar || e?.logo || '', initiales: e?.sigle ? e.sigle.slice(0, 3).toUpperCase() : initialesDe(e?.nom ?? c.name), carree: true }
    }
    if (genre === 'consultant') {
      const x = experts.find((e) => e.id === c.consultantId)
      return { nom: x?.nom ?? c.name, type: t('compte.roleConsultant'), photo: c.avatar || x?.photo || '', initiales: initialesDe(x?.nom ?? c.name), carree: false }
    }
    const e = ecoles.find((x) => x.id === c.ecoleId)
    // Le nom du compte de l'école (« IPC Yaoundé »), comme dans l'en-tête du menu du canevas.
    return { nom: c.name, type: t('compte.roleEcole', { type: t(`schoolType.${e?.type ?? 'IPES'}`) }), photo: c.avatar || e?.vignette || e?.image || '', initiales: initialesDe(c.name), carree: true }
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
