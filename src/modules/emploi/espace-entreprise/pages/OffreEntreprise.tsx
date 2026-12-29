import { useState } from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Eye, MonitorSmartphone, Pencil } from 'lucide-react'
import { parseISO } from 'date-fns'
import { useEvenements, useOffresResumees, useProfilsPro } from '@/data/hooks'
import { BarreRepartition, CourbeVisites } from '@/modules/ecole/espace-pro/components/statistiques/BlocsStatistiques'
import { BoutonProfilsSuggeres } from '@/modules/emploi/espace-entreprise/components/BoutonProfilsSuggeres'
import { ConfirmerSuppressionOffre } from '@/modules/emploi/espace-entreprise/components/ConfirmerSuppressionOffre'
import { ListeCandidatures } from '@/modules/emploi/espace-entreprise/components/ListeCandidatures'
import { competencesFrequentes, serieCandidatures } from '@/modules/emploi/espace-entreprise/entrepriseStatistiques'
import { useActionsOffre } from '@/modules/emploi/espace-entreprise/hooks/useActionsOffre'
import { useMonEntreprise } from '@/modules/emploi/espace-entreprise/hooks/useMonEntreprise'
import { BadgeEtatOffre } from '@/shared/blocs/BadgesEmploi'
import { BandeauChiffres, CartePro, EntetePro, MenuPlus, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { FenetrePleinePage } from '@/shared/blocs/FenetrePleinePage'
import { CorpsOffre, EnTeteOffre } from '@/shared/blocs/Offre'
import { useLibellesEmploi } from '@/shared/hooks/useLibellesEmploi'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { etatOffre } from '@/shared/utils/emploi'
import { FILTRES_ETAT, filtreDeLEtat } from '@/shared/utils/entretiens'
import { useEtatCandidature } from '@/shared/hooks/useEtatCandidature'
import { num } from '@/shared/utils/format'
import { ROUTES } from '@/shared/utils/routes'

/**
 * La page d'une offre dans l'espace entreprise (image du client « Technicien·ne
 * de maintenance industrielle ») : son type, son état et ses dates ; Modifier,
 * Fermer ou Rouvrir, et « … » (voir l'offre comme les candidats, dupliquer,
 * supprimer) ; ses chiffres (vues, candidatures, nouvelles, retenues), la
 * courbe des candidatures depuis la publication, leur répartition, les
 * compétences des candidats ; puis ses candidatures, qu'on examine sur place.
 */
export function OffreEntreprise() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={3} />}>
      <Detail />
    </ChargementDonnees>
  )
}

