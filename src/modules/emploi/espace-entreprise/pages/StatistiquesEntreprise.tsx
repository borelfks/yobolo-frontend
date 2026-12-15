import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye, UserCheck } from 'lucide-react'
import { isSameDay, subDays } from 'date-fns'
import { useEvenements, useStatistiques } from '@/data/hooks'
import { BarreRepartition, CourbeVisites, LigneClassement } from '@/modules/ecole/espace-pro/components/statistiques/BlocsStatistiques'
import { useMonEntreprise } from '@/modules/emploi/espace-entreprise/hooks/useMonEntreprise'
import { BandeauChiffres, CartePro, EntetePro, SquelettePro, type Chiffre } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { Pastille } from '@/shared/blocs/Rangees'
import { Button } from '@/shared/shadcn/button'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { num } from '@/shared/utils/format'
import { ROUTES } from '@/shared/utils/routes'

const PERIODES = [
  { jours: 7, cle: 'j7' },
  { jours: 30, cle: 'j30' },
  { jours: 182, cle: 'm6' },
] as const

/**
 * Statistiques de l'espace entreprise (canevas « Entreprise › Statistiques ») :
 * vues de ses offres (mesurées), candidatures reçues, taux de candidature,
 * évolution des vues, sources des visites, offres les plus consultées et
 * dernières activités, sur la période choisie.
 */
export function StatistiquesEntreprise() {
  const { t } = useTranslation('entreprise', { keyPrefix: 'statistiques' })
  const { t: tc } = useTranslation()
  const { t: tp } = useTranslation('pro', { keyPrefix: 'statistiques' })
  return (
    <div className="flex flex-col gap-2">
      <EntetePro
        racine={{ label: tc('espacePro.filEntreprise'), to: ROUTES.entreprise.root }}
        miettes={[{ label: t('titre') }]}
        titre={t('titre')}
        sousTitre={t('sousTitre')}
        actions={
          <Button data-imprimer="non" variant="outline" onClick={() => window.print()}>
            {tp('exporter')}
          </Button>
        }
      />
      <ChargementDonnees fallback={<SquelettePro cartes={3} entete={false} />}>
        <Chiffres />
      </ChargementDonnees>
    </div>
  )
}

