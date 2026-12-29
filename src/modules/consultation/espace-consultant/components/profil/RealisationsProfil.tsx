import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { CircleCheck, Plus, Trophy } from 'lucide-react'
import { data, useCollection } from '@/data'
import { ConfirmerRetrait } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { CartePro } from '@/shared/blocs/BlocsPro'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Champ, ChampTexte, ListeDeroulante, ListeEtiquettes } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Textarea } from '@/shared/shadcn/textarea'
import type { PrestationDemande, RealisationConsultant } from '@/shared/types'
import { PRESTATIONS_DEMANDE } from '@/shared/utils/consultation'
import { useMotsClesDomaines } from '@/shared/hooks/useMotsClesDomaines'

const ANNEE = new Date().getFullYear()
const ANNEES = Array.from({ length: 30 }, (_, i) => String(ANNEE - i))

/** Mon profil › Réalisations : les missions qu'il met en avant sur sa page (onglet « Réalisations ») ; ajouter (fenêtre), retirer. */
export function RealisationsProfil({ expertId }: { expertId: string }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'profil.realisations' })
  const { t: tr } = useTranslation('consultant')
  const { t: tc } = useTranslation()
  const realisations = useCollection('realisationsConsultant')
    .filter((x) => x.expertId === expertId)
    .toSorted((a, b) => b.annee.localeCompare(a.annee))
  const [ajout, setAjout] = useState(false)
  const [aRetirer, setARetirer] = useState<RealisationConsultant | null>(null)
  const retirer = async (x: RealisationConsultant) => {
    setARetirer(null)
    try {
      await data.remove('realisationsConsultant', x.id)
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
      {realisations.length === 0 ? (
        <p className="border-t border-border pt-3.5 text-sm text-muted-foreground">{t('vide')}</p>
      ) : (
        realisations.map((r) => (
          <article key={r.id} className="flex gap-3 border-t border-border py-3.5">
            <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-wash text-primary">
              <Trophy className="size-5" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <b className="text-base break-words text-foreground">{r.titre}</b>
              <span className="text-meta text-muted-foreground">{[r.client, r.secteur, r.annee].join(' · ')}</span>
              <p className="text-sm break-words text-foreground-soft">{r.description}</p>
              {r.resultats.length > 0 && (
                <ul className="flex flex-col gap-1">
                  {r.resultats.map((x) => (
                    <li key={x} className="flex items-start gap-1.5 text-sm text-foreground-soft">
                      <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                      {x}
                    </li>
                  ))}
                </ul>
              )}
            </span>
            <Button variant="ghost" size="sm" className="self-start text-destructive" onClick={() => setARetirer(r)}>
              {t('retirer')}
            </Button>
          </article>
        ))
      )}
      {ajout && <FenetreRealisation expertId={expertId} onFermer={() => setAjout(false)} />}
      <ConfirmerRetrait
        ouverte={!!aRetirer}
        titre={t('retirerTitre')}
        texte={t('retirerTexte', { titre: aRetirer?.titre ?? '' })}
        garder={tr('garder')}
        retirer={t('retirer')}
        onFermer={() => setARetirer(null)}
        onConfirmer={() => aRetirer && void retirer(aRetirer)}
      />
    </CartePro>
  )
}

