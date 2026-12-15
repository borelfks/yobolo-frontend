import { useMemo, useState } from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { addDays, setHours, setMinutes, startOfDay } from 'date-fns'
import { MapPin, MonitorPlay } from 'lucide-react'
import { useCollection } from '@/data'
import { EnTeteCandidat } from '@/modules/emploi/espace-entreprise/components/BlocsEntretien'
import { useMonEntreprise } from '@/modules/emploi/espace-entreprise/hooks/useMonEntreprise'
import { CartePro, EntetePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { Champ, Encadre, ListeDeroulante, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { RadioGroup, RadioGroupCard } from '@/shared/shadcn/radio-group'
import { Textarea } from '@/shared/shadcn/textarea'
import type { FormatEntretien } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'
import { ChoixCreneau } from '@/shared/blocs/ChoixCreneau'
import { etatCandidature, peutProposer, proposerEntretien } from '@/shared/utils/entretiens'
import { allerALErreur } from '@/shared/utils/erreurs'
import { ROUTES } from '@/shared/utils/routes'

/** Jusqu'où l'on peut programmer un entretien (jours), et ses heures : de 7 h à 18 h 30, toutes les demi-heures, du lundi au samedi. */
const JOURS_OUVERTS = 60

/** Les créneaux d'un entretien pour le calendrier (`ChoixCreneau`) : les jours à venir et leurs heures, sans celles déjà passées aujourd'hui. */
function creneauxEntretien(maintenant: Date) {
  return Array.from({ length: JOURS_OUVERTS }, (_, i) => startOfDay(addDays(maintenant, i)))
    .filter((jour) => jour.getDay() !== 0)
    .map((jour) => ({ jour, heures: Array.from({ length: 24 }, (_, k) => setMinutes(setHours(jour, 7 + Math.floor(k / 2)), (k % 2) * 30)).filter((h) => h > maintenant) }))
    .filter((c) => c.heures.length > 0)
}
const FORMATS: { valeur: FormatEntretien; icone: typeof MonitorPlay }[] = [
  { valeur: 'enLigne', icone: MonitorPlay },
  { valeur: 'presentiel', icone: MapPin },
]

/**
 * « Proposer un entretien » (image du client) : le candidat, puis 1. le format
 * (en ligne sur YIBOLO, qu'on rejoint depuis la page de l'entretien, ou en présentiel à une adresse),
 * 2. le jour et l'heure dans un calendrier du mois, et une note facultative ;
 * 3. le récapitulatif ;
 * « Envoyer la proposition » : le candidat est prévenu et doit confirmer. Sert
 * aussi à modifier une proposition (`/entretiens/:id/modifier`).
 */
export function ProposerEntretien() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={3} />}>
      <Formulaire />
    </ChargementDonnees>
  )
}