function Chiffres() {
  const { t } = useTranslation('entreprise', { keyPrefix: 'statistiques' })
  const { t: tp } = useTranslation('pro', { keyPrefix: 'statistiques' })
  const { entreprise, offres, candidatures } = useMonEntreprise()
  const [jours, setJours] = useState<number>(30)
  const [maintenant] = useState(() => Date.now())
  const stats = useStatistiques(entreprise?.id ?? '', jours, maintenant)
  const debut = subDays(maintenant, jours).getTime()
  const avant = subDays(maintenant, 2 * jours).getTime()
  const recues = candidatures.filter((c) => new Date(c.le).getTime() >= debut)
  const precedentes = candidatures.filter((c) => new Date(c.le).getTime() >= avant && new Date(c.le).getTime() < debut)
  // Les vues de la page de l'entreprise (mesurées, celles des personnes) sur la période.
  const vuesPage = useEvenements(entreprise?.id ?? '').filter((e) => e.type === 'vueEntreprise' && new Date(e.le).getTime() >= debut).length
  const taux = stats.vues.valeur ? Math.round((recues.length / stats.vues.valeur) * 1000) / 10 : 0
  const tendance = (x: number | null): Pick<Chiffre, 'detail' | 'ton'> => (x === null ? { detail: tp('kpis.sansComparaison') } : { detail: tp(x >= 0 ? 'kpis.hausse' : 'kpis.baisse', { n: Math.abs(x) }), ton: x >= 0 ? 'hausse' : 'baisse' })
  const ecart = recues.length - precedentes.length
  const parSemaine = jours > 31
  const points = stats.serie.map((p) => ({ date: parSemaine ? tp('courbe.semaineDu', { date: formaterDate(new Date(p.le), 'jourMois') }) : formaterDate(new Date(p.le), 'jourMois'), vues: p.value }))
  const totalSources = stats.sources.reduce((s, x) => s + x.value, 0)
  const maxSource = Math.max(1, ...stats.sources.map((s) => s.value))
  const top = offres
    .map((o) => ({ id: o.id, nom: o.titre, vues: stats.vuesFormations[o.id] ?? 0, recues: candidatures.filter((c) => c.offreId === o.id).length }))
    .filter((x) => x.vues > 0)
    .sort((a, b) => b.vues - a.vues)
    .slice(0, 5)
  // Activité d'aujourd'hui et d'hier : candidatures reçues et vues des offres.
  const jours2 = [
    { cle: 'today' as const, jour: new Date(maintenant) },
    { cle: 'yesterday' as const, jour: subDays(maintenant, 1) },
  ]
  const activites = jours2.flatMap(({ cle, jour }) => {
    const c = candidatures.filter((x) => isSameDay(new Date(x.le), jour))
    const v = stats.serie.length && !parSemaine ? (stats.serie.find((p) => isSameDay(new Date(p.le), jour))?.value ?? 0) : 0
    return [...(c.length ? [{ id: 'candidatures' as const, cle, count: c.length }] : []), ...(v ? [{ id: 'vues' as const, cle, count: v }] : [])]
  })
  const vide = (texte: string) => <p className="rounded-md bg-muted px-3.5 py-3 text-sm text-muted-foreground">{texte}</p>
  return (
    <>
      <CartePro titre={tp('periodeAria')} titreMasque>
        <ToggleGroup type="single" variant="outline" size="lg" value={String(jours)} onValueChange={(v) => v && setJours(Number(v))} aria-label={tp('periodeAria')} className="flex-wrap">
          {PERIODES.map((p) => (
            <ToggleGroupItem key={p.jours} value={String(p.jours)}>
              {tp(`periodes.${p.cle}`)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <BandeauChiffres
          colonnes={4}
          colonnesMobile={2}
          chiffres={[
            { nom: t('kpis.vues'), valeur: num(stats.vues.valeur), ...tendance(stats.vues.tendance) },
            { nom: t('kpis.vuesPage'), valeur: num(vuesPage), detail: t('kpis.vuesPageAide') },
            { nom: t('kpis.candidatures'), valeur: num(recues.length), detail: t('kpis.ecart', { n: `${ecart >= 0 ? '+' : '−'}${Math.abs(ecart)}` }), ton: ecart >= 0 ? 'hausse' : 'baisse' },
            { nom: t('kpis.taux'), valeur: tp('pourcent', { n: num(taux) }), detail: t('kpis.tauxAide') },
          ]}
        />
      </CartePro>
      <CartePro titre={t('courbe')} action={<span className="text-xs text-muted-foreground">{tp(parSemaine ? 'courbe.parSemaine' : 'courbe.parJour')}</span>}>
        {stats.vues.valeur === 0 ? vide(t('vides.vues')) : <CourbeVisites points={points} enteteDate={tp(parSemaine ? 'courbe.semaine' : 'courbe.jour')} />}
      </CartePro>
      <div className="grid gap-2 lg:grid-cols-2">
        <CartePro titre={tp('sources.titre')}>
          {totalSources === 0
            ? vide(t('vides.sources'))
            : stats.sources.map((s) => <BarreRepartition key={s.id} nom={t(`sources.${s.id}`)} valeur={num(s.value)} part={tp('pourcent', { n: Math.round((s.value / totalSources) * 100) })} relatif={(s.value / maxSource) * 100} />)}
        </CartePro>
        <CartePro titre={t('top')}>
          {top.length === 0
            ? vide(t('vides.top'))
            : top.map((x, i) => <LigneClassement key={x.id} rang={i + 1} nom={x.nom} vues={t('topDetail', { vues: tp('top.vues', { count: x.vues, n: num(x.vues) }), count: x.recues })} relatif={(x.vues / top[0]!.vues) * 100} to={ROUTES.offre(x.id)} />)}
          <Lien to={ROUTES.entreprise.offres} className="text-sm font-bold text-primary no-underline hover:underline">
            {t('toutes')}
          </Lien>
        </CartePro>
      </div>
      <CartePro titre={tp('activites.titre')}>
        {activites.length === 0 ? (
          vide(t('vides.activites'))
        ) : (
          <ul>
            {activites.map((a) => (
              <li key={`${a.id}-${a.cle}`} className="flex flex-wrap items-center gap-3 border-t border-border py-3.5">
                <Pastille icone={a.id === 'candidatures' ? UserCheck : Eye} ton={a.id === 'candidatures' ? 'vert' : 'bleu'} />
                <span className="min-w-0 flex-1 text-sm font-semibold text-foreground">{t(`activites.${a.id}`, { count: a.count })}</span>
                <span className="text-xs font-medium text-muted-foreground">{t(`activites.${a.cle}`)}</span>
              </li>
            ))}
          </ul>
        )}
      </CartePro>
    </>
  )
}
