import { differenceInCalendarDays, parseISO } from 'date-fns'
import { BriefcaseBusiness, GraduationCap, Handshake, type LucideIcon } from 'lucide-react'
import type { TypeEmploi, DisponibiliteEmploi, FinancementApprentissage, ModeTravail, NiveauEtudes, NiveauLangue, Offre, ProfilPro, StatutEntreprise, StatutProfilPro, TailleEntreprise, TypeContrat, GenreProjet } from '@/shared/types'

/*
 * L'univers Emploi : les listes de choix (libellés : common, emploi.<liste>.<clé>)
 * et l'état d'une offre. Servent à l'inscription d'une entreprise, à son
 * espace et à l'administration.
 */

export const TAILLES_ENTREPRISE: readonly TailleEntreprise[] = ['1-10', '11-50', '51-200', '201-500', '500+']
export const FONCTIONS_ENTREPRISE = ['directeurGeneral', 'gerant', 'responsableRH', 'chargeRecrutement', 'assistant', 'autre'] as const
/** Les types d'offre, dans l'ordre des images du client : Emploi, Stage, Contrat d'apprentissage (plus de CDI, CDD, alternance ni freelance, demande du 2026-12-15). */
export const CONTRATS: readonly TypeContrat[] = ['Emploi', 'Stage', 'Apprentissage']
/**
 * Les actions de l'Emploi côté candidat, ouvertes ou non (demande du
 * 2026-12-24 : « pour le moment », grisées et non cliquables) : « Postuler à
 * cette offre », « Préparer mon profil », « Publier une offre », « Préparer
 * mon dossier », « Comprendre la vérification ». « Enregistrer l’offre » et
 * « Partager » restent actifs. Mettre `true` pour tout rouvrir. Rouvertes le
 * 2026-12-28 (« réactive les boutons de l'onglet Emploi »).
 */
export const EMPLOI_ACTIONS_ACTIVES = true
/** La photo d'un type d'offre (découpées des images du client) : en haut de la liste, et sur la page d'un stage ou d'un apprentissage. */
export const PHOTOS_TYPE_OFFRE: Record<TypeContrat, string> = {
  Emploi: '/images/maquette/emploi-hero.jpg',
  Stage: '/images/maquette/emploi-hero-stage.jpg',
  Apprentissage: '/images/maquette/emploi-hero-apprentissage.jpg',
}
/** L'icône d'un type d'offre (images du client) : une mallette, un mortier, une poignée de main. */
export const ICONE_CONTRAT: Record<TypeContrat, LucideIcon> = { Emploi: BriefcaseBusiness, Stage: GraduationCap, Apprentissage: Handshake }
/** Le contrat d'une offre « Emploi » (image du client : « Type de contrat / d’emploi »). */
export const TYPES_EMPLOI: readonly TypeEmploi[] = ['CDI', 'CDD']
/** Les types d'offre qui ont une durée (en mois) ; un emploi en CDD aussi (`aUneDuree`). */
export const CONTRATS_A_DUREE: readonly TypeContrat[] = ['Stage', 'Apprentissage']
/** Une offre a une durée : un stage, un apprentissage, un emploi en CDD. */
export const aUneDuree = (o: Pick<Offre, 'contrat' | 'typeEmploi'>) => CONTRATS_A_DUREE.includes(o.contrat) || (o.contrat === 'Emploi' && o.typeEmploi === 'CDD')
/** Un apprentissage : un métier appris dans l'entreprise, souvent payé par l'apprenti ; coût, places, début, ce qu'on apprend et obtient (demande du 2026-12-05). */
export const estApprentissage = (o: Pick<Offre, 'contrat'>) => o.contrat === 'Apprentissage'
export const FINANCEMENTS: readonly FinancementApprentissage[] = ['payant', 'gratuit']
/** Les langues d'une offre d'emploi : les deux langues officielles du Cameroun ; un apprentissage propose toutes celles de l'admin (langues nationales comprises), demande du 2026-12-05. */
export const LANGUES_OFFICIELLES = ['Français', 'Anglais']
export const MODES_TRAVAIL: readonly ModeTravail[] = ['site', 'hybride', 'teletravail']
export const NIVEAUX_ETUDES: readonly NiveauEtudes[] = ['aucun', 'bepc', 'bac', 'bac2', 'licence', 'master', 'doctorat']
export const DISPONIBILITES: readonly DisponibiliteEmploi[] = ['immediate', 'unMois', 'troisMois', 'enPoste']
/** Les expériences pratiques ou les projets d'un profil (une ligne d'avant la séparation, sans genre, est un projet). */
export const projetsDe = (p: Pick<ProfilPro, 'projets'>, genre: GenreProjet) => (p.projets ?? []).filter((x) => (x.genre ?? 'projet') === genre)

export const NIVEAUX_LANGUE: readonly NiveauLangue[] = ['debutant', 'intermediaire', 'courant', 'maternelle']

/** Une offre se termine « bientôt » dans les 7 jours qui précèdent sa date limite. */
const JOURS_BIENTOT = 7

