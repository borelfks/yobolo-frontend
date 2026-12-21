import { BriefcaseBusiness, GraduationCap, Users, type LucideIcon } from 'lucide-react'
import type { ProfilAvis } from '@/shared/types'

/** Qui écrit l'avis d'un établissement, dans l'ordre des pastilles (maquette du 2026-12-21). */
export const PROFILS_AVIS: readonly ProfilAvis[] = ['etudiant', 'ancien', 'entreprise']

/** L'icône de chaque pastille. */
export const ICONES_PROFIL_AVIS: Record<ProfilAvis, LucideIcon> = { etudiant: GraduationCap, ancien: BriefcaseBusiness, entreprise: Users }
