import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useVillesDuDecoupage } from '@/data/hooks'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { parseISO } from 'date-fns'
import { Briefcase, Plus } from 'lucide-react'
import { data, useCollection } from '@/data'
import { ConfirmerRetrait } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { CartePro } from '@/shared/blocs/BlocsPro'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { CaseACocher, Champ, ChampTexte, ListeDeroulante } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Textarea } from '@/shared/shadcn/textarea'
import type { ExperienceConsultant } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'

/** Un mois des données (« 2016-01 ») écrit dans la langue choisie (« janv. 2016 »). */
const mois = (m: string) => formaterDate(parseISO(`${m}-01`), 'moisAnnee')
const ANNEE = new Date().getFullYear()
const ANNEES = Array.from({ length: ANNEE - 1969 }, (_, i) => String(ANNEE - i))
const MOIS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'))

/** Mon profil › Expériences : son parcours, du plus récent au plus ancien ; ajouter (fenêtre), retirer. */
export function ExperiencesProfil({ expertId }: { expertId: string }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'profil.experiences' })
  const { t: tr } = useTranslation('consultant')
  const { t: tc } = useTranslation()
  const experiences = useCollection('experiencesConsultant')
    .filter((x) => x.expertId === expertId)
    .toSorted((a, b) => b.debut.localeCompare(a.debut))
  const [ajout, setAjout] = useState(false)
  const [aRetirer, setARetirer] = useState<ExperienceConsultant | null>(null)
  const retirer = async (x: ExperienceConsultant) => {
    setARetirer(null)
    try {
      await data.remove('experiencesConsultant', x.id)
      toast.success(t('retiree'))
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }
  return (
    <CartePro
      titre={t('titre')}
      description={t('description')}
      action={
        <Button size="md" onClick={() => setAjout(true)}>
          <Plus aria-hidden /> {t('ajouter')}
        </Button>
      }
    >
      {experiences.length === 0 ? (
        <p className="border-t border-border pt-3.5 text-sm text-muted-foreground">{t('vide')}</p>
      ) : (
        experiences.map((x) => (
          <article key={x.id} className="flex gap-3 border-t border-border py-3.5">
            <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-wash text-primary">
              <Briefcase className="size-5" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <b className="text-base break-words text-foreground">{x.poste}</b>
              <span className="text-sm font-semibold break-words text-foreground-soft">
                {x.organisation} · {x.ville}
              </span>
              <span className="text-meta text-muted-foreground">{t('periode', { debut: mois(x.debut), fin: x.fin ? mois(x.fin) : t('aujourdhui') })}</span>
              <p className="text-sm break-words text-muted-foreground">{x.description}</p>
            </span>
            <Button variant="ghost" size="sm" className="self-start text-destructive" onClick={() => setARetirer(x)}>
              {t('retirer')}
            </Button>
          </article>
        ))
      )}
      {ajout && <FenetreExperience expertId={expertId} onFermer={() => setAjout(false)} />}
      <ConfirmerRetrait
        ouverte={!!aRetirer}
        titre={t('retirerTitre')}
        texte={t('retirerTexte', { titre: aRetirer?.poste ?? '' })}
        garder={tr('garder')}
        retirer={t('retirer')}
        onFermer={() => setARetirer(null)}
        onConfirmer={() => aRetirer && void retirer(aRetirer)}
      />
    </CartePro>
  )
}

