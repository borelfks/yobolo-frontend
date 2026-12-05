import { BarChart3, CalendarPlus, ImagePlus, Megaphone, MessageCircle, Pencil, Plus, Tags, type LucideIcon } from 'lucide-react'
import type { Etablissement } from '@/shared/types'

/** Les étapes du profil, dans l'ordre du tableau de bord (établissement, puis auto-école). */
export const ETAPES_PROFIL = ['profile', 'trainings', 'info', 'gallery', 'optimisation'] as const
export const ETAPES_AUTO_ECOLE = ['profile', 'permis', 'planning', 'gallery', 'optimisation'] as const
export type EtapeProfil = (typeof ETAPES_PROFIL)[number] | (typeof ETAPES_AUTO_ECOLE)[number]

/** Les informations à gérer du tableau de bord (établissement, puis auto-école). */
export const INFOS_A_GERER = ['presentation', 'admission', 'calendar', 'careers', 'contact'] as const
export const INFOS_AUTO_ECOLE = ['description', 'tarifs', 'planning', 'agrement', 'contact'] as const
export type InfoAGerer = (typeof INFOS_A_GERER)[number] | (typeof INFOS_AUTO_ECOLE)[number]

/** L'état du profil : les étapes et les informations dans leur ordre, faites ou non. */
export type EtatProfil = {
  ordreEtapes: readonly EtapeProfil[]
  etapes: Partial<Record<EtapeProfil, boolean>>
  ordreInfos: readonly InfoAGerer[]
  infos: Partial<Record<InfoAGerer, boolean>>
  completude: number
  restantes: number
  prochaine?: EtapeProfil
}

type Contenu = { ecole: Etablissement; medias: number; documents: number; faq: number; /** Un centre linguistique : ses cours n'ont pas de débouchés. */ centre?: boolean }

const rempli = (x?: string) => !!x && x.trim() !== ''

/**
 * Ce que l'établissement a réellement rempli (décision du 2026-11-25 : pas
 * de fausses données) : chaque étape du profil et chaque information à gérer
 * est faite ou non selon sa fiche, ses formations, ses contenus et ses photos.
 */
export function etatDuProfil({ ecole, medias, documents, faq, centre = false }: Contenu): EtatProfil {
  const contact = contactRempli(ecole)
  const etapes: Record<(typeof ETAPES_PROFIL)[number], boolean> = {
    profile: rempli(ecole.description) && contact,
    trainings: ecole.formations > 0,
    info: documents + faq > 0,
    gallery: medias > 0,
    optimisation: rempli(ecole.logo) && (rempli(ecole.couverture) || rempli(ecole.photoFiche)),
  }
  const infos: Record<(typeof INFOS_A_GERER)[number], boolean> = {
    presentation: rempli(ecole.description),
    admission: faq > 0,
    calendar: rempli(ecole.rentree) || documents > 0,
    careers: ecole.formations > 0,
    contact,
  }
  return etat(ETAPES_PROFIL, etapes, centre ? INFOS_A_GERER.filter((i) => i !== 'careers') : INFOS_A_GERER, infos)
}

/**
 * Le même état pour une auto-école : sa présentation, ses permis et leurs
 * prix, son planning (sessions à venir), sa galerie, son agrément.
 */
export function etatAutoEcole({ ecole, medias, sessionsAVenir, agreee }: { ecole: Etablissement; medias: number; sessionsAVenir: number; agreee: boolean }): EtatProfil {
  const contact = contactRempli(ecole)
  const permis = ecole.permis ?? []
  const tarifs = permis.length > 0 && permis.every((c) => (ecole.tarifs?.[c] ?? 0) > 0)
  const etapes: Record<(typeof ETAPES_AUTO_ECOLE)[number], boolean> = {
    profile: rempli(ecole.description) && contact,
    permis: tarifs,
    planning: sessionsAVenir > 0,
    gallery: medias > 0,
    optimisation: rempli(ecole.logo) && (rempli(ecole.couverture) || rempli(ecole.photoFiche)),
  }
  const infos: Record<(typeof INFOS_AUTO_ECOLE)[number], boolean> = {
    description: rempli(ecole.description),
    tarifs,
    planning: sessionsAVenir > 0,
    agrement: agreee,
    contact,
  }
  return etat(ETAPES_AUTO_ECOLE, etapes, INFOS_AUTO_ECOLE, infos)
}

function contactRempli(ecole: Etablissement) {
  return rempli(ecole.telephone) && rempli(ecole.email) && (rempli(ecole.adresse) || rempli(ecole.quartier))
}

function etat<E extends EtapeProfil, I extends InfoAGerer>(ordreEtapes: readonly E[], etapes: Record<E, boolean>, ordreInfos: readonly I[], infos: Record<I, boolean>): EtatProfil {
  const faites = ordreEtapes.filter((e) => etapes[e]).length
  const prochaine = ordreEtapes.find((e) => !etapes[e])
  return { ordreEtapes, etapes, ordreInfos, infos, completude: Math.round((faites / ordreEtapes.length) * 100), restantes: ordreEtapes.length - faites, prochaine }
}

/** Les actions rapides du tableau de bord et leur icône. */
export const ICONES_RAPIDES = { creer: Plus, creerCours: Plus, session: CalendarPlus, tarifs: Tags, medias: ImagePlus, avis: MessageCircle, infos: Pencil, actu: Megaphone, stats: BarChart3 } satisfies Record<string, LucideIcon>
export type ActionRapide = keyof typeof ICONES_RAPIDES
