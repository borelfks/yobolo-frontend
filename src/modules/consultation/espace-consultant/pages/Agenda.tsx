import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { addDays, addWeeks, isSameDay, parseISO, startOfWeek } from 'date-fns'
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useCollection } from '@/data'
import { LigneRdv } from '@/modules/consultation/espace-consultant/components/BlocsAgenda'
import { BandeauVerification, EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { RangeePuces } from '@/modules/ecole/etablissements/components/Bases'
import { CartePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState, MessagePage } from '@/shared/blocs/Etats'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import type { RendezVous, StatutRendezVous } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { formaterDate } from '@/shared/utils/dates'
import { occupe } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'

const FILTRES = ['aVenir', 'aPayer', 'termine', 'annule', 'tous'] as const
type Filtre = (typeof FILTRES)[number]

/**
 * L'agenda du consultant (canevas, page 7) : la semaine (jour par jour, ses
 * rendez-vous) ou la liste de tous ses rendez-vous, filtrée par statut.
 * Chaque rendez-vous ouvre son détail.
 */
export function Agenda() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={1} onglets />}>
      <ContenuAgenda />
    </ChargementDonnees>
  )
}

function ContenuAgenda() {
  const { t } = useTranslation('consultant', { keyPrefix: 'agenda' })
  const moi = useMoiConsultant()
  const { tab } = useParams({ strict: false }) as { tab?: string }
  const rendezVous = useCollection('rendezVous').filter((r) => r.expertId === moi?.id)
  if (!moi) return <MessagePage type="404" />
  const liste = tab === 'liste'
  return (
    <div className="flex flex-col gap-2">
      <BandeauVerification moi={moi} />
      <EnteteEspace
        titre={t('titre')}
        sousTitre={t('sousTitre')}
        actions={
          <Button asChild variant="secondary">
            <Lien to={ROUTES.espaceConsultant.disponibilites}>
              <Plus aria-hidden /> {t('ajouterDisponibilite')}
            </Lien>
          </Button>
        }
        onglets={[
          { label: t('onglets.semaine'), to: ROUTES.espaceConsultant.agenda() },
          { label: t('onglets.liste'), to: ROUTES.espaceConsultant.agenda('liste') },
        ]}
      />
      {liste ? <Liste rendezVous={rendezVous} /> : <Semaine rendezVous={rendezVous} />}
    </div>
  )
}

function Semaine({ rendezVous }: { rendezVous: RendezVous[] }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'agenda' })
  const [aujourdhui] = useState(() => new Date())
  const [decalage, setDecalage] = useState(0)
  const debut = addWeeks(startOfWeek(aujourdhui, { weekStartsOn: 1 }), decalage)
  const jours = Array.from({ length: 7 }, (_, i) => addDays(debut, i))
  const duJour = (j: Date) => rendezVous.filter((r) => r.statut !== 'annule' && isSameDay(parseISO(r.quand), j)).sort((a, b) => a.quand.localeCompare(b.quand))
  const total = jours.reduce((n, j) => n + duJour(j).length, 0)
  return (
    <CartePro
      titre={t('semaine', { debut: formaterDate(debut, 'jourMois'), fin: formaterDate(addDays(debut, 6), 'abregee') })}
      description={t('nbSemaine', { count: total })}
      action={
        <span className="flex items-center gap-1.5">
          <Button variant="outline" size="icon-sm" aria-label={t('precedente')} onClick={() => setDecalage(decalage - 1)}>
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="sm" disabled={decalage === 0} onClick={() => setDecalage(0)}>
            {t('cetteSemaine')}
          </Button>
          <Button variant="outline" size="icon-sm" aria-label={t('suivante')} onClick={() => setDecalage(decalage + 1)}>
            <ChevronRight />
          </Button>
        </span>
      }
    >
      <ol className="flex flex-col">
        {jours.map((j) => {
          const rdv = duJour(j)
          const auj = isSameDay(j, aujourdhui)
          return (
            <li key={j.toISOString()} className="flex flex-col gap-1 border-t border-border py-2.5 sm:flex-row sm:gap-4">
              <span className={cn('flex w-[120px] flex-none items-baseline gap-1.5 pt-3 text-sm sm:flex-col sm:gap-0', auj ? 'text-primary' : 'text-foreground')}>
                <b className="capitalize">{formaterDate(j, 'jourSemaine')}</b>
                <span className="text-meta text-muted-foreground">{auj ? t('aujourdhui') : formaterDate(j, 'jourMois')}</span>
              </span>
              {rdv.length === 0 ? (
                <span className="pt-0 text-meta text-muted-foreground sm:pt-3">{t('libre')}</span>
              ) : (
                <ul className="min-w-0 flex-1">
                  {rdv.map((r) => (
                    <LigneRdv key={r.id} r={r} />
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ol>
    </CartePro>
  )
}

function Liste({ rendezVous }: { rendezVous: RendezVous[] }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'agenda' })
  const [params, setParams] = useParametresRecherche()
  const filtre: Filtre = FILTRES.find((f) => f === params.get('statut')) ?? 'aVenir'
  const garde = (f: Filtre, r: RendezVous) => (f === 'tous' ? true : f === 'aVenir' ? occupe(r) : r.statut === (f as StatutRendezVous))
  const liste = rendezVous.filter((r) => garde(filtre, r)).sort((a, b) => (filtre === 'aVenir' || filtre === 'aPayer' ? a.quand.localeCompare(b.quand) : b.quand.localeCompare(a.quand)))
  return (
    <CartePro>
      <RangeePuces ariaLabel={t('filtreAria')} valeur={filtre} onChange={(f) => setParams((p) => (f === 'aVenir' ? p.delete('statut') : p.set('statut', f), p))} options={FILTRES.map((f) => ({ valeur: f, libelle: t(`filtres.${f}`, { n: rendezVous.filter((r) => garde(f, r)).length }) }))} />
      {liste.length === 0 ? (
        <EmptyState icone={CalendarDays} titre={t('vide')} texte={t('videTexte')} className="border-x-0 border-b-0 bg-transparent" />
      ) : (
        <ul className="border-t border-border">
          {liste.map((r) => (
            <LigneRdv key={r.id} r={r} avecJour />
          ))}
        </ul>
      )}
    </CartePro>
  )
}
