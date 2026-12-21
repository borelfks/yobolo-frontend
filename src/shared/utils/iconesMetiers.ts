import { Award, Briefcase, Building2, Calculator, ChartColumn, ClipboardCheck, Coins, Handshake, Landmark, Network, ShoppingCart, UserRound, Users, type LucideIcon } from 'lucide-react'
import { nomSimple, ICONES_FORMATIONS, suggestionFormation } from '@/shared/utils/iconesFormations'

/**
 * L'icône d'un métier, d'un secteur ou d'un poste (onglet « Débouchés » d'une
 * formation, maquette du 2026-12-21) : un mot du nom la donne, de la règle la
 * plus précise à la plus large ; sinon celle de la filière que le nom suggère,
 * sinon une mallette. Les débouchés sont saisis librement par l'école : rien à
 * choisir de plus.
 */
const REGLES: { motif: RegExp; icone: LucideIcon }[] = [
  { motif: /responsable|directeur|directrice|\braf\b|\bdaf\b|manager|chef de projet/, icone: Award },
  { motif: /chef|superviseur|coordinat/, icone: UserRound },
  { motif: /controle|audit|controleur/, icone: ClipboardCheck },
  { motif: /tresor|caisse|financ/, icone: Coins },
  { motif: /banque|assurance|microfinance/, icone: Landmark },
  { motif: /cabinet|expertise|conseil/, icone: Handshake },
  { motif: /collaborat|equipe|ressources humaines/, icone: Users },
  { motif: /commerce|distribution|vente|boutique/, icone: ShoppingCart },
  { motif: /entreprise|industrie|societe|administration|public/, icone: Building2 },
  { motif: /comptab/, icone: Calculator },
  { motif: /assistant|gestion|analyste/, icone: ChartColumn },
  { motif: /reseau|telecom/, icone: Network },
]

export function iconeMetier(nom: string): LucideIcon {
  const texte = nomSimple(nom)
  const regle = REGLES.find((r) => r.motif.test(texte))
  if (regle) return regle.icone
  const suggestion = suggestionFormation(nom).icone
  return suggestion === 'general' ? Briefcase : ICONES_FORMATIONS[suggestion].icone
}

/** Les teintes, l'une après l'autre (métiers, étapes de carrière) : la pastille de l'icône, sa couleur seule, le fond d'une étape et son trait. */
export const TEINTES_DEBOUCHES = [
  { pastille: 'bg-primary-tint text-primary', texte: 'text-primary', fond: 'bg-primary-wash', trait: 'bg-primary' },
  { pastille: 'bg-tone-orange-soft text-tone-orange', texte: 'text-tone-orange', fond: 'bg-tone-orange-soft', trait: 'bg-tone-orange' },
  { pastille: 'bg-warning-soft text-warning-strong', texte: 'text-warning-strong', fond: 'bg-warning-soft', trait: 'bg-warning-bright' },
  { pastille: 'bg-tone-violet-soft text-tone-violet', texte: 'text-tone-violet', fond: 'bg-tone-violet-soft', trait: 'bg-tone-violet' },
  { pastille: 'bg-success-soft text-success', texte: 'text-success', fond: 'bg-success-soft', trait: 'bg-success' },
  { pastille: 'bg-tone-teal-soft text-tone-teal', texte: 'text-tone-teal', fond: 'bg-tone-teal-soft', trait: 'bg-tone-teal' },
] as const

/** La teinte du rang `i` (elles reviennent dans le même ordre). */
export const teinteDebouche = (i: number) => TEINTES_DEBOUCHES[i % TEINTES_DEBOUCHES.length]!
