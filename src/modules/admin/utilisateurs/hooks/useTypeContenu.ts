import { useTranslation } from 'react-i18next'
import { cleTypeContenu } from '@/modules/admin/utilisateurs/utilisateursRegles'

/** Le libellé traduit d'un type de contenu venu des données (« Actualité », « Photo »…), ou le type tel quel s'il est inconnu. */
export function useTypeContenu() {
  const { t } = useTranslation('admin-utilisateurs')
  return (type: string) => {
    const cle = cleTypeContenu(type)
    return cle ? t(`typesContenu.${cle}`) : type
  }
}

/** « 10 photos · 2 vidéos », au singulier ou au pluriel selon le nombre. */
export function useTexteMedias() {
  const { t } = useTranslation('admin-utilisateurs')
  return (photos: number, videos: number) => `${t('fiche.photos', { count: photos })} · ${t('fiche.videos', { count: videos })}`
}

/** « 11 publiées · 1 brouillon » (sans la partie brouillon quand il n'y en a pas). */
export function useDetailPubliees() {
  const { t } = useTranslation('admin-utilisateurs')
  return (total: number, publiees: number) => [t('fiche.publiees', { count: publiees }), total > publiees ? t('fiche.brouillons', { count: total - publiees }) : ''].filter(Boolean).join(' · ')
}