/** L'état d'une offre : en ligne, se termine bientôt, fermée (par l'entreprise ou passée sa date limite, jour compris ouvert). */
export type EtatOffre = 'enLigne' | 'bientot' | 'fermee'
export function etatOffre(o: Pick<Offre, 'fermee' | 'dateLimite'>, aujourdhui: Date): EtatOffre {
  if (o.fermee) return 'fermee'
  const jours = differenceInCalendarDays(parseISO(o.dateLimite), aujourdhui)
  if (jours < 0) return 'fermee'
  return jours <= JOURS_BIENTOT ? 'bientot' : 'enLigne'
}

/** Les jours qui restent avant la date limite (0 : c'est aujourd'hui). */
export const joursRestants = (o: Pick<Offre, 'dateLimite'>, aujourdhui: Date) => differenceInCalendarDays(parseISO(o.dateLimite), aujourdhui)

/** La couleur du badge d'un état ou d'un statut. */
export const TON_ETAT_OFFRE = { enLigne: 'green', bientot: 'amber', fermee: 'gray' } as const satisfies Record<EtatOffre, string>
export const TON_ENTREPRISE = { 'En attente': 'amber', Validée: 'green', Refusée: 'red' } as const satisfies Record<StatutEntreprise, string>
/** La clé de traduction d'un statut d'entreprise (common, emploi.statuts.<clé>). */
export const CLE_STATUT_ENTREPRISE = { 'En attente': 'enAttente', Validée: 'validee', Refusée: 'refusee' } as const satisfies Record<StatutEntreprise, string>

/** La couleur du badge d'un profil professionnel, et la clé de son libellé (common, emploi.profilPro.<clé>). */
export const TON_PROFIL_PRO = { 'En attente': 'amber', Validé: 'green', Refusé: 'red' } as const satisfies Record<StatutProfilPro, string>
export const CLE_STATUT_PROFIL_PRO = { 'En attente': 'enAttente', Validé: 'valide', Refusé: 'refuse' } as const satisfies Record<StatutProfilPro, string>

/** Un profil professionnel est vérifié (mention « Profil vérifié ») quand YIBOLO l'a validé. */
export const profilVerifie = (p?: Pick<ProfilPro, 'statut'>) => p?.statut === 'Validé'

/** Ce qui manque à un profil pour être envoyé à YIBOLO : le poste, le niveau, l'expérience et le CV. */
export const profilComplet = (p?: ProfilPro) => !!p && p.metiers.some((m) => m.trim()) && p.domaines.length > 0 && !!p.niveau && !!p.cvFichierId

/** Les métiers recherchés d'un profil, à la suite (« Comptable, Contrôleur de gestion »). */
export const postesRecherches = (p?: Pick<ProfilPro, 'metiers'>) => (p?.metiers ?? []).join(', ')

const normaliser = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/**
 * Le profil d'une personne et une offre (dossier d'une candidature) : poste
 * (un des métiers recherchés dans l'intitulé), domaine (un de ceux de l'offre
 * parmi les siens), ville, compétences (toutes celles du profil). Le profil
 * recherché d'une offre est écrit en points libres (2026-12-24) : plus de
 * niveau, d'expérience ni de langues à comparer. Calculé, jamais enregistré.
 */
export function correspondance(o: Offre, p: ProfilPro) {
  const titre = normaliser(o.titre)
  const poste = p.metiers.find((m) => normaliser(m) && (titre.includes(normaliser(m)) || normaliser(m).includes(titre)))
  // Une compétence demandée par l'offre (« Excel ») peut figurer parmi les outils maîtrisés.
  const competences = [...p.competences, ...(p.outils ?? [])].map(normaliser)
  const manquantes = o.competences.filter((c) => !competences.includes(normaliser(c)))
  return {
    poste,
    domaine: p.domaines.some((d) => o.domaines.includes(d)),
    ville: o.mode === 'teletravail' || p.villes.some((v) => normaliser(v) === normaliser(o.ville)),
    competences: { trouvees: o.competences.length - manquantes.length, total: o.competences.length, manquantes },
  }
}

/** Une pièce qu'une offre demande au candidat. */
export type PieceDemandee = 'cv' | 'lettre' | 'diplomes'
/** Les pièces demandées par une offre, dans l'ordre : le CV toujours (facultatif pour un apprentissage, `cvFacultatif`), puis la lettre de motivation et les diplômes / certifications si l'entreprise les demande. */
export const piecesDemandees = (o: Pick<Offre, 'lettre' | 'diplomes'>): PieceDemandee[] => ['cv', ...(o.lettre ? (['lettre'] as const) : []), ...(o.diplomes ? (['diplomes'] as const) : [])]

/** Le CV d'une candidature à un apprentissage est facultatif : un apprenti n'en a souvent pas. */
export const cvFacultatif = (o: Pick<Offre, 'contrat'>) => estApprentissage(o)


/**
 * Une information du profil professionnel montrée aux entreprises (Mon profil
 * › Confidentialité et visibilité, 2026-12-28) : photo, poste ciblé,
 * compétences, formation, expérience ; montrée tant que la personne ne l'a pas décochée.
 */
export const montreAuxEntreprises = (p: Pick<ProfilPro, 'visibilite'>, cle: keyof ProfilPro['visibilite']) => p.visibilite[cle] !== false
