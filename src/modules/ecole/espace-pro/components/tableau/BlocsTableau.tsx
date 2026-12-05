import { useState } from 'react'
import { startOfDay } from 'date-fns'
import { useTranslation } from 'react-i18next'
import { ShieldCheck } from 'lucide-react'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { num } from '@/shared/utils/format'
import type { Etablissement } from '@/shared/types'
import { CartePro } from '@/shared/blocs/BlocsPro'
import type { InfoAGerer } from '@/modules/ecole/espace-pro/proStats'
import { usePrincipalesFilieres } from '@/modules/ecole/etablissements/hooks/usePrincipalesFilieres'
import { prochaineRentree } from '@/modules/ecole/etablissements/schoolListing'
import { useFormations } from '@/data/hooks'
import { formaterDate } from '@/shared/utils/dates'

/** « Informations à gérer » : chaque information, renseignée ou à compléter. */
export function CarteInfos({ ordre, infos, liens }: { ordre: readonly InfoAGerer[]; infos: Partial<Record<InfoAGerer, boolean>>; liens: Record<InfoAGerer, string> }) {
  const { t } = useTranslation('pro', { keyPrefix: 'tableau.infos' })
  return (
    <CartePro titre={t('titre')}>
      <div className="grid gap-x-6 lg:grid-cols-2">
        {ordre.map((i) => (
          <Lien key={i} to={liens[i]} className="group flex items-center gap-2.5 border-t border-border py-3 text-foreground no-underline">
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <b className="text-ui group-hover:text-primary group-hover:underline">{t(`items.${i}.nom`)}</b>
              <span className="text-meta text-muted-foreground">{t(`items.${i}.texte`)}</span>
            </span>
            <Badge variant={infos[i] ? 'green' : 'gray'}>{infos[i] ? t('renseigne') : t('aCompleter')}</Badge>
          </Lien>
        ))}
      </div>
    </CartePro>
  )
}

/** « Aperçu de votre page publique » : la carte de l'établissement telle que les visiteurs la voient (une auto-école : ses permis et sa prochaine session). */
export function ApercuPagePublique({ ecole, pagePublique, autoEcole }: { ecole: Etablissement; pagePublique: string; autoEcole?: { agreee: boolean; prochaineSession?: Date } }) {
  const { t } = useTranslation('pro')
  const filieres = usePrincipalesFilieres(ecole.id)
  // La prochaine rentrée de ses formations (pas une date fixe).
  const [aujourdhui] = useState(() => startOfDay(new Date()))
  const rentree = prochaineRentree(useFormations().filter((f) => f.etablissementId === ecole.id), aujourdhui)
  const permis = ecole.permis ?? []
  return (
    <CartePro titre={t('tableau.apercu.titre')} serree>
      <Lien to={pagePublique} className="flex flex-col overflow-hidden rounded-lg border border-border text-foreground no-underline hover:shadow-card-hover">
        <img src={ecole.bandeau ?? ecole.couverture ?? ecole.image} alt="" className="h-[110px] w-full bg-border object-cover" />
        <img src={ecole.logo ?? ecole.vignette ?? ecole.image} alt="" className="-mt-7 ml-3.5 size-14 rounded-md border-2 border-card bg-card object-cover shadow-raised" />
        <span className="flex flex-col gap-1 px-3.5 pt-2 pb-3.5">
          <b className="text-ui leading-snug">{ecole.nom}</b>
          <span className="text-meta text-muted-foreground">
            {ecole.ville}, {ecole.quartier}
          </span>
          {(!autoEcole || autoEcole.agreee) && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-success">
              <ShieldCheck className="size-3.5" strokeWidth={2.4} aria-hidden />
              {autoEcole ? t('commun.agreee') : t('commun.verifie')}
            </span>
          )}
          <span className="text-meta font-bold">{ecole.avis > 0 ? t('commun.note', { note: num(ecole.note), count: ecole.avis }) : t('commun.pasDAvis')}</span>
          {autoEcole && permis.length > 0 && <span className="text-meta text-muted-foreground">{t('tableau.apercu.listePermis', { liste: permis.join(' · ') })}</span>}
          {!autoEcole && filieres.length > 0 && (
            <span className="text-meta text-muted-foreground">
              {filieres.slice(0, 3).join(' · ')}
              {filieres.length > 3 && ` · ${t('tableau.apercu.plus', { count: filieres.length - 3 })}`}
            </span>
          )}
          <span className="mt-1 border-t border-secondary pt-2 text-meta text-muted-foreground">
            {autoEcole ? (
              <>
                <b className="text-foreground">{t('tableau.apercu.permis', { count: permis.length })}</b>
                {autoEcole.prochaineSession && ` · ${t('tableau.apercu.session', { date: formaterDate(autoEcole.prochaineSession, 'longueSimple') })}`}
              </>
            ) : (
              <>
                {/* Un centre linguistique : « 4 cours · Début le … ». */}
                <b className="text-foreground">{ecole.type === 'Centre linguistique' ? t('tableau.apercu.cours', { count: ecole.formations }) : t('tableau.apercu.formations', { count: ecole.formations })}</b>
                {rentree && ` · ${ecole.type === 'Centre linguistique' ? t('tableau.apercu.debut', { date: formaterDate(rentree, 'longueSimple') }) : t('tableau.apercu.rentree', { date: formaterDate(rentree, 'longueSimple') })}`}
              </>
            )}
          </span>
        </span>
      </Lien>
      <Button asChild variant="secondary" size="md">
        <Lien to={pagePublique}>{t('commun.voirPagePublique')}</Lien>
      </Button>
    </CartePro>
  )
}
