import type { ReactNode } from 'react'
import { ChevronRight, FileText, Heart, UserRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useCandidaturesCompte, useProfilPro } from '@/data/hooks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { Carte, TitreCarte } from '@/modules/ecole/etablissements/components/Bases'
import { useFavorites } from '@/shared/hooks/useFavorites'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { ROUTES } from '@/shared/utils/routes'

/** L'état du profil professionnel, dans un badge de sa couleur. */
const ETATS = {
  'Validé': { cle: 'valide', ton: 'green' },
  'En attente': { cle: 'attente', ton: 'amber' },
  'Refusé': { cle: 'refuse', ton: 'red' },
} as const

/**
 * « Mon espace emploi », à droite de la liste des offres (personne,
 * consultant) : le profil professionnel et son état (personne seulement), les
 * candidatures et les offres gardées avec leur nombre ; tant que le profil
 * d'une personne n'est pas validé, un encadré qui invite à le compléter.
 */
export function EspaceEmploi() {
  const { t } = useTranslation('candidat')
  const { account } = useSession()
  const profil = useProfilPro(account?.id)
  const candidatures = useCandidaturesCompte(account?.id).length
  const favoris = useFavorites().favorites.filter((f) => f.kind === 'offre').length
  const etat = profil?.statut ? ETATS[profil.statut] : undefined
  // Un consultant n'a pas de profil professionnel (demande du 2026-12-08).
  const personne = account?.role === 'utilisateur'
  return (
    <>
      <Carte as="div" className="gap-1 p-3 sm:p-3">
        <TitreCarte className="px-2 pt-1 pb-2">{t('espace.titre')}</TitreCarte>
        <nav aria-label={t('espace.titre')} className="flex flex-col">
          {personne && (
            <LigneEspace to={ROUTES.profilPro()} icone={<UserRound />} libelle={t('espace.profil')}>
              <Badge variant={etat?.ton ?? 'gray'}>{t(`espace.etats.${etat?.cle ?? 'vide'}`)}</Badge>
            </LigneEspace>
          )}
          <LigneEspace to={ROUTES.candidatures} icone={<FileText />} libelle={t('espace.candidatures')}>
            {candidatures > 0 && <Badge variant="blue">{candidatures}</Badge>}
          </LigneEspace>
          <LigneEspace to={`${ROUTES.favorites}?type=offres`} icone={<Heart />} libelle={t('espace.favoris')}>
            {favoris > 0 && <Badge variant="blue">{favoris}</Badge>}
          </LigneEspace>
        </nav>
      </Carte>
      {personne && profil?.statut !== 'Validé' && (
        <Carte as="div" className="gap-2 bg-primary-soft sm:border-primary-tint">
          <TitreCarte niveau={3} className="text-primary-strong">
            {t('espace.conseilTitre')}
          </TitreCarte>
          <p className="text-sm text-primary-strong">{t('espace.conseilTexte')}</p>
          <Button asChild size="md" className="mt-1 self-start">
            <Lien to={ROUTES.profilPro()}>{t('espace.completer')}</Lien>
          </Button>
        </Carte>
      )}
    </>
  )
}

/** Une ligne de « Mon espace emploi » : icône, libellé, ce qu'il faut savoir (badge), flèche. */
function LigneEspace({ to, icone, libelle, children }: { to: string; icone: ReactNode; libelle: string; children?: ReactNode }) {
  return (
    <Lien to={to} className="flex min-h-11 items-center gap-3 rounded-md px-2 py-2 text-sm font-semibold text-foreground no-underline hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
      <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-tint text-primary [&>svg]:size-4">
        {icone}
      </span>
      <span className="min-w-0 flex-1">{libelle}</span>
      {children}
      <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
    </Lien>
  )
}
