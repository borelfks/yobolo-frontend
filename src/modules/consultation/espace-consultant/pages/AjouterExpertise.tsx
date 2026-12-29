import { useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { FileText, X } from 'lucide-react'
import { data } from '@/data'
import { useDomainesActivite } from '@/data/hooks'
import { EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { BoutonFichier, CartePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { BarreEtapes, Champ, ChampTexte, Encadre, ListeDeroulante, ListeEtiquettes, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Textarea } from '@/shared/shadcn/textarea'
import type { NiveauExpertise } from '@/shared/types'
import { NIVEAUX_EXPERTISE } from '@/shared/utils/consultation'
import { joindreFichier, TAILLE_MAX_DOCUMENT, tailleFichier } from '@/shared/utils/fichiers'
import { ROUTES } from '@/shared/utils/routes'
import { useMotsClesDomaines } from '@/shared/hooks/useMotsClesDomaines'
import { allerALErreur } from '@/shared/utils/erreurs'

const ETAPES = ['detail', 'competences', 'justificatifs', 'validation'] as const
const CHAMPS_ETAPE = [['titre', 'domaine', 'niveau', 'annees', 'description'], ['competences'], ['justificatifs'], []] as const

/**
 * « Ajouter une expertise » (canevas, page 5) en 4 étapes : Détail,
 * Compétences, Justificatifs, Validation. Envoyée « En attente » à YIBOLO,
 * qui la vérifie ; vérifiée, elle paraît sur sa page publique.
 */
export function AjouterExpertise() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={1} />}>
      <Ajout />
    </ChargementDonnees>
  )
}

