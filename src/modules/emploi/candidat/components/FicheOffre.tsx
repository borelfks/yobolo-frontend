import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeftRight, BadgeCheck, Banknote, Eye, Laptop, ReceiptText, ShieldCheck, SquareArrowOutUpRight, Tag } from 'lucide-react'
import type { OffreResumee } from '@/data/hooks'
import { AideEmploi } from '@/modules/emploi/candidat/components/AideEmploi'
import { Carte, LogoEcole, TitreCarte } from '@/shared/blocs/Fiche'
import { CarteVerte } from '@/shared/blocs/RubriquesPliables'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { useLibellesEmploi } from '@/shared/hooks/useLibellesEmploi'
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
 * (demande du 2026-12-24) et « Comprendre la vérification » (« Préparez
 * votre profil candidat » : le dossier et sa vérification).
 */
function VerificationProfil() {
  const { t } = useTranslation('candidat', { keyPrefix: 'offre.verification' })
  return (
    <CarteVerte icone={ShieldCheck} titre={t('titre')}>
      <p className="text-sm text-foreground-soft">{t('texte')}</p>
      <LienAction to={ROUTES.preparerProfil} className="inline-flex items-center gap-1.5 self-start text-sm font-bold text-primary underline">
        {t('lien')}
        <SquareArrowOutUpRight className="size-4" aria-hidden />
      </LienAction>
    </CarteVerte>
  )
}

/**
 * « Coût et paiement » d'un contrat d'apprentissage (image du client,
 * 2026-12-29) : payant ou gratuit ; payant, le montant à régler, le paiement
 * sur YIBOLO avant le démarrage du contrat, le reversement à l'entreprise
 * après la commission de YIBOLO, et le montant visible avant toute confirmation.
 */
function CoutApprentissage({ offre: o }: { offre: OffreResumee }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'offre.cout' })
  const { argent } = useLibellesEmploi()
  if (!o.financement) return null
  const payant = o.financement === 'payant'
  const montant = argent(o).find((a) => a.genre === 'cout')?.libelle
  return (
    <CarteVerte icone={Banknote} titre={t('titre')}>
      <p className="flex items-center gap-2.5 rounded-sm border border-success-line bg-success-soft px-3 py-2.5 text-sm font-bold text-foreground">
        <ReceiptText className="size-[18px] shrink-0 text-success" aria-hidden />
        {payant ? t('payant') : t('gratuit')}
      </p>
      {payant && (
        <>
          {/* Comme l'image : le montant et le moment du paiement dans des cases blanches, puis deux phrases. */}
          <div className="flex flex-col gap-2">
            <p className="flex min-w-0 items-center gap-2.5 rounded-sm border border-border bg-card px-3 py-2 text-sm text-foreground">
              <Tag className="size-4 shrink-0 text-primary" aria-hidden />
              <span className="min-w-0 [overflow-wrap:anywhere]">
                <b className="font-bold">{t('montant')}</b> {montant ?? t('montantOffre')}
              </span>
            </p>
            <p className="flex min-w-0 items-center gap-2.5 rounded-sm border border-border bg-card px-3 py-2 text-sm font-semibold text-foreground">
              <Laptop className="size-4 shrink-0 text-primary" aria-hidden />
              <span className="min-w-0 [overflow-wrap:anywhere]">{t('paiement')}</span>
            </p>
          </div>
          <p className="flex min-w-0 items-start gap-2.5 text-sm text-foreground-soft">
            <ArrowLeftRight className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
            <span className="min-w-0">{t('reverse')}</span>
          </p>
          <p className="flex min-w-0 items-start gap-2.5 text-meta text-muted-foreground">
            <Eye className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span className="min-w-0">{t('visible')}</span>
          </p>
          <Lien to={ROUTES.offre(o.id, 'modalites')} className="inline-flex items-center gap-1.5 self-start text-sm font-bold text-primary underline">
            {t('voirModalites')}
            <SquareArrowOutUpRight className="size-4" aria-hidden />
          </Lien>
        </>
      )}
    </CarteVerte>
  )
}

/**
 * La colonne de droite d'une offre, la même pour un emploi, un stage et un
 * apprentissage (demande du 2026-12-24) : pour une personne, « Profil et
 * compétences vérifiés » (sauf un apprentissage, 2026-12-29 : à sa place,
 * « Coût et paiement », pour tous) et « Aide YIBOLO » (la même que la liste) ;
 * « À propos de l’entreprise ».
 */
export function AsideOffre({ offre: o, correspondance: comparer }: { offre: OffreResumee; correspondance: boolean }) {
  const { t } = useTranslation('candidat')
  return (
    <>
      {/* Pas pour un contrat d'apprentissage (demande du 2026-12-29). */}
      {comparer && o.contrat !== 'Apprentissage' && <VerificationProfil />}
      {/* Un contrat d'apprentissage : son coût et son paiement, pour tous (image du client, 2026-12-29). */}
      {o.contrat === 'Apprentissage' && <CoutApprentissage offre={o} />}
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
