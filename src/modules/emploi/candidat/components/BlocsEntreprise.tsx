import { useTranslation } from 'react-i18next'
import { ArrowRight, Building2, Globe, Layers, Lightbulb, Map as IconeCarte, MapPin, ShieldCheck, Users } from 'lucide-react'
import { useNomsDomaines } from '@/data/hooks'
import { LogoEcole } from '@/modules/ecole/etablissements/components/Vignette'
import { Badge } from '@/shared/shadcn/badge'
import type { Entreprise } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { lienCarte, lienDuPoint } from '@/shared/utils/liens'
import { ROUTES } from '@/shared/utils/routes'

/** Le lien d'un site web (« monsite.cm » → « https://monsite.cm »). */
const lienSite = (site: string) => (site.startsWith('http') ? site : `https://${site}`)

/**
 * L'entreprise en bandeau (« Toutes les opportunités de l’entreprise », image
 * du client, 2026-12-29) : son logo, son nom et « Entreprise vérifiée », son
 * lieu et son secteur (ses domaines d'activité), sur un fond bleu pâle.
 */
export function BandeauEntreprise({ entreprise: e, pays }: { entreprise: Entreprise; pays?: string }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'pageEntreprise' })
  const secteur = useNomsDomaines()(e.domaines).join(', ')
  return (
    <div className="flex min-w-0 items-center gap-3 border-y border-primary-line bg-primary-wash p-4 sm:gap-5 sm:rounded-lg sm:border">
      <LogoEcole src={e.logo} nom={e.nom} genre="entreprise" className="size-16 shrink-0 rounded-md border border-border bg-card text-base sm:h-20 sm:w-28" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="min-w-0 text-base leading-tight font-extrabold [overflow-wrap:anywhere] text-foreground sm:text-lg">{e.nom}</p>
          {e.statut === 'Validée' && (
            <Badge variant="green">
              <ShieldCheck aria-hidden />
              {t('verifiee')}
            </Badge>
          )}
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-meta text-foreground-soft">
          <li className="flex min-w-0 items-center gap-1.5">
            <MapPin className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            {[e.ville, e.region, pays].filter(Boolean).join(', ')}
          </li>
          {secteur && (
            <li className="flex min-w-0 items-center gap-1.5 [overflow-wrap:anywhere]">
              <Layers className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              {t('secteurValeur', { secteur })}
            </li>
          )}
        </ul>
      </div>
    </div>
  )
}

/**
 * La colonne de « Toutes les opportunités » (image du client) : « À propos de
 * l’entreprise » (sa présentation, sa localisation et « Voir sur la carte »,
 * son secteur, sa taille, son site, « Voir le profil de l’entreprise »), puis
 * « Bon à savoir ».
 */
export function ColonneEntreprise({ entreprise: e, pays, apercu }: { entreprise: Entreprise; pays?: string; apercu: boolean }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'pageEntreprise' })
  const { t: tc } = useTranslation()
  const secteur = useNomsDomaines()(e.domaines).join(', ')
  const lignes = [
    { cle: 'localisation', icone: MapPin, libelle: t('localisation'), valeur: [e.ville, e.region, pays].filter(Boolean).join(', ') },
    ...(secteur ? [{ cle: 'secteur', icone: Layers, libelle: t('secteur'), valeur: secteur }] : []),
    { cle: 'taille', icone: Users, libelle: t('taille'), valeur: tc(`emploi.tailles.${e.taille}`) },
  ]
  return (
    <aside aria-label={t('aproposEntreprise')} className="flex flex-col gap-2 sm:gap-3">
      <section className="flex flex-col gap-3 border-y border-primary-line bg-primary-wash p-4 sm:rounded-lg sm:border">
        <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
          <Building2 className="size-5 shrink-0 text-primary" aria-hidden />
          {t('aproposEntreprise')}
        </h2>
        {e.presentation && <p className="text-sm leading-[1.6] [overflow-wrap:anywhere] whitespace-pre-line text-foreground-soft">{e.presentation}</p>}
        <ul className="flex flex-col gap-2 border-t border-primary-line pt-3 text-sm text-foreground-soft">
          {lignes.map(({ cle, icone: Icone, libelle, valeur }) => (
            <li key={cle} className="flex min-w-0 items-start gap-2">
              <Icone className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="min-w-0 [overflow-wrap:anywhere]">
                <b className="font-bold text-foreground">{libelle} :</b> {valeur}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-2 border-t border-primary-line pt-3">
          {!apercu && (
            <a href={e.position ? lienDuPoint(e.position) : lienCarte(`Quartier ${e.quartier}`, e.ville)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 self-start text-sm font-bold text-primary no-underline hover:underline">
              <IconeCarte className="size-4 shrink-0" aria-hidden />
              {t('voirCarte')}
            </a>
          )}
          {e.siteWeb && (
            <a href={lienSite(e.siteWeb)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 self-start text-sm font-bold [overflow-wrap:anywhere] text-primary no-underline hover:underline">
              <Globe className="size-4 shrink-0" aria-hidden />
              {e.siteWeb}
            </a>
          )}
          <Lien to={ROUTES.entrepriseEmploi(e.id)} className="inline-flex items-center gap-1.5 self-start text-sm font-bold text-primary no-underline hover:underline">
            {t('voirProfil')}
            <ArrowRight className="size-4 shrink-0" aria-hidden />
          </Lien>
        </div>
      </section>
      <section className="flex flex-col gap-1.5 border-y border-success-line bg-success-wash p-4 text-sm text-foreground-soft sm:rounded-lg sm:border">
        <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
          <Lightbulb className="size-5 shrink-0 text-success" aria-hidden />
          {t('bonASavoir')}
        </h2>
        <p>{t('bonASavoirTexte')}</p>
      </section>
    </aside>
  )
}