/** « Ajouter une réalisation » : intitulé, client, domaine (un des siens), type de mission, secteur, année, ce qu'il a fait, résultats. */
function FenetreRealisation({ expertId, onFermer }: { expertId: string; onFermer: () => void }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'profil.realisations' })
  const { t: tc } = useTranslation()
  const moi = useCollection('experts').find((x) => x.id === expertId)
  const domaines = useCollection('domainesExpertise').filter((d) => moi?.domaines.includes(d.id))
 const motsDomaine = useMotsClesDomaines()
  const schema = useMemo(
    () =>
      z.object({
        titre: z.string().trim().min(3, t('erreurs.intitule')),
        client: z.string().trim().min(2, t('erreurs.client')),
        domaine: z.string().min(1, t('erreurs.domaine')),
        prestation: z.string().min(1, t('erreurs.prestation')),
        secteur: z.string().trim().min(2, t('erreurs.secteur')),
        annee: z.string().min(4),
        description: z.string().trim().min(10, t('erreurs.description')),
        resultats: z.array(z.string()),
      }),
    [t],
  )
  const { register, handleSubmit, watch, setValue, formState } = useForm({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { titre: '', client: '', domaine: domaines.length === 1 ? domaines[0].id : '', prestation: '', secteur: '', annee: String(ANNEE), description: '', resultats: [] as string[] },
  })
  const e = formState.errors
  const v = watch()
  const ajouter = handleSubmit(async (x) => {
    try {
      await data.create(
        'realisationsConsultant',
        { expertId, titre: x.titre.trim(), client: x.client.trim(), domaine: x.domaine, prestation: x.prestation as PrestationDemande, secteur: x.secteur.trim(), annee: x.annee, description: x.description.trim(), resultats: x.resultats },
        'rea',
      )
      toast.success(t('ajoutee'))
      onFermer()
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  })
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
        <Champ id="rea-titre" label={t('fenetre.intitule')} requis erreur={e.titre?.message} className="sm:col-span-2">
          <ChampTexte id="rea-titre" maxLength={140} placeholder={t('fenetre.intituleExemple')} aria-invalid={!!e.titre || undefined} {...register('titre')} />
        </Champ>
        <Champ id="rea-client" label={t('fenetre.client')} requis erreur={e.client?.message} className="sm:col-span-2">
          <ChampTexte id="rea-client" maxLength={100} placeholder={t('fenetre.clientExemple')} aria-invalid={!!e.client || undefined} {...register('client')} />
        </Champ>
        <Champ id="rea-domaine" label={t('fenetre.domaine')} requis erreur={e.domaine?.message} className="sm:col-span-2">
          <ListeDeroulante
            id="rea-domaine"
            recherche={tc('formulaire.rechercherDomaine')}
            valeur={v.domaine}
            onChange={(x) => setValue('domaine', x, { shouldValidate: true })}
            options={domaines.map((d) => ({ value: d.id, label: d.nom, motsCles: motsDomaine(d.id) }))}
            placeholder={t('fenetre.domaineChoisir')}
            invalide={!!e.domaine}
            grand
          />
        </Champ>
        <Champ id="rea-prestation" label={t('fenetre.prestation')} requis erreur={e.prestation?.message} className="sm:col-span-2">
          <ListeDeroulante
            id="rea-prestation"
            valeur={v.prestation}
            onChange={(x) => setValue('prestation', x, { shouldValidate: true })}
            options={PRESTATIONS_DEMANDE.map((x) => ({ value: x, label: tc(`consultation.prestationsService.${x}`) }))}
            placeholder={t('fenetre.prestationChoisir')}
            invalide={!!e.prestation}
            grand
          />
        </Champ>
        <Champ id="rea-secteur" label={t('fenetre.secteur')} requis erreur={e.secteur?.message}>
          <ChampTexte id="rea-secteur" maxLength={60} aria-invalid={!!e.secteur || undefined} {...register('secteur')} />
        </Champ>
        <Champ id="rea-annee" label={t('fenetre.annee')} requis>
          <ListeDeroulante id="rea-annee" valeur={v.annee} onChange={(x) => setValue('annee', x)} options={ANNEES.map((a) => ({ value: a, label: a }))} grand />
        </Champ>
        <Champ id="rea-description" label={t('fenetre.description')} requis erreur={e.description?.message} className="sm:col-span-2">
          <Textarea id="rea-description" rows={3} maxLength={600} aria-invalid={!!e.description || undefined} {...register('description')} />
        </Champ>
        <Champ id="rea-resultats" label={t('fenetre.resultats')} facultatif aide={t('fenetre.resultatsAide')} className="sm:col-span-2">
          <ListeEtiquettes id="rea-resultats" valeurs={v.resultats} onChange={(x) => setValue('resultats', x)} placeholder={t('fenetre.resultatsExemple')} />
        </Champ>
      </form>
    </Fenetre>
  )
}