function Ajout() {
  const { t } = useTranslation('consultant', { keyPrefix: 'expertise' })
  const { t: tp } = useTranslation('consultant', { keyPrefix: 'profil' })
  const { t: tc } = useTranslation()
  const moi = useMoiConsultant()
  const domaines = useDomainesActivite()
 const motsDomaine = useMotsClesDomaines()
  const navigate = useNavigate()
  const [etape, setEtape] = useState(0)
  const schema = useMemo(
    () =>
      z.object({
        titre: z.string().trim().min(3, t('erreurs.titre')),
        domaine: z.string().min(1, t('erreurs.domaine')),
        niveau: z.string().min(1, t('erreurs.niveau')),
        annees: z.string().refine((v) => /^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 50, t('erreurs.annees')),
        description: z.string().trim().min(20, t('erreurs.description')),
        competences: z.array(z.string()).min(1, t('erreurs.competences')).max(10, t('erreurs.competences')),
        justificatifs: z.array(z.custom<File>((f) => f instanceof File)).min(1, t('erreurs.justificatifs')),
      }),
    [t],
  )
  const { register, handleSubmit, watch, setValue, trigger, formState } = useForm({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { titre: '', domaine: '', niveau: '', annees: '', description: '', competences: [] as string[], justificatifs: [] as File[] },
  })
  const e = formState.errors
  const v = watch()
  const modifie = !!(v.titre || v.domaine || v.description || v.competences.length || v.justificatifs.length)
  if (!moi) return <MessagePage type="404" />

  const suivant = async () => {
    if (await trigger([...CHAMPS_ETAPE[etape]] as never)) setEtape((x) => x + 1)
  }
  const ajouterFichier = (f: File) => {
    if (f.size > TAILLE_MAX_DOCUMENT) return void toast.error(t('erreurs.tropLourd'))
    setValue('justificatifs', [...v.justificatifs, f], { shouldValidate: true })
  }
  const envoyer = handleSubmit(async (x) => {
    try {
      const justificatifs = await Promise.all(x.justificatifs.map(async (f) => ({ nom: f.name, fichierId: (await joindreFichier(f)).id })))
      await data.create('expertisesConsultant', { expertId: moi.id, titre: x.titre.trim(), domaine: x.domaine, niveau: x.niveau as NiveauExpertise, annees: Number(x.annees), competences: x.competences, description: x.description.trim(), justificatifs, statut: 'En attente', le: new Date().toISOString() }, 'exp')
      toast.success(t('envoyee'))
      void navigate({ href: ROUTES.espaceConsultant.profil('expertises'), ignoreBlocker: true })
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }, () => allerALErreur())
  const nomDomaine = domaines.find((d) => d.id === v.domaine)?.nom ?? ''

  return (
    <div className="flex flex-col gap-2">
      <EnteteEspace titre={t('titre')} sousTitre={t('sousTitre')} miettes={[{ label: tp('titre'), to: ROUTES.espaceConsultant.profil('expertises') }, { label: t('titre') }]} />
      <form noValidate onSubmit={(ev) => void (etape === 3 ? envoyer(ev) : (ev.preventDefault(), suivant()))}>
        <CartePro>
          <BarreEtapes nombre={4} courante={etape} noms={ETAPES.map((x) => t(`etapes.${x}`))} />
          {etape === 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Champ id="x-titre" label={t('champs.titre')} requis erreur={e.titre?.message} className="sm:col-span-2">
                <ChampTexte id="x-titre" maxLength={120} placeholder={t('champs.titreExemple')} aria-invalid={!!e.titre || undefined} {...register('titre')} />
              </Champ>
              <Champ id="x-domaine" label={t('champs.domaine')} requis erreur={e.domaine?.message}>
                <ListeDeroulante recherche={tc('formulaire.rechercherDomaine')} id="x-domaine" valeur={v.domaine} onChange={(x) => setValue('domaine', x, { shouldValidate: true })} options={domaines.map((d) => ({ value: d.id, label: d.nom, motsCles: motsDomaine(d.id) }))} placeholder={tp('infos.choisir')} invalide={!!e.domaine} grand />
              </Champ>
              <Champ id="x-niveau" label={t('champs.niveau')} requis erreur={e.niveau?.message}>
                <ListeDeroulante id="x-niveau" valeur={v.niveau} onChange={(x) => setValue('niveau', x, { shouldValidate: true })} options={NIVEAUX_EXPERTISE.map((n) => ({ value: n, label: tc(`consultation.niveaux.${n}`) }))} placeholder={tp('infos.choisir')} invalide={!!e.niveau} grand />
              </Champ>
              <Champ id="x-annees" label={t('champs.annees')} requis erreur={e.annees?.message}>
                <ChampTexte id="x-annees" inputMode="numeric" maxLength={2} aria-invalid={!!e.annees || undefined} {...register('annees')} />
              </Champ>
              <Champ id="x-description" label={t('champs.description')} requis aide={t('champs.descriptionAide')} erreur={e.description?.message} className="sm:col-span-2">
                <Textarea id="x-description" rows={4} maxLength={600} aria-invalid={!!e.description || undefined} {...register('description')} />
              </Champ>
            </div>
          )}
          {etape === 1 && (
            <Champ id="x-competences" label={t('champs.competences')} requis aide={t('champs.competencesAide')} erreur={e.competences?.message}>
              <ListeEtiquettes id="x-competences" valeurs={v.competences} onChange={(x) => setValue('competences', x.slice(0, 10), { shouldValidate: true })} placeholder={t('champs.competencesExemple')} invalide={!!e.competences} />
            </Champ>
          )}
          {etape === 2 && (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">
                {t('champs.justificatifsAide')} {t('champs.formats')}
              </p>
              {v.justificatifs.map((f, i) => (
                <span key={`${f.name}-${i}`} className="flex items-center justify-between gap-3 rounded-md border border-border bg-muted px-3 py-2.5 text-sm font-semibold">
                  <span className="flex min-w-0 items-center gap-2">
                    <FileText className="size-4 shrink-0 text-destructive" aria-hidden />
                    <span className="truncate">{f.name}</span>
                    <span className="shrink-0 font-normal text-muted-foreground">{tailleFichier(f.size)}</span>
                  </span>
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={t('champs.retirer', { nom: f.name })} onClick={() => setValue('justificatifs', v.justificatifs.filter((_, j) => j !== i), { shouldValidate: true })}>
                    <X />
                  </Button>
                </span>
              ))}
              <BoutonFichier label={t('champs.ajouterJustificatif')} accept=".pdf,.jpg,.jpeg,.png" onFichier={ajouterFichier} className="self-start" invalide={!!e.justificatifs} />
              {e.justificatifs && <p className="text-xs font-semibold text-destructive">{e.justificatifs.message}</p>}
            </div>
          )}
          {etape === 3 && (
            <dl className="flex flex-col">
              {[
                [t('recap.expertise'), v.titre],
                [t('recap.domaineNiveau'), [nomDomaine, v.niveau ? tc(`consultation.niveaux.${v.niveau as NiveauExpertise}`) : ''].filter(Boolean).join(' · ')],
                [t('recap.annees'), v.annees],
                [t('recap.competences'), v.competences.join(', ')],
                [t('champs.justificatifs'), t('recap.justificatifs', { count: v.justificatifs.length })],
              ].map(([cle, valeur]) => (
                <div key={cle} className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 border-t border-border py-2.5 text-sm first:border-t-0">
                  <dt className="text-muted-foreground">{cle}</dt>
                  <dd className="font-semibold break-words text-foreground">{valeur}</dd>
                </div>
              ))}
              <Encadre ton="info" className="mt-2">
                {t('info')}
              </Encadre>
            </dl>
          )}
          <PiedFormulaire modifie={modifie}>
            <Button type="button" variant="secondary" onClick={() => (etape > 0 ? setEtape(etape - 1) : void navigate({ href: ROUTES.espaceConsultant.profil('expertises') }))}>
              {etape > 0 ? t('precedent') : t('annuler')}
            </Button>
            <Button type="submit" loading={formState.isSubmitting}>
              {etape === 3 ? t('envoyer') : t('continuer')}
            </Button>
          </PiedFormulaire>
        </CartePro>
      </form>
    </div>
  )
}