function Detail() {
  const { t } = useTranslation('entreprise', { keyPrefix: 'offre' })
  const { t: to } = useTranslation('entreprise', { keyPrefix: 'offres' })
  const { t: tc } = useTranslation()
  const { t: tp } = useTranslation('pro', { keyPrefix: 'statistiques' })
  const { id = '' } = useParams({ strict: false })
  const navigate = useNavigate()
  const { entreprise, offres, candidatures, aujourdhui, peutPublier } = useMonEntreprise()
  const { basculer, supprimer } = useActionsOffre()
  const { contrat, lieu } = useLibellesEmploi()
  const evenements = useEvenements(entreprise?.id ?? '')
  const profils = useProfilsPro()
  const etatDe = useEtatCandidature()
  // L'offre telle que les candidats la lisent (avec son entreprise), même si elle n'est pas encore publiée.
  const lue = useOffresResumees({ fermees: true, toutes: true }).find((x) => x.id === id)
  const [aSupprimer, setASupprimer] = useState(false)
  const [apercu, setApercu] = useState(false)
  const o = offres.find((x) => x.id === id)
  if (!entreprise || !o) return <MessagePage type="404" />

  const etat = etatOffre(o, aujourdhui)
  const siennes = candidatures.filter((c) => c.offreId === o.id)
  // La répartition suit l'état de chaque candidature (avec son entretien), le même que chez le candidat.
  const nombre = { nouvelle: 0, acceptee: 0, entretien: 0, attente: 0, recrutee: 0, refusee: 0, retiree: 0 }
  for (const c of siennes) nombre[filtreDeLEtat(etatDe(c))] += 1
  const vues = evenements.filter((e) => e.type === 'vueOffre' && e.offreId === o.id).length
  const serie = serieCandidatures(siennes, parseISO(o.le), aujourdhui, true)
  const points = serie.points.map((p) => ({ date: serie.parSemaine ? tp('courbe.semaineDu', { date: formaterDate(p.le, 'jourMois') }) : formaterDate(p.le, 'jourMois'), vues: p.valeur }))
  const competences = competencesFrequentes(siennes, profils)
  const maxEtape = Math.max(1, ...Object.values(nombre))
  const part = (n: number) => tp('pourcent', { n: siennes.length ? Math.round((n / siennes.length) * 100) : 0 })
  const vide = (texte: string) => <p className="rounded-md bg-muted px-3.5 py-3 text-sm text-muted-foreground">{texte}</p>

  return (
    <div className="flex flex-col gap-2">
      <EntetePro
        racine={{ label: tc('espacePro.filEntreprise'), to: ROUTES.entreprise.root }}
        miettes={[{ label: to('fil'), to: ROUTES.entreprise.offres }, { label: o.titre }]}
        titre={o.titre}
        sousTitre={[lieu(o), t('publiee', { date: formaterDate(parseISO(o.le), 'moyenne') }), t('limite', { date: formaterDate(parseISO(o.dateLimite), 'moyenne') })].join(' · ')}
        actions={
          <>
            <Button asChild variant="outline">
              <Lien to={ROUTES.entreprise.modifierOffre(o.id)}>
                <Pencil aria-hidden />
                {t('modifier')}
              </Lien>
            </Button>
            {/* Une offre passée sa date limite ne se rouvre pas : on la modifie (nouvelle date). */}
            {(o.fermee || etat !== 'fermee') && (
              <Button variant="outline" onClick={() => basculer(o)}>
                {o.fermee ? t('rouvrir') : t('fermer')}
              </Button>
            )}
            <BoutonProfilsSuggeres offreId={o.id} />
            <MenuPlus
              label={t('plus')}
              className="border border-border max-lg:w-full"
              actions={[
                { label: t('voirCommeCandidat'), onSelect: () => setApercu(true) },
                { label: to('actions.dupliquer'), onSelect: () => void navigate({ href: `${ROUTES.entreprise.nouvelleOffre}?copie=${encodeURIComponent(o.id)}` }), masque: !peutPublier },
                { label: to('actions.supprimer'), onSelect: () => setASupprimer(true), danger: true },
              ]}
            />
          </>
        }
      />
      <CartePro titre={t('chiffres.titre')} titreMasque>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="blue">{contrat(o)}</Badge>
          <BadgeEtatOffre etat={etat} />
          {o.postes > 1 && <Badge variant="gray">{t('postes', { count: o.postes })}</Badge>}
        </div>
        <BandeauChiffres
          colonnes={4}
          colonnesMobile={2}
          chiffres={[
            { nom: t('chiffres.vues'), valeur: num(vues), detail: t('chiffres.vuesDetail') },
            { nom: t('chiffres.recues'), valeur: num(siennes.length), detail: t('chiffres.recuesDetail') },
            { nom: t('chiffres.nouvelles'), valeur: num(nombre.nouvelle), detail: t('chiffres.nouvellesDetail') },
            { nom: t('chiffres.retenues'), valeur: num(nombre.recrutee), detail: t('chiffres.retenuesDetail', { count: nombre.refusee }) },
          ]}
        />
      </CartePro>
      <div className="grid gap-2 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <CartePro titre={t('courbe')} action={<span className="text-xs text-muted-foreground">{t(serie.parSemaine ? 'parSemaine' : 'parJour')}</span>}>
          {siennes.length === 0 ? vide(t('vides.candidatures')) : <CourbeVisites points={points} enteteDate={tp(serie.parSemaine ? 'courbe.semaine' : 'courbe.jour')} libelle={t('courbeLibelle')} />}
        </CartePro>
        <CartePro titre={t('repartition.titre')} description={t('repartition.total', { count: siennes.length })}>
          {siennes.length === 0
            ? vide(t('vides.repartition'))
            : FILTRES_ETAT.map((s) => <BarreRepartition key={s} nom={t(`repartition.etats.${s}`)} valeur={num(nombre[s])} part={part(nombre[s])} relatif={(nombre[s] / maxEtape) * 100} />)}
        </CartePro>
      </div>
      {competences.length > 0 && (
        <CartePro titre={t('competences.titre')} description={t('competences.texte')}>
          <div className="flex flex-wrap gap-2">
            {competences.map((c) => (
              <Badge key={c.nom} variant="green" className="h-auto min-h-[30px] max-w-full rounded-sm px-3 py-1 text-meta whitespace-normal [overflow-wrap:anywhere]">
                {c.nom} · {t('competences.n', { count: c.n })}
              </Badge>
            ))}
          </div>
        </CartePro>
      )}
      <Button variant="outline" className="h-auto min-h-12 justify-start gap-3 rounded-lg bg-card px-5 py-3 text-left whitespace-normal max-sm:rounded-none max-sm:border-x-0" onClick={() => setApercu(true)}>
        <MonitorSmartphone aria-hidden />
        <span className="flex-1">{t('voirCommeCandidat')}</span>
        <Eye className="text-muted-foreground" aria-hidden />
      </Button>
      <h2 className="px-4 pt-2 text-lg font-extrabold text-foreground sm:px-0">{t('candidatures', { count: siennes.length })}</h2>
      <ListeCandidatures offreFixe={o.id} />
      <ConfirmerSuppressionOffre
        offre={aSupprimer ? o : null}
        recues={siennes.length}
        onFermer={() => setASupprimer(false)}
        onSupprimer={(x) =>
          void supprimer(x).then((ok) => {
            if (ok) void navigate({ href: ROUTES.entreprise.offres, replace: true })
          })
        }
      />
      {lue && (
        <FenetrePleinePage ouverte={apercu} onOpenChange={setApercu} titre={t('apercuTitre')} description={t('apercuDescription')} largeur="offre">
          <EnTeteOffre offre={lue} />
          <CorpsOffre offre={lue} />
        </FenetrePleinePage>
      )}
    </div>
  )
}
