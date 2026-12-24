import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { BadgeCheck, ShieldCheck, SquareArrowOutUpRight } from 'lucide-react'
import type { OffreResumee } from '@/data/hooks'
import { AideEmploi } from '@/modules/emploi/candidat/components/AideEmploi'
import { Carte, LogoEcole, TitreCarte } from '@/shared/blocs/Fiche'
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
 * « Profil et compétences vérifiés », avec le texte de l'image du client
 * (demande du 2026-12-24) et « Comprendre la vérification » (le profil
 * professionnel, que YIBOLO vérifie).
 */
function VerificationProfil() {
  const { t } = useTranslation('candidat', { keyPrefix: 'offre.verification' })
  return (
    <CarteVerte icone={ShieldCheck} titre={t('titre')}>
      <p className="text-sm text-foreground-soft">{t('texte')}</p>
      <LienAction to={ROUTES.profilPro()} className="inline-flex items-center gap-1.5 self-start text-sm font-bold text-primary underline">
        {t('lien')}
        <SquareArrowOutUpRight className="size-4" aria-hidden />
      </LienAction>
    </CarteVerte>
  )
}

/**
 * « Entreprise vérifiée » (images du client : un stage, un apprentissage) :
 * l'entreprise vérifiée par YIBOLO et « Voir le profil de l’entreprise ».
 */
function EntrepriseVerifiee({ offre: o }: { offre: OffreResumee }) {
  const { t } = useTranslation('candidat')
  return (
    <CarteVerte icone={ShieldCheck} titre={t('offre.verificationEntreprise.titre')}>
      <p className="text-sm text-foreground-soft">{t('offre.verificationEntreprise.texte', { nom: o.entreprise.nom })}</p>
      <Button asChild className="w-full">
        <Lien to={ROUTES.entrepriseEmploi(o.entrepriseId)}>
          <SquareArrowOutUpRight aria-hidden />
          {t('offre.entreprise.voirProfil')}
        </Lien>
      </Button>
    </CarteVerte>
  )
}

/**
 * La colonne de droite d'une offre, comme les images du client (2026-12-24).
 * Un emploi : pour une personne, « Profil et compétences vérifiés » et
 * « Aide YIBOLO » (la même que la liste) ; « À propos de l’entreprise ».
 * Un stage, un apprentissage : « Entreprise vérifiée », puis l'Aide YIBOLO
 * pour une personne.
 */
export function AsideOffre({ offre: o, correspondance: comparer }: { offre: OffreResumee; correspondance: boolean }) {
  const { t } = useTranslation('candidat')
  if (o.contrat !== 'Emploi')
    return (
      <>
        {o.entreprise.statut === 'Validée' && <EntrepriseVerifiee offre={o} />}
        {comparer && <AideEmploi />}
      </>
    )
  return (
    <>
      {comparer && <VerificationProfil />}
      {/* La même « Aide YIBOLO » que la liste des offres (demande du 2026-12-24). */}
      {comparer && <AideEmploi />}
      <Carte className="gap-3 p-4 sm:p-5">
        <TitreCarte className="text-lg font-extrabold">{t('offre.entreprise.titre')}</TitreCarte>
        <div className="flex min-w-0 gap-3">
          <LogoEcole src={o.entreprise.logo} nom={o.entreprise.nom} genre="entreprise" className="size-14 shrink-0 rounded-md border border-border text-sm" />
          <div className="flex min-w-0 flex-col gap-1">
            <p className="min-w-0 text-sm leading-[1.3] font-bold [overflow-wrap:anywhere] text-foreground">
              {o.entreprise.nom}
              {o.entreprise.statut === 'Validée' && <BadgeCheck aria-hidden className="ml-1 inline-block size-4 align-[-3px] text-primary" />}
            </p>
            {o.entreprise.presentation && <p className="line-clamp-4 text-meta text-muted-foreground">{o.entreprise.presentation}</p>}
          </div>
        </div>
        <Button asChild variant="outline" size="md">
          <Lien to={ROUTES.entrepriseEmploi(o.entrepriseId)}>
            {t('offre.entreprise.voirProfil')}
            <SquareArrowOutUpRight aria-hidden />
          </Lien>
        </Button>
      </Carte>
    </>
  )
}
