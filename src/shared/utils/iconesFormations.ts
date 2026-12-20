import {
  BookOpen,
  Briefcase,
  Calculator,
  ConciergeBell,
  Award,
  Dna,
  FileBadge,
  FileCheck,
  Droplets,
  Dumbbell,
  FlaskConical,
  Flame,
  Fuel,
  GraduationCap,
  HardHat,
  Languages,
  Laptop,
  Layers,
  Leaf,
  Megaphone,
  Monitor,
  Network,
  Palette,
  Scale,
  Settings,
  ShoppingBag,
  Sparkles,
  Sprout,
  Stethoscope,
  TrendingUp,
  Users,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import type { CleCouleurIcone, CleIconeFormation } from '@/shared/types'

/** L'icône d'une filière, d'un domaine ou d'un diplôme, et la teinte de sa pastille (maquette, images « Filières » et « Diplômes des IPES »). */
export type IconeFormation = { icone: LucideIcon; pastille: string }

/** Les couleurs que l'admin peut donner à une icône : la pastille (fond pâle, icône foncée de la même teinte). */
export const COULEURS_ICONES: Record<CleCouleurIcone, string> = {
  bleu: 'bg-primary-tint text-primary',
  violet: 'bg-tone-violet-soft text-tone-violet',
  turquoise: 'bg-tone-teal-soft text-tone-teal',
  orange: 'bg-tone-orange-soft text-tone-orange',
  vert: 'bg-success-soft text-success',
  rose: 'bg-tone-pink-soft text-tone-pink',
  ambre: 'bg-warning-soft text-warning-strong',
  gris: 'bg-secondary text-foreground-soft',
}
export const CLES_COULEURS_ICONES = Object.keys(COULEURS_ICONES) as CleCouleurIcone[]

/**
 * Les icônes que l'équipe YIBOLO peut donner à un élément de la nomenclature
 * des formations ou à un diplôme (Référentiels), avec leur couleur proposée.
 * Le site et l'admin lisent la même liste.
 */
export const ICONES_FORMATIONS: Record<CleIconeFormation, { icone: LucideIcon; couleur: CleCouleurIcone }> = {
  gestion: { icone: Briefcase, couleur: 'bleu' },
  comptabilite: { icone: Calculator, couleur: 'bleu' },
  commerce: { icone: ShoppingBag, couleur: 'orange' },
  economie: { icone: TrendingUp, couleur: 'vert' },
  rh: { icone: Users, couleur: 'violet' },
  droit: { icone: Scale, couleur: 'bleu' },
  communication: { icone: Megaphone, couleur: 'violet' },
  informatique: { icone: Laptop, couleur: 'violet' },
  reseaux: { icone: Network, couleur: 'bleu' },
  bureautique: { icone: Monitor, couleur: 'bleu' },
  sante: { icone: Stethoscope, couleur: 'turquoise' },
  biologie: { icone: Dna, couleur: 'turquoise' },
  chimie: { icone: FlaskConical, couleur: 'violet' },
  hotellerie: { icone: ConciergeBell, couleur: 'bleu' },
  btp: { icone: HardHat, couleur: 'orange' },
  electricite: { icone: Zap, couleur: 'ambre' },
  mecanique: { icone: Wrench, couleur: 'turquoise' },
  thermique: { icone: Flame, couleur: 'orange' },
  petrole: { icone: Fuel, couleur: 'ambre' },
  genie: { icone: Settings, couleur: 'orange' },
  agriculture: { icone: Sprout, couleur: 'vert' },
  environnement: { icone: Leaf, couleur: 'vert' },
  eau: { icone: Droplets, couleur: 'turquoise' },
  arts: { icone: Palette, couleur: 'rose' },
  beaute: { icone: Sparkles, couleur: 'rose' },
  sport: { icone: Dumbbell, couleur: 'orange' },
  education: { icone: GraduationCap, couleur: 'bleu' },
  soutien: { icone: BookOpen, couleur: 'vert' },
  langues: { icone: Languages, couleur: 'rose' },
  diplome: { icone: FileBadge, couleur: 'violet' },
  distinction: { icone: Award, couleur: 'vert' },
  certificat: { icone: FileCheck, couleur: 'turquoise' },
  general: { icone: Layers, couleur: 'gris' },
}

/** L'icône et sa pastille, dans la couleur choisie (sinon celle de l'icône). */
export function apparenceIcone(cle: CleIconeFormation, couleur?: CleCouleurIcone): IconeFormation {
  const { icone, couleur: parDefaut } = ICONES_FORMATIONS[cle] ?? ICONES_FORMATIONS.general
  return { icone, pastille: COULEURS_ICONES[couleur ?? parDefaut] }
}

/** Les clés, dans l'ordre du choix de l'admin. */
export const CLES_ICONES_FORMATIONS = Object.keys(ICONES_FORMATIONS) as CleIconeFormation[]

/**
 * Quand l'équipe n'a pas choisi d'icône : un mot du nom (sans accents, en
 * minuscules) la donne, de la règle la plus précise à la plus large.
 */
const REGLES: { motif: RegExp; cle: CleIconeFormation }[] = [
  { motif: /anglais|francais|allemand|chinois|espagnol|arabe|italien|portugais|langue/, cle: 'langues' },
  { motif: /technologies? de l.information/, cle: 'informatique' },
  { motif: /biologi/, cle: 'biologie' },
  { motif: /sante|medic|infirm|pharma|laboratoire|sage-femme/, cle: 'sante' },
  { motif: /reseau|telecom/, cle: 'reseaux' },
  { motif: /communication|journalisme|media/, cle: 'communication' },
  { motif: /bureautique/, cle: 'bureautique' },
  { motif: /informat|numerique|logiciel|data|cyber|digital/, cle: 'informatique' },
  { motif: /\beau\b/, cle: 'eau' },
  { motif: /environnement|ecologi/, cle: 'environnement' },
  { motif: /comptab|financ|banque|fiscal/, cle: 'comptabilite' },
  { motif: /commerce|vente|marketing/, cle: 'commerce' },
  { motif: /econom|entrepreneur/, cle: 'economie' },
  { motif: /hotel|touris|restaura|cuisine|hebergement/, cle: 'hotellerie' },
  { motif: /sport|physique/, cle: 'sport' },
  { motif: /droit|juridique|sciences sociales/, cle: 'droit' },
  { motif: /ressources humaines|\brh\b/, cle: 'rh' },
  { motif: /gestion|management|administration|logistique/, cle: 'gestion' },
  { motif: /civil|batiment|travaux|btp|maconnerie/, cle: 'btp' },
  { motif: /electri|energie|froid|climatisation/, cle: 'electricite' },
  { motif: /chimi|procede/, cle: 'chimie' },
  { motif: /petrol|geolog|mine/, cle: 'petrole' },
  { motif: /thermi/, cle: 'thermique' },
  { motif: /mecani|automobile|productique|soudure|plomberie/, cle: 'mecanique' },
  { motif: /genie|techni|industri/, cle: 'genie' },
  { motif: /agri|elevage|agro|aquacult|peche|halieut|piscicult/, cle: 'agriculture' },
  { motif: /beaute|esthetique|coiffure/, cle: 'beaute' },
  { motif: /\barts?\b|mode|culture|musique|couture/, cle: 'arts' },
  { motif: /education|enseignement|pedagog/, cle: 'education' },
  { motif: /soutien|scolaire/, cle: 'soutien' },
]

/** Un nom sans accents, en minuscules. */
export function nomSimple(texte: string) {
  return texte.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}

/** Une icône et sa couleur, proposées d'avance à l'admin et utilisées tant qu'il n'en a pas choisi. */
export type Suggestion = { icone: CleIconeFormation; couleur: CleCouleurIcone }

/** Ce que le nom d'une filière (ou de son domaine) suggère. */
export function suggestionFormation(...noms: (string | undefined)[]): Suggestion {
  const icone = iconeSuggeree(...noms)
  return { icone, couleur: ICONES_FORMATIONS[icone].couleur }
}

/** Ce que le nom d'un diplôme suggère (maquette, « Diplômes des IPES » : BTS, Licence, Master, Ingénieur, Certificat, Doctorat). */
export function suggestionDiplome(nom: string): Suggestion {
  const texte = nomSimple(nom)
  if (/doctorat|phd/.test(texte)) return { icone: 'education', couleur: 'violet' }
  if (/\bbts\b|\bdut\b|\bhnd\b|brevet/.test(texte)) return { icone: 'education', couleur: 'bleu' }
  if (/licence|bachelor/.test(texte)) return { icone: 'diplome', couleur: 'violet' }
  if (/master|\bmba\b/.test(texte)) return { icone: 'distinction', couleur: 'vert' }
  if (/ingenieur/.test(texte)) return { icone: 'btp', couleur: 'orange' }
  if (/certific|attestation|\bcqp\b|\bdqp\b|\bcap\b|\bbep\b|cecrl/.test(texte)) return { icone: 'certificat', couleur: 'turquoise' }
  return { icone: 'diplome', couleur: 'bleu' }
}

/** L'icône que le nom suggère (sinon « general »). */
function iconeSuggeree(...noms: (string | undefined)[]): CleIconeFormation {
  for (const nom of noms) {
    if (!nom) continue
    const texte = nomSimple(nom)
    const regle = REGLES.find((r) => r.motif.test(texte))
    if (regle) return regle.cle
  }
  return 'general'
}