/** « Ajouter une expérience » : poste, organisation, ville, début et fin (mois, année) ou « J’occupe toujours ce poste », description. */
function FenetreExperience({ expertId, onFermer }: { expertId: string; onFermer: () => void }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'profil.experiences' })
  const { t: tc } = useTranslation()
  const schema = useMemo(
    () =>
      z
        .object({
          poste: z.string().trim().min(2, t('erreurs.poste')),
          organisation: z.string().trim().min(2, t('erreurs.organisation')),
          ville: z.string().trim().min(2, t('erreurs.ville')),
          debutMois: z.string().min(1, t('erreurs.debut')),
          debutAnnee: z.string().min(1, t('erreurs.debut')),
          actuel: z.boolean(),
          finMois: z.string(),
          finAnnee: z.string(),
          description: z.string().trim().min(10, t('erreurs.description')),
        })
        .refine((v) => v.actuel || (v.finMois && v.finAnnee && `${v.finAnnee}-${v.finMois}` >= `${v.debutAnnee}-${v.debutMois}`), { path: ['finMois'], message: t('erreurs.fin') }),
    [t],
  )
  const { register, handleSubmit, watch, setValue, formState } = useForm({ resolver: zodResolver(schema), mode: 'onTouched', defaultValues: { poste: '', organisation: '', ville: '', debutMois: '', debutAnnee: '', actuel: false, finMois: '', finAnnee: '', description: '' } })
  const e = formState.errors
  const v = watch()
  // La ville : une des villes du découpage géographique, cherchée dans la liste (2026-12-28).
  const villes = useVillesDuDecoupage()
  const valider = formState.isSubmitted
  const ajouter = handleSubmit(async (x) => {
    try {
      await data.create('experiencesConsultant', { expertId, poste: x.poste.trim(), organisation: x.organisation.trim(), ville: x.ville.trim(), debut: `${x.debutAnnee}-${x.debutMois}`, fin: x.actuel ? undefined : `${x.finAnnee}-${x.finMois}`, description: x.description.trim() }, 'xp')
      toast.success(t('ajoutee'))
      onFermer()
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  })
  const optionsMois = MOIS.map((m) => ({ value: m, label: formaterDate(new Date(2000, Number(m) - 1, 1), 'mois') }))
  const optionsAnnees = ANNEES.map((a) => ({ value: a, label: a }))
  const choisir = (champ: 'debutMois' | 'debutAnnee' | 'finMois' | 'finAnnee') => (x: string) => setValue(champ, x, { shouldValidate: valider })
  return (
    <Fenetre
      ouverte
      onFermer={onFermer}
      titre={t('fenetre.titre')}
      sousTitre={t('fenetre.sousTitre')}
      pied={
        <>
          <Button variant="secondary" onClick={onFermer}>
            {t('fenetre.annuler')}
          </Button>
          <Button onClick={() => void ajouter()} loading={formState.isSubmitting}>
            {t('fenetre.ajouter')}
          </Button>
        </>
      }
    >
      <form noValidate onSubmit={(ev) => void ajouter(ev)} className="grid gap-4 sm:grid-cols-2">
        <Champ id="xp-poste" label={t('fenetre.poste')} requis erreur={e.poste?.message} className="sm:col-span-2">
          <ChampTexte id="xp-poste" maxLength={120} placeholder={t('fenetre.posteExemple')} aria-invalid={!!e.poste || undefined} {...register('poste')} />
        </Champ>
        <Champ id="xp-organisation" label={t('fenetre.organisation')} requis erreur={e.organisation?.message}>
          <ChampTexte id="xp-organisation" maxLength={120} aria-invalid={!!e.organisation || undefined} {...register('organisation')} />
        </Champ>
        <Champ id="xp-ville" label={t('fenetre.ville')} requis erreur={e.ville?.message}>
          <ListeDeroulante id="xp-ville" valeur={v.ville} onChange={(x) => setValue('ville', x, { shouldValidate: valider })} options={villes} placeholder={t('fenetre.villeChoisir')} recherche={t('fenetre.villeRecherche')} invalide={!!e.ville} grand />
        </Champ>
        <Champ id="xp-debut" label={t('fenetre.debut')} requis erreur={e.debutMois?.message ?? e.debutAnnee?.message} className="sm:col-span-2">
          <div className="grid grid-cols-2 gap-2">
            <ListeDeroulante id="xp-debut" valeur={v.debutMois} onChange={choisir('debutMois')} options={optionsMois} placeholder={t('fenetre.mois')} ariaLabel={`${t('fenetre.debut')} : ${t('fenetre.mois')}`} invalide={!!e.debutMois} grand />
            <ListeDeroulante valeur={v.debutAnnee} onChange={choisir('debutAnnee')} options={optionsAnnees} placeholder={t('fenetre.annee')} ariaLabel={`${t('fenetre.debut')} : ${t('fenetre.annee')}`} invalide={!!e.debutAnnee} grand />
          </div>
        </Champ>
        <CaseACocher label={t('fenetre.actuel')} checked={v.actuel} onCheckedChange={(c) => setValue('actuel', c === true, { shouldValidate: valider })} className="sm:col-span-2" />
        {!v.actuel && (
          <Champ id="xp-fin" label={t('fenetre.fin')} requis erreur={e.finMois?.message} className="sm:col-span-2">
            <div className="grid grid-cols-2 gap-2">
              <ListeDeroulante id="xp-fin" valeur={v.finMois} onChange={choisir('finMois')} options={optionsMois} placeholder={t('fenetre.mois')} ariaLabel={`${t('fenetre.fin')} : ${t('fenetre.mois')}`} invalide={!!e.finMois} grand />
              <ListeDeroulante valeur={v.finAnnee} onChange={choisir('finAnnee')} options={optionsAnnees} placeholder={t('fenetre.annee')} ariaLabel={`${t('fenetre.fin')} : ${t('fenetre.annee')}`} invalide={!!e.finMois} grand />
            </div>
          </Champ>
        )}
        <Champ id="xp-description" label={t('fenetre.description')} requis aide={t('fenetre.descriptionAide')} erreur={e.description?.message} className="sm:col-span-2">
          <Textarea id="xp-description" rows={3} maxLength={600} aria-invalid={!!e.description || undefined} {...register('description')} />
        </Champ>
      </form>
    </Fenetre>
  )
}
