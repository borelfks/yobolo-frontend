import { Link } from '@tanstack/react-router'
import { UserX } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '@/shared/blocs/Etats'
import { SkeletonCard, SkeletonPageHeader, SkeletonStats, SkeletonZone } from '@/shared/blocs/Squelettes'
import { Button } from '@/shared/shadcn/button'

/** Le squelette d'une fiche de compte : en-tête, chiffres, deux cartes. */
export function SqueletteFiche() {
  return (
    <SkeletonZone className="flex flex-col gap-4">
      <SkeletonPageHeader actions={1} />
      <SkeletonStats count={4} />
      <div className="grid gap-4 md:grid-cols-2">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </SkeletonZone>
  )
}

/** Un compte qui n'existe pas (ou plus : supprimé) : message et retour à la liste. */
export function CompteIntrouvable() {
  const { t } = useTranslation('admin-utilisateurs')
  return (
    <EmptyState
      icone={UserX}
      titre={t('introuvable.titre')}
      texte={t('introuvable.texte')}
      action={
        <Button asChild variant="secondary">
          <Link to="/admin/utilisateurs/{-$onglet}">{t('introuvable.retour')}</Link>
        </Button>
      }
    />
  )
}
