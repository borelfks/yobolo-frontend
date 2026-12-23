import { useTranslation } from 'react-i18next'
import { BadgeCheck, Briefcase, Clock, Languages, MapPin, Smile, Trophy, type LucideIcon } from 'lucide-react'
import type { ConsultantResume } from '@/data/hooks'
import { useDelaiLisible, useIndicateurs } from '@/modules/consultation/consultants/hooks/useIndicateurs'
import { Etoiles } from '@/modules/ecole/avis/components/BlocsAvis'
import { BoutonFavori } from '@/modules/ecole/etablissements/components/Bases'
import { OngletsFiche, type OngletFiche } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { LogoEcole } from '@/shared/blocs/Fiche'
import { Badge } from '@/shared/shadcn/badge'
import { consultantVisible, type AnneesExperience } from '@/shared/utils/consultation'
import { num } from '@/shared/utils/format'

/**
 * L'en-tête de la page publique d'un consultant, organisé comme l'image du
 * client « Profil du consultant » (2026-12-23 : rien d'ajouté ni de retiré),
 * dans le style de l'application : une bande claire ; à gauche sa photo ronde,
 * son nom, son titre, sa note et ses années d'expérience (comme l'image),
 * puis « Consultant vérifié », sa ville et ses
 * langues ; à droite ses indicateurs de performance (missions réalisées,
 * clients satisfaits, délai moyen de réponse : calculés, un chiffre inconnu ne
 * s'affiche pas) et « Ajouter aux favoris » (plus de « Partager », retiré le
 * 2026-12-23) ; puis les onglets.
 * Dans son aperçu, le consultant ne voit pas les boutons.
 */
export function EnteteConsultant({ c, apercu, onglets }: { c: ConsultantResume; apercu: boolean; onglets: OngletFiche[] }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'fiche' })
  const { t: tc } = useTranslation()
  const ind = useIndicateurs(c.id)
  const delai = useDelaiLisible()
  const verifie = consultantVisible(c)
  const chiffres: { cle: string; icone: LucideIcon; valeur: string; libelle: string }[] = [
    { cle: 'missions', icone: Trophy, valeur: num(ind.realisees), libelle: t('entete.missions', { count: ind.realisees }) },
    ...(ind.satisfaits !== undefined ? [{ cle: 'satisfaction', icone: Smile, valeur: `${num(ind.satisfaits)} %`, libelle: t('entete.satisfaction') }] : []),
    ...(ind.delaiReponse !== undefined ? [{ cle: 'delai', icone: Clock, valeur: delai(ind.delaiReponse), libelle: t('entete.delai') }] : []),
  ]
  return (
    <section className="flex flex-col overflow-hidden border-y border-border bg-card sm:rounded-lg sm:border">
      <div className="relative flex flex-col gap-5 bg-linear-[110deg] from-primary-tint via-primary-wash to-card p-4 sm:p-6 lg:flex-row lg:items-center lg:gap-6">
        <div className="flex min-w-0 flex-1 items-start gap-4 sm:items-center sm:gap-5">
          <LogoEcole src={c.photo || undefined} nom={c.nom} alt={c.nom} genre="personne" civilite={c.civilite} className="size-20 shrink-0 rounded-full border-4 border-card shadow-raised sm:size-[112px]" />
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="text-titre-sm leading-tight font-extrabold tracking-[-0.01em] [overflow-wrap:anywhere] text-foreground sm:text-titre-md">{c.nom}</h1>
            <p className="text-sm font-semibold break-words text-foreground-soft sm:text-base">{c.titre ?? c.domainesNoms.join(', ')}</p>
            {(c.nbAvis > 0 || c.experience) && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                {c.nbAvis > 0 && (
                  <span className="flex items-center gap-1.5 font-bold text-foreground">
                    <Etoiles note={c.note} />
                    {num(Math.round(c.note * 10) / 10)} ({t('nombreAvis', { count: c.nbAvis })})
                  </span>
                )}
                {c.nbAvis > 0 && c.experience && <span aria-hidden className="h-4 w-px bg-border max-sm:hidden" />}
                {c.experience && (
                  <span className="flex items-center gap-1.5 font-bold text-foreground">
                    <Briefcase className="size-4 text-primary" aria-hidden />
                    {tc(`consultation.experiences.${c.experience as AnneesExperience}`)}
                  </span>
                )}
              </div>
            )}
            <ul className="flex flex-wrap gap-1.5">
              {verifie && (
                <li>
                  <Badge variant="green">
                    <BadgeCheck aria-hidden />
                    {t('verifie')}
                  </Badge>
                </li>
              )}
              <li>
                <Badge variant="outline" className="bg-card">
                  <MapPin aria-hidden />
                  {c.ville}
                </Badge>
              </li>
              {c.langues && c.langues.length > 0 && (
                <li>
                  <Badge variant="outline" className="bg-card">
                    <Languages aria-hidden />
                    {c.langues.join(', ')}
                  </Badge>
                </li>
              )}
            </ul>
          </div>
        </div>
        <div className="flex flex-col gap-3 lg:w-[340px] lg:shrink-0">
          <dl aria-label={t('indicateurs.titre')} className="grid auto-cols-fr grid-flow-col divide-x divide-border rounded-lg border border-border bg-card py-3 shadow-raised">
            {chiffres.map(({ cle, icone: Icone, valeur, libelle }) => (
              <div key={cle} className="flex min-w-0 flex-col-reverse items-center gap-0.5 px-2 text-center">
                <dt className="text-xs leading-tight text-muted-foreground">{libelle}</dt>
                <dd className="flex items-center gap-1.5 text-lg font-extrabold text-foreground">
                  <Icone className="size-[18px] shrink-0 text-primary" aria-hidden />
                  {valeur}
                </dd>
              </div>
            ))}
          </dl>
          {!apercu && (
            <BoutonFavori id={c.id} kind="consultant" className="w-full" />
          )}
        </div>
      </div>
      <OngletsFiche onglets={onglets} className="border-t border-border" />
    </section>
  )
}
