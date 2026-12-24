import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Layers, MapPin, ShieldCheck } from 'lucide-react'
import { LogoEcole } from '@/modules/ecole/etablissements/components/Vignette'
import { Badge } from '@/shared/shadcn/badge'
import type { Entreprise } from '@/shared/types'

/**
 * L'en-tête de la page d'une entreprise, comme l'image du client
 * (« Énergie Verte Cameroun », 2026-12-24) : la bannière sur toute la
 * largeur ; dessous, le logo dans un carré et un trait, le nom avec
 * « Entreprise vérifiée », ses domaines et son lieu (ville, région, pays),
 * sa taille et son année de création ; `actions` à droite (dessous sur
 * téléphone).
 */
export function EnteteEntreprise({ entreprise: e, domaines, pays, actions }: { entreprise: Entreprise; domaines: string[]; pays?: string; actions: ReactNode }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'pageEntreprise' })
  const { t: tc } = useTranslation()
  const details = [tc(`emploi.tailles.${e.taille}`), e.anneeCreation && t('creee', { annee: e.anneeCreation })].filter(Boolean).join(' · ')
  return (
    <section className="flex flex-col gap-4 border-b border-border bg-card sm:rounded-lg sm:border sm:p-4">
      {e.banniere ? (
        <img src={e.banniere} alt="" className="h-36 w-full object-cover sm:h-40 sm:rounded-md lg:h-44" />
      ) : (
        <div aria-hidden className="h-24 w-full bg-primary-tint sm:rounded-md" />
      )}
      <div className="flex flex-col gap-4 px-4 pb-4 sm:px-2 sm:pb-1 lg:flex-row lg:items-center lg:gap-6">
        <div className="flex min-w-0 flex-1 gap-4 sm:gap-6">
          <div className="flex shrink-0 items-start sm:items-center sm:border-r sm:border-border sm:pr-6">
            <LogoEcole src={e.logo} nom={e.nom} genre="entreprise" className="size-16 rounded-md border border-border text-base sm:size-24 sm:text-lg" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h1 className="min-w-0 text-2xl leading-tight font-extrabold tracking-[-0.01em] [overflow-wrap:anywhere] text-foreground sm:text-titre">{e.nom}</h1>
              {e.statut === 'Validée' && (
                <Badge variant="green">
                  <ShieldCheck aria-hidden />
                  {t('verifiee')}
                </Badge>
              )}
            </div>
            <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-foreground-soft">
              {domaines.length > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="size-4 shrink-0 text-success" aria-hidden />
                  {domaines.join(', ')}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                {[e.ville, e.region, pays].filter(Boolean).join(', ')}
              </span>
            </p>
            {details && <p className="text-sm text-muted-foreground">{details}</p>}
          </div>
        </div>
        <div className="flex shrink-0 gap-2.5">{actions}</div>
      </div>
    </section>
  )
}