function Formulaire() {
  const { t } = useTranslation('entreprise', { keyPrefix: 'entretiens' })
  const { t: tc } = useTranslation()
  const navigate = useNavigate()
  const { id } = useParams({ strict: false }) as { id?: string }
  const [params, setParams] = useParametresRecherche()
  const { entreprise, candidatures, offres } = useMonEntreprise()
  const entretiens = useCollection('entretiens')
  const ancien = id ? entretiens.find((e) => e.id === id && e.entrepriseId === entreprise?.id) : undefined
  const candidatureId = ancien?.candidatureId ?? params.get('candidature') ?? ''
  const c = candidatures.find((x) => x.id === candidatureId)
  // On propose un entretien à une candidature nouvelle ou en attente, sans entretien en cours.
  const possibles = candidatures.filter((x) => peutProposer(etatCandidature(x, entretiens)))
  const [maintenant] = useState(() => new Date())
  const schema = useMemo(
    () =>
      z
        .object({
          format: z.enum(['enLigne', 'presentiel']),
          adresse: z.string().trim(),
          quand: z.string().refine((v) => !!v && new Date(v) > new Date(), t('erreurs.creneau')),
          note: z.string().trim().max(500),
        })
        .refine((v) => v.format === 'enLigne' || v.adresse.length >= 5, { path: ['adresse'], message: t('erreurs.adresse') }),
    [t],
  )
  const siege = [entreprise?.adresse, entreprise?.quartier, entreprise?.ville].filter(Boolean).join(', ')
  const { register, handleSubmit, watch, setValue, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      format: ancien?.format ?? ('enLigne' as FormatEntretien),
      adresse: ancien?.adresse ?? siege,
      quand: ancien?.quand ?? '',
      note: ancien?.note ?? '',
    },
  })
  if (!entreprise || (id && !ancien) || (ancien && ancien.statut !== 'propose' && ancien.statut !== 'confirme')) return <MessagePage type="404" />
  const e = formState.errors
  const formatChoisi = watch('format')
  const quand = watch('quand')
  const creneaux = creneauxEntretien(maintenant)
  const offre = offres.find((o) => o.id === c?.offreId)
  const modifie = formState.isDirty || (!ancien && !!c)

  const envoyer = handleSubmit(
    async (v) => {
      if (!c || !offre) return void toast.error(t('erreurs.candidat'))
      try {
        const entretien = await proposerEntretien(c, entreprise, offre, { format: v.format, adresse: v.adresse, quand: v.quand, note: v.note }, ancien)
        toast.success(t(ancien ? 'modifie' : 'envoye', { nom: c.nom }))
        void navigate({ href: ROUTES.entreprise.entretien(entretien.id), ignoreBlocker: true })
      } catch (err) {
        console.error(err)
        toast.error(tc('errors.save'))
      }
    },
    () => allerALErreur(),
  )

  return (
    <form noValidate onSubmit={(ev) => void envoyer(ev)} className="flex flex-col gap-2">
      <EntetePro
        racine={{ label: tc('espacePro.filEntreprise'), to: ROUTES.entreprise.root }}
        miettes={[{ label: t('titre'), to: ROUTES.entreprise.entretiens() }, { label: ancien ? t('modifierTitre') : t('proposerTitre') }]}
        titre={ancien ? t('modifierTitre') : t('proposerTitre')}
        sousTitre={t('proposerSousTitre')}
      />
      <CartePro titre={t('candidat')}>
        {/* Sans candidature dans l'adresse : on choisit le candidat. */}
        {!ancien && (
          <Champ id="e-candidat" label={t('choisirCandidat')} requis>
            <ListeDeroulante
              id="e-candidat"
              valeur={candidatureId}
              onChange={(v) => setParams(new URLSearchParams({ candidature: v }), { replace: true })}
              placeholder={possibles.length ? t('choisirCandidatAide') : t('aucunCandidat')}
              options={possibles.map((x) => ({ value: x.id, label: `${x.nom} · ${offres.find((o) => o.id === x.offreId)?.titre ?? ''}` }))}
            />
          </Champ>
        )}
        {c && <EnTeteCandidat c={c} offre={offre?.titre} />}
      </CartePro>
      <CartePro titre={t('etapes.format')}>
        <RadioGroup value={formatChoisi} onValueChange={(v) => setValue('format', v as FormatEntretien, { shouldDirty: true })} aria-label={t('etapes.format')} className="grid gap-3 sm:grid-cols-2">
          {FORMATS.map(({ valeur, icone: Icone }) => (
            <RadioGroupCard key={valeur} value={valeur}>
              <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-secondary text-muted-foreground group-data-[state=checked]:bg-primary group-data-[state=checked]:text-primary-foreground">
                <Icone className="size-[22px]" aria-hidden />
              </span>
              <b className="text-base">{tc(`emploi.entretiens.formats.${valeur}`)}</b>
            </RadioGroupCard>
          ))}
        </RadioGroup>
        {formatChoisi === 'enLigne' ? (
          <Encadre ton="info">{t('enLigneAide')}</Encadre>
        ) : (
          <Champ id="e-adresse" label={t('adresse')} requis erreur={e.adresse?.message}>
            <Input id="e-adresse" placeholder={t('adresseExemple')} aria-invalid={!!e.adresse || undefined} {...register('adresse')} />
          </Champ>
        )}
      </CartePro>
      <CartePro titre={t('etapes.creneau')}>
        {/* Un calendrier du mois : on choisit le jour, puis l'heure (le même que celui de la Consultation). */}
        <Champ id="e-creneau" label={t('creneau')} requis erreur={e.quand?.message}>
          <ChoixCreneau creneaux={creneaux} valeur={quand ? [quand] : []} onChange={(v) => setValue('quand', v[0] ?? '', { shouldDirty: true, shouldValidate: formState.isSubmitted })} invalide={!!e.quand} vide={t('aucunCreneau')} />
        </Champ>
        <Champ id="e-note" label={t('note')} facultatif>
          <Textarea id="e-note" rows={3} maxLength={500} placeholder={t('noteExemple')} {...register('note')} />
        </Champ>
      </CartePro>
      <CartePro titre={t('etapes.recap')}>
        <p className="text-sm text-foreground-soft">
          {quand ? t('recap', { format: tc(`emploi.entretiens.formats.${formatChoisi}`), date: formaterDate(quand, 'longue'), heure: formaterDate(quand, 'heure') }) : t('recapVide')}
        </p>
        <Encadre ton="info">{t('confirmation')}</Encadre>
      </CartePro>
      <PiedFormulaire modifie={modifie}>
        <Button type="button" variant="outline" onClick={() => void navigate({ href: ancien ? ROUTES.entreprise.entretien(ancien.id) : ROUTES.entreprise.entretiens(), ignoreBlocker: true })}>
          {t('annuler')}
        </Button>
        <Button type="submit" loading={formState.isSubmitting} disabled={!c}>
          {t('envoyer')}
        </Button>
      </PiedFormulaire>
    </form>
  )
}
