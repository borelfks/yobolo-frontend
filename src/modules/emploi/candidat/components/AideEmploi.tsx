import { BriefcaseBusiness, Sparkles, SquareArrowOutUpRight, UserRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useProfilPro } from '@/data/hooks'
import { genreEspace } from '@/modules/compte/auth/espaces'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { Carte, TitreCarte } from '@/shared/blocs/Fiche'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { ROUTES } from '@/shared/utils/routes'

/**
 * « Aide YIBOLO », à droite de la liste des offres (image du client,
 * 2026-12-24) : le profil professionnel, que YIBOLO compare à chaque offre
 * (« Votre profil et cette offre » de la fiche), « Préparer mon profil » (ou
 * « Voir mon profil » une fois validé) ; puis « Vous recrutez ? Publier une
 * offre » : l'espace entreprise de la personne, sinon sa création.
 */
export function AideEmploi() {
  const { t } = useTranslation('candidat', { keyPrefix: 'liste.aideYibolo' })
  const { account, espaces } = useSession()
  const profil = useProfilPro(account?.id)
  const entreprise = espaces.some((e) => genreEspace(e) === 'entreprise')
  return (
    <Carte as="div" className="gap-4 border-success-line bg-success-wash">
      <div className="flex flex-col gap-2">
        <TitreCarte className="flex items-center gap-2 text-xl font-extrabold">
          <Sparkles className="size-6 shrink-0 text-success" aria-hidden />
          {t('titre')}
        </TitreCarte>
        <p className="text-sm text-foreground-soft">{t('texte')}</p>
      </div>
      <Button asChild className="w-full">
        <Lien to={ROUTES.profilPro()}>
          <UserRound className="size-[18px]" aria-hidden />
          {profil?.statut === 'Validé' ? t('voir') : t('preparer')}
        </Lien>
      </Button>
      <div className="flex items-start gap-3 border-t border-success-line pt-4">
        <BriefcaseBusiness className="mt-0.5 size-6 shrink-0 text-foreground-soft" aria-hidden />
        <p className="flex flex-col text-sm">
          <b className="font-bold text-foreground">{t('recrutez')}</b>
          <Lien to={entreprise ? ROUTES.entreprise.nouvelleOffre : ROUTES.creerEspace('entreprise')} className="inline-flex items-center gap-1.5 font-semibold text-primary underline">
            {t('publier')}
            <SquareArrowOutUpRight className="size-4" aria-hidden />
          </Lien>
        </p>
      </div>
    </Carte>
  )
}
