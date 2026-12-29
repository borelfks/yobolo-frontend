import { BriefcaseBusiness, Sparkles, SquareArrowOutUpRight, UserRound } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useProfilPro } from '@/data/hooks'
import { genreEspace } from '@/modules/compte/auth/espaces'
import { FenetrePublierOffre } from '@/modules/emploi/candidat/components/FenetrePublierOffre'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { CarteVerte } from '@/shared/blocs/RubriquesPliables'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { EMPLOI_ACTIONS_ACTIVES } from '@/shared/utils/emploi'
import { ROUTES } from '@/shared/utils/routes'

/** Un lien d'action de l'Emploi, grisé et non cliquable tant que `EMPLOI_ACTIONS_ACTIVES` est faux. */
function LienAction({ to, className, children }: { to: string; className: string; children: ReactNode }) {
  if (EMPLOI_ACTIONS_ACTIVES) return <Lien to={to} className={className}>{children}</Lien>
  return (
    <span aria-disabled="true" className={cn(className, 'cursor-not-allowed text-muted-foreground no-underline')}>
      {children}
    </span>
  )
}

/**
 * « Aide YIBOLO », à droite de la liste des offres (image du client,
 * 2026-12-24) : le profil professionnel, que YIBOLO compare à chaque offre
 * (« Votre profil et cette offre » de la fiche), « Préparer mon profil » (la
 * page « Préparez votre profil candidat » ; « Voir mon profil » une fois validé) ; puis « Vous recrutez ? Publier une
 * offre » : l'espace entreprise où la personne est invitée, sinon une fenêtre qui
 * explique qu'il faut un compte Entreprise (`FenetrePublierOffre`). Sur
 * téléphone, pliable et fermée au départ (`CarteVerte`).
 */
export function AideEmploi() {
  const { t } = useTranslation('candidat', { keyPrefix: 'liste.aideYibolo' })
  const { account, espaces } = useSession()
  const profil = useProfilPro(account?.id)
  const entreprise = account?.role === 'entreprise' || espaces.some((e) => genreEspace(e) === 'entreprise')
  // Le profil professionnel est celui d'une personne : une école, une entreprise ou un consultant ne le voit pas.
  const candidat = account?.role === 'utilisateur'
  const [publier, setPublier] = useState(false)
  return (
    <>
    <CarteVerte icone={Sparkles} titre={t('titre')}>
      <p className="text-sm text-foreground-soft">{t('texte')}</p>
      {!candidat ? null : EMPLOI_ACTIONS_ACTIVES ? (
        <Button asChild className="w-full">
          <Lien to={profil?.statut === 'Validé' ? ROUTES.profilPro() : ROUTES.preparerProfil}>
            <UserRound className="size-[18px]" aria-hidden />
            {profil?.statut === 'Validé' ? t('voir') : t('preparer')}
          </Lien>
        </Button>
      ) : (
        <Button className="w-full" disabled>
          <UserRound className="size-[18px]" aria-hidden />
          {profil?.statut === 'Validé' ? t('voir') : t('preparer')}
        </Button>
      )}
      <div className="flex items-start gap-3 border-t border-success-line pt-4">
        <BriefcaseBusiness className="mt-0.5 size-6 shrink-0 text-foreground-soft" aria-hidden />
        <p className="flex flex-col text-sm">
          <b className="font-bold text-foreground">{t('recrutez')}</b>
          {entreprise ? (
            <LienAction to={ROUTES.entreprise.nouvelleOffre} className="inline-flex items-center gap-1.5 font-semibold text-primary underline">
              {t('publier')}
              <SquareArrowOutUpRight className="size-4" aria-hidden />
            </LienAction>
          ) : (
            // Une personne : la fenêtre dit qu'il faut un compte Entreprise, avant toute déconnexion.
            <Button variant="link" className="h-auto justify-start gap-1.5 self-start p-0 text-sm font-semibold underline" disabled={!EMPLOI_ACTIONS_ACTIVES} onClick={() => setPublier(true)}>
              {t('publier')}
              <SquareArrowOutUpRight className="size-4" aria-hidden />
            </Button>
          )}
        </p>
      </div>
    </CarteVerte>
    {/* Hors de la carte : sur téléphone, elle montre son contenu en deux exemplaires. */}
    <FenetrePublierOffre ouverte={publier} onFermer={() => setPublier(false)} />
    </>
  )
}
