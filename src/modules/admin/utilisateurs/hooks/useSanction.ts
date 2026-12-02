import { useTranslation } from 'react-i18next'
import type { EntreeHistorique, StatutDeCompte } from '@/shared/types'
import type { EvenementHistorique } from '@/modules/admin/utilisateurs/components/Blocs'
import { estDuree, estMotif } from '@/modules/admin/utilisateurs/utilisateursRegles'
import { formaterDate } from '@/shared/utils/dates'

/**
 * La sanction d'un compte (ligne de `statutsComptes`), dite dans la langue
 * choisie : la ligne « Sanctions » des informations et l'événement « Compte
 * suspendu » en tête de l'historique.
 */
export function useSanction() {
  const { t } = useTranslation('admin-utilisateurs')
  const date = (le?: string) => (le ? formaterDate(le, 'abregee') : '')
  const duree = (s: StatutDeCompte) => (estDuree(s.duree) ? t(`duree.${s.duree}`) : '')
  const motif = (s: StatutDeCompte) => (estMotif(s.motif) ? t(`motifs.${s.motif}`) : (s.motif ?? ''))

  return {
    /** « Aucune » ou « Suspendu le 27 nov. 2026 · 30 jours · motif ». */
    texte: (s?: StatutDeCompte) => (s ? [t('sanction.suspendu', { date: date(s.le) }), duree(s), motif(s)].filter(Boolean).join(' · ') : t('sanction.aucune')),

    /** L'historique du compte : la suspension en cours d'abord, puis les entrées de `historiques`. */
    historique: (s: StatutDeCompte | undefined, entrees: EntreeHistorique[], suite: EvenementHistorique[] = []): EvenementHistorique[] => [
      ...(s
        ? [
            {
              id: 'suspension',
              icone: 'alerte',
              titre: estDuree(s.duree) ? t(`historique.suspenduPour.${s.duree}`) : t('historique.suspendu'),
              detail: [date(s.le), s.par ? t('historique.par', { qui: s.par }) : '', motif(s)].filter(Boolean).join(' · '),
            },
          ]
        : []),
      ...entrees.map((e) => ({ id: e.id, icone: e.icone, titre: e.texte, detail: e.detail })),
      ...suite,
    ],
  }
}
