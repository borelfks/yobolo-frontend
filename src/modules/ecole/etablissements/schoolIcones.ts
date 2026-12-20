import { BookOpen, Briefcase, Calculator, ConciergeBell, HardHat, Languages, Laptop, Layers, Megaphone, Monitor, Network, Palette, Scale, Settings, ShoppingBag, Sparkles, Sprout, Stethoscope, Users, Wrench, Zap, type LucideIcon } from 'lucide-react'

/** L'icône d'une filière ou d'un domaine, et la teinte de sa pastille (maquette, image « Filières des IPES »). */
export type IconeFiliere = { icone: LucideIcon; pastille: string }

const BLEU = 'bg-primary-tint text-primary'
const VIOLET = 'bg-tone-violet-soft text-tone-violet'
const TURQUOISE = 'bg-tone-teal-soft text-tone-teal'
const ORANGE = 'bg-tone-orange-soft text-tone-orange'
const VERT = 'bg-success-soft text-success'
const ROSE = 'bg-tone-pink-soft text-tone-pink'
const AMBRE = 'bg-warning-soft text-warning-strong'

/**
 * Les règles, de la plus précise à la plus large : un mot du nom (sans
 * accents, en minuscules) donne l'icône. Configuration de l'affichage : les
 * filières et les domaines restent ceux des données.
 */
const REGLES: { motif: RegExp; icone: LucideIcon; pastille: string }[] = [
  { motif: /anglais|francais|allemand|chinois|espagnol|arabe|italien|portugais|langue/, icone: Languages, pastille: ROSE },
  { motif: /sante|medic|infirm|pharma|laboratoire|sage-femme/, icone: Stethoscope, pastille: TURQUOISE },
  { motif: /reseau|telecom/, icone: Network, pastille: BLEU },
  { motif: /communication|journalisme|media/, icone: Megaphone, pastille: VIOLET },
  { motif: /bureautique/, icone: Monitor, pastille: BLEU },
  { motif: /informat|numerique|logiciel|data|cyber|digital/, icone: Laptop, pastille: VIOLET },
  { motif: /comptab|financ|banque|fiscal/, icone: Calculator, pastille: BLEU },
  { motif: /commerce|vente|marketing/, icone: ShoppingBag, pastille: ORANGE },
  { motif: /droit|juridique|sciences sociales/, icone: Scale, pastille: BLEU },
  { motif: /ressources humaines|\brh\b/, icone: Users, pastille: VIOLET },
  { motif: /gestion|management|administration|logistique/, icone: Briefcase, pastille: BLEU },
  { motif: /hotel|touris|restaura|cuisine|hebergement/, icone: ConciergeBell, pastille: BLEU },
  { motif: /civil|batiment|travaux|btp|maconnerie/, icone: HardHat, pastille: ORANGE },
  { motif: /electri|energie|froid|climatisation/, icone: Zap, pastille: AMBRE },
  { motif: /mecani|automobile|productique|soudure|plomberie/, icone: Wrench, pastille: TURQUOISE },
  { motif: /genie|technique/, icone: Settings, pastille: ORANGE },
  { motif: /agri|elevage|agro/, icone: Sprout, pastille: VERT },
  { motif: /beaute|esthetique|coiffure/, icone: Sparkles, pastille: ROSE },
  { motif: /\barts?\b|mode|culture|musique|couture/, icone: Palette, pastille: ROSE },
  { motif: /soutien|scolaire/, icone: BookOpen, pastille: VERT },
]

const PAR_DEFAUT: IconeFiliere = { icone: Layers, pastille: 'bg-secondary text-foreground-soft' }

/** Un nom sans accents, en minuscules. */
function simple(texte: string) {
  return texte.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

/**
 * L'icône d'une filière (ou d'un domaine) : d'après son nom, sinon d'après les
 * noms suivants (son domaine), sinon une icône neutre.
 */
export function iconeFiliere(...noms: (string | undefined)[]): IconeFiliere {
  for (const nom of noms) {
    if (!nom) continue
    const texte = simple(nom)
    const regle = REGLES.find((r) => r.motif.test(texte))
    if (regle) return { icone: regle.icone, pastille: regle.pastille }
  }
  return PAR_DEFAUT
}
