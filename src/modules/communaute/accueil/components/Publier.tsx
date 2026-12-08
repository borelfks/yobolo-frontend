import { useMemo, useRef, useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { ArrowLeft, ChevronDown, FileText, Hash, ImagePlus, Play, Tags, Video, X } from 'lucide-react'
import { data } from '@/data'
import { useDomainesExpertise, useSujetsPublication } from '@/data/hooks'
import { DOMAINES_MAX, FORMATS, IMAGES_MAX, LIMITES, SUJETS_MAX, TEXTE_MAX, TITRE_MAX } from '@/modules/communaute/accueil/accueilPublier'
import { Carte, PhotoRonde } from '@/modules/communaute/accueil/components/Carte'
import { EditeurRiche } from '@/modules/communaute/accueil/components/TexteEnrichi'
import { useMaFiche } from '@/modules/communaute/accueil/hooks/useMaFiche'
import { longueur, texteBrut } from '@/shared/utils/texteEnrichi'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { Button } from '@/shared/shadcn/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/shared/shadcn/dialog'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/shadcn/tooltip'
import type { Expert, MediaPublication, Publication } from '@/shared/types'
import { statutConsultant } from '@/shared/utils/consultation'
import { lireFichier, tailleFichier } from '@/shared/utils/fichiers'

type TypeMedia = MediaPublication['type']

/** Les couleurs des trois médias (icônes de la carte et de la barre « Ajouter à votre publication »), comme sur Facebook. */
const TONS: Record<TypeMedia, string> = { image: 'text-success', video: 'text-primary', document: 'text-destructive' }
const ICONES: Record<TypeMedia, typeof ImagePlus> = { image: ImagePlus, video: Video, document: FileText }

/**
 * « Que voulez-vous partager ? » (en tête du fil, comme la carte de Facebook,
 * décision du 2026-12-08) : seuls les consultants vérifiés publient. Photo,
 * Vidéo, Document ouvrent la fenêtre sur le choix du fichier. Avant la
 * vérification, la carte dit pourquoi ; rien pour les autres comptes.
 */
export function CartePublier() {
  const { t } = useTranslation('accueil', { keyPrefix: 'publier' })
  const { account } = useSession()
  const { fiche, peutPublier } = useMaFiche()
  const [ouverte, setOuverte] = useState<{ choisir?: TypeMedia } | null>(null)
  if (!account || !fiche) return null
  const prenom = account.prenom ?? account.name.split(' ')[0]
  return (
    <Carte className="flex flex-col px-4 pt-3 pb-1.5">
      <div className="flex items-center gap-2.5 pb-3">
        <PhotoRonde src={account.avatar || fiche.photo || undefined} nom={account.name} className="size-10" />
        <button
          type="button"
          disabled={!peutPublier}
          onClick={() => setOuverte({})}
          className="flex h-10 min-w-0 flex-1 items-center rounded-full bg-secondary px-4 text-left text-base text-muted-foreground transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed"
        >
          <span className="truncate">{t('invite', { prenom })}</span>
        </button>
      </div>
      {peutPublier ? (
        <div className="flex border-t border-border pt-1.5">
          {(['image', 'video', 'document'] as const).map((type) => {
            const Icone = ICONES[type]
            return (
              <Button key={type} variant="ghost" className="h-10 flex-1 gap-2 rounded-md px-2 font-semibold text-foreground-soft hover:bg-accent" onClick={() => setOuverte({ choisir: type })}>
                <Icone aria-hidden className={`size-6 ${TONS[type]}`} />
                {t(type === 'image' ? 'photo' : type)}
              </Button>
            )
          })}
        </div>
      ) : (
        <p className="mb-1.5 rounded-md bg-warning-soft px-3.5 py-2.5 text-sm font-medium text-foreground-soft">{t(statutConsultant(fiche) === 'Refusé' ? 'refuse' : 'attente')}</p>
      )}
      {peutPublier && ouverte && <EditeurPublication fiche={fiche} choisir={ouverte.choisir} onFermer={() => setOuverte(null)} />}
    </Carte>
  )
}

/** Une vignette de média : l'image (« À la une » pour la première) ou la vidéo, avec sa croix ronde. */
function VignetteMedia({ m, premiere, onRetirer, haute, className }: { m: MediaPublication; premiere: boolean; onRetirer: () => void; haute?: boolean; className?: string }) {
  const { t } = useTranslation('accueil', { keyPrefix: 'publier' })
  return (
    <div className={`relative min-w-0 overflow-hidden bg-muted ${className ?? ''}`}>
      {m.type === 'image' ? (
        <img src={m.src} alt="" className={`w-full object-cover ${haute ? 'aspect-[16/10]' : 'aspect-square'}`} />
      ) : (
        <span className="grid aspect-video w-full place-items-center bg-foreground text-card">
          <span className="flex flex-col items-center gap-1.5">
            <Play className="size-9 fill-current" aria-hidden />
            <span className="max-w-48 truncate text-xs font-semibold">{m.nom}</span>
          </span>
        </span>
      )}
      {premiere && m.type === 'image' && <span className="absolute bottom-2 left-2 rounded-full bg-card px-2.5 py-0.5 text-xs font-bold text-foreground shadow-thumb">{t('aLaUne')}</span>}
      <Button type="button" size="icon-sm" variant="secondary" aria-label={t('retirer', { nom: m.nom })} onClick={onRetirer} className="absolute top-2 right-2 size-8 rounded-full bg-card/95 shadow-thumb">
        <X className="size-4" />
      </Button>
    </div>
  )
}

/**
 * « Créer une publication », comme la fenêtre de Facebook (canevas du
 * 2026-12-08) : une fenêtre centrée de 560 px (toute la page sur téléphone),
 * titre centré et croix ronde ; l'auteur, et sous son nom la pastille des
 * domaines qui ouvre l'écran « Domaines et sujets » ; un titre facultatif et
 * le texte enrichi ; l'aperçu des images ou de la vidéo, le document PDF ;
 * « Ajouter à votre publication » (Photo, Vidéo, Document, Sujets) ;
 * « Enregistrer le brouillon » et « Publier ». Une publication en ligne se modifie.
 */
export function EditeurPublication({ fiche, publication, choisir, onFermer }: { fiche: Expert; publication?: Publication; choisir?: TypeMedia; onFermer: () => void }) {
  const { t } = useTranslation('accueil', { keyPrefix: 'publier' })
  const { account } = useSession()
  const domaines = useDomainesExpertise()
  const sujets = useSujetsPublication()
  const enLigne = publication?.statut === 'publiee'
  const schema = useMemo(
    () =>
      z.object({
        titre: z.string().trim().max(TITRE_MAX, t('erreurs.titre')),
        texte: z
          .string()
          .refine((v) => texteBrut(v).trim().length >= 20, t('erreurs.texte'))
          .refine((v) => v.length <= TEXTE_MAX, t('erreurs.texteMax')),
        domaines: z.array(z.string()).min(1, t('erreurs.domaines')).max(DOMAINES_MAX, t('erreurs.domainesMax')),
        sujets: z.array(z.string()).max(SUJETS_MAX, t('erreurs.sujets')),
      }),
    [t],
  )
  const depart = { titre: publication?.titre ?? '', texte: publication?.texte ?? '', domaines: publication?.domaines ?? fiche.domaines.slice(0, DOMAINES_MAX), sujets: publication?.sujets ?? [] }
  const { register, watch, setValue, handleSubmit, getValues, setError, formState } = useForm({ resolver: zodResolver(schema), defaultValues: depart })
  const [medias, setMedias] = useState<MediaPublication[]>(publication?.medias ?? [])
  const [erreurMedia, setErreurMedia] = useState('')
  const [envoi, setEnvoi] = useState<'publier' | 'brouillon' | null>(null)
  const [ecran, setEcran] = useState<'publication' | 'classement'>('publication')
  const champs = { image: useRef<HTMLInputElement>(null), video: useRef<HTMLInputElement>(null), document: useRef<HTMLInputElement>(null) }
  const [aChoisir, setAChoisir] = useState(choisir)
  const e = formState.errors
  const valider = formState.isSubmitted
  const { mots, minutes } = longueur(watch('texte'))
  const choixDomaines = watch('domaines')
  const choixSujets = watch('sujets')
  const images = medias.filter((m) => m.type === 'image')
  const video = medias.find((m) => m.type === 'video')
  const document = medias.find((m) => m.type === 'document')
  const prenom = account?.prenom ?? fiche.nom.split(' ')[0]
  const nomDomaines = choixDomaines.map((id) => domaines.find((d) => d.id === id)?.nom ?? id).join(', ')

  const ajouter = async (type: TypeMedia, fichiers: FileList | null) => {
    if (!fichiers?.length) return
    setErreurMedia('')
    const liste = [...fichiers]
    const formats = FORMATS[type].split(',')
    if (liste.some((f) => !formats.includes(f.type))) return setErreurMedia(t(`erreurs.format.${type}`))
    if (liste.some((f) => f.size > LIMITES[type])) return setErreurMedia(t(`erreurs.taille.${type}`))
    if (type === 'image' && images.length + liste.length > IMAGES_MAX) return setErreurMedia(t('erreurs.imagesMax'))
    const nouveaux: MediaPublication[] = []
    for (const f of type === 'image' ? liste : liste.slice(0, 1)) nouveaux.push({ type, src: await lireFichier(f), nom: f.name, taille: f.size })
    setMedias((m) => (type === 'image' ? [...m, ...nouveaux] : [...m.filter((x) => x.type !== type), ...nouveaux]))
  }
  const envoyer = (brouillon: boolean) =>
    handleSubmit(
      async (v) => {
        setEnvoi(brouillon ? 'brouillon' : 'publier')
        try {
          const maintenant = new Date().toISOString()
          const contenu = { titre: v.titre || undefined, texte: v.texte, domaines: v.domaines, sujets: v.sujets, medias }
          if (publication) {
            await data.update('publications', publication.id, { ...contenu, ...(enLigne ? { modifieeLe: maintenant } : brouillon ? {} : { statut: 'publiee' as const, publieeLe: maintenant }) })
          } else {
            await data.create('publications', { ...contenu, auteurType: 'expert', auteurId: fiche.id, publieeLe: maintenant, jaimes: 0, commentaires: 0, lectures: 0, statut: brouillon ? 'brouillon' : 'publiee' }, 'pub')
          }
          toast.success(enLigne ? t('modifiee') : brouillon ? t('brouillonEnregistre') : t('publiee'))
          onFermer()
        } catch (err) {
          console.error(err)
          toast.error(t('echec'))
        } finally {
          setEnvoi(null)
        }
      },
      (erreurs) => {
        // Un domaine manquant : on ouvre l'écran « Domaines et sujets ».
        if (erreurs.domaines || erreurs.sujets) setEcran('classement')
        if (!brouillon) return
        const { titre, texte } = getValues()
        if (!titre.trim() && !texteBrut(texte).trim()) setError('texte', { message: t('erreurs.brouillon') })
      },
    )()
  const choisirFichier = (type: TypeMedia) => champs[type].current?.click()
  const champFichier = (type: TypeMedia) => (
    <input
      ref={champs[type]}
      type="file"
      accept={FORMATS[type]}
      multiple={type === 'image'}
      hidden
      aria-label={t(type === 'image' ? 'ajouterImages' : type === 'video' ? 'ajouterVideo' : 'ajouterDocument')}
      onChange={(ev) => void ajouter(type, ev.target.files).finally(() => (ev.target.value = ''))}
    />
  )
  const outilMedia = (type: TypeMedia, desactive: boolean) => {
    const Icone = ICONES[type]
    const libelle = t(type === 'image' ? 'ajouterImages' : type === 'video' ? 'ajouterVideo' : 'ajouterDocument')
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button type="button" variant="ghost" size="icon" aria-label={libelle} disabled={desactive} onClick={() => choisirFichier(type)} className="size-10 rounded-full">
            <Icone className={`size-6 ${TONS[type]}`} aria-hidden />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{libelle}</TooltipContent>
      </Tooltip>
    )
  }
  const entete = (titre: string, retour?: () => void): ReactNode => (
    <header className="relative flex h-16 shrink-0 items-center justify-center border-b border-border px-16">
      {retour && (
        <Button variant="secondary" size="icon" aria-label={t('retour')} onClick={retour} className="absolute left-4 size-10 rounded-full sm:left-6">
          <ArrowLeft className="size-5" />
        </Button>
      )}
      <DialogTitle className="truncate text-xl font-extrabold text-foreground">{titre}</DialogTitle>
      <Button variant="secondary" size="icon" aria-label={t('fermer')} onClick={onFermer} className="absolute right-4 size-10 rounded-full sm:right-6">
        <X className="size-5" />
      </Button>
    </header>
  )

  return (
    <Dialog open onOpenChange={(o) => !o && onFermer()}>
      <DialogContent
        showCloseButton={false}
        onOpenAutoFocus={() => {
          // Photo, Vidéo, Document de la carte : le choix du fichier s'ouvre aussitôt.
          if (aChoisir) window.setTimeout(() => champs[aChoisir].current?.click(), 150)
          setAChoisir(undefined)
        }}
        className="inset-0 top-0 left-0 flex h-dvh max-h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 p-0 sm:max-w-none"
      >
        <DialogDescription className="sr-only">{enLigne ? t('etatEnLigne') : t('etatBrouillon')}</DialogDescription>
        {champFichier('image')}
        {champFichier('video')}
        {champFichier('document')}
        {ecran === 'classement' ? (
          <>
            {entete(t('classement.titre'), () => setEcran('publication'))}
            <div className="min-h-0 flex-1 overflow-y-auto">
              <div className="mx-auto flex w-full max-w-[720px] flex-col gap-5 px-4 py-6 sm:py-8 [&>*]:shrink-0">
                <p className="text-sm text-muted-foreground">{t('classement.texte')}</p>
                <section className="flex flex-col gap-2.5" aria-labelledby="titre-domaines">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 id="titre-domaines" className="text-base font-extrabold text-foreground">
                      {t('champs.domaines')} <span className="text-destructive">*</span>
                    </h3>
                    <span className="text-xs font-semibold text-muted-foreground">{t('classement.compteur', { n: choixDomaines.length, max: DOMAINES_MAX })}</span>
                  </div>
                  <ToggleGroup
                    type="multiple"
                    variant="outline"
                    value={choixDomaines}
                    onValueChange={(v) => v.length <= DOMAINES_MAX && setValue('domaines', v, { shouldValidate: valider })}
                    className="flex-wrap justify-start gap-2"
                    aria-label={t('champs.domaines')}
                  >
                    {domaines.map((d) => (
                      <ToggleGroupItem key={d.id} value={d.id} disabled={!choixDomaines.includes(d.id) && choixDomaines.length >= DOMAINES_MAX}>
                        {d.nom}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                  {e.domaines && <p className="text-xs font-semibold text-destructive">{e.domaines.message}</p>}
                </section>
                <section className="flex flex-col gap-2.5" aria-labelledby="titre-sujets">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 id="titre-sujets" className="text-base font-extrabold text-foreground">
                      {t('champs.sujets')} <span className="font-medium text-muted-foreground">{t('champs.facultatif')}</span>
                    </h3>
                    <span className="text-xs font-semibold text-muted-foreground">{t('classement.compteur', { n: choixSujets.length, max: SUJETS_MAX })}</span>
                  </div>
                  <ToggleGroup
                    type="multiple"
                    variant="outline"
                    value={choixSujets}
                    onValueChange={(v) => v.length <= SUJETS_MAX && setValue('sujets', v, { shouldValidate: valider })}
                    className="flex-wrap justify-start gap-2"
                    aria-label={t('champs.sujets')}
                  >
                    {sujets.map((s) => (
                      <ToggleGroupItem key={s.id} value={s.id} disabled={!choixSujets.includes(s.id) && choixSujets.length >= SUJETS_MAX}>
                        #{s.nom}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                </section>
              </div>
            </div>
            <footer className="shrink-0 border-t border-border bg-card px-4 py-3">
              <div className="mx-auto w-full max-w-[720px]">
                <Button className="w-full" onClick={() => setEcran('publication')}>
                  {t('classement.termine')}
                </Button>
              </div>
            </footer>
          </>
        ) : (
          <>
            {entete(enLigne ? t('titreModifier') : publication ? t('titreBrouillon') : t('titre'))}
            <div className="min-h-0 flex-1 overflow-y-auto">
              <div className="mx-auto flex w-full max-w-[720px] flex-col gap-3 px-4 py-6 sm:py-8 [&>*]:shrink-0">
                <div className="flex items-center gap-2.5">
                  <PhotoRonde src={account?.avatar || fiche.photo || undefined} nom={fiche.nom} className="size-10" />
                  <span className="flex min-w-0 flex-col items-start gap-1">
                    <b className="text-sm leading-none text-foreground">{fiche.nom}</b>
                    <button
                      type="button"
                      onClick={() => setEcran('classement')}
                      className={`inline-flex max-w-full items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold transition-colors ${e.domaines ? 'bg-destructive-soft text-destructive' : 'bg-secondary text-foreground-soft hover:bg-accent'}`}
                    >
                      <Tags aria-hidden className="size-3.5 shrink-0" />
                      <span className="truncate">{nomDomaines || t('classement.choisir')}</span>
                      <ChevronDown aria-hidden className="size-3.5 shrink-0" />
                    </button>
                  </span>
                </div>
                <textarea
                  rows={1}
                  aria-label={t('champs.titre')}
                  maxLength={TITRE_MAX}
                  placeholder={t('champs.titrePlaceholder')}
                  className="field-sizing-content w-full resize-none bg-transparent leading-tight pt-2 text-titre-sm font-extrabold text-foreground outline-none placeholder:text-muted-foreground/70"
                  {...register('titre')}
                />
                {e.titre && <p className="-mt-2 text-xs font-semibold text-destructive">{e.titre.message}</p>}
                <EditeurRiche id="pub-texte" valeur={getValues('texte')} onChange={(v) => setValue('texte', v, { shouldValidate: valider })} placeholder={t('champs.textePlaceholder', { prenom })} invalide={!!e.texte} hauteur="min-h-[28vh]" />
                {e.texte ? <p className="-mt-2 text-xs font-semibold text-destructive">{e.texte.message}</p> : mots > 0 && <p className="-mt-2 text-xs text-muted-foreground">{t('longueur', { mots, minutes })}</p>}
                {choixSujets.length > 0 && (
                  <p className="flex flex-wrap gap-x-2 text-sm font-semibold text-primary">
                    {choixSujets.map((id) => (
                      <span key={id}>#{sujets.find((s) => s.id === id)?.nom ?? id}</span>
                    ))}
                  </p>
                )}
                {(images.length > 0 || video) && (
                  <div className="overflow-hidden rounded-lg border border-border p-2">
                    <div className={images.length > 1 ? 'grid grid-cols-2 gap-1 overflow-hidden rounded-md' : 'overflow-hidden rounded-md'}>
                      {(video ? [video] : images).map((m, i) => (
                        <VignetteMedia
                          key={`${m.nom}-${i}`}
                          m={m}
                          premiere={i === 0}
                          haute={images.length <= 1 || (images.length === 3 && i === 0)}
                          className={images.length === 3 && i === 0 ? 'col-span-2' : undefined}
                          onRetirer={() => setMedias((l) => l.filter((x) => x !== m))}
                        />
                      ))}
                    </div>
                    {!video && images.length < IMAGES_MAX && (
                      <Button type="button" variant="secondary" size="sm" className="mt-2 w-full" onClick={() => choisirFichier('image')}>
                        <ImagePlus aria-hidden /> {t('ajouterAutreImage', { reste: IMAGES_MAX - images.length })}
                      </Button>
                    )}
                  </div>
                )}
                {document && (
                  <div className="flex items-center gap-2.5 rounded-lg border border-border bg-muted px-3 py-2.5">
                    <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-md bg-destructive-soft text-destructive">
                      <FileText className="size-4" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <b className="truncate text-sm text-foreground">{document.nom}</b>
                      <span className="text-xs text-muted-foreground">{[t('documentPdf'), document.taille && tailleFichier(document.taille)].filter(Boolean).join(' · ')}</span>
                    </span>
                    <Button type="button" size="icon-sm" variant="ghost" aria-label={t('retirer', { nom: document.nom })} onClick={() => setMedias((l) => l.filter((x) => x !== document))}>
                      <X className="size-4" />
                    </Button>
                  </div>
                )}
                {erreurMedia && <p className="text-xs font-semibold text-destructive">{erreurMedia}</p>}
              </div>
            </div>
            <footer className="shrink-0 border-t border-border bg-card px-4 py-3">
              <div className="mx-auto flex w-full max-w-[720px] flex-col gap-3">
                <div className="flex items-center gap-1 rounded-lg border border-border py-1.5 pr-1.5 pl-4">
                  <span className="mr-auto text-sm font-bold text-foreground">{t('ajouterA')}</span>
                  {outilMedia('image', !!video || images.length >= IMAGES_MAX)}
                  {outilMedia('video', images.length > 0 || !!video)}
                  {outilMedia('document', !!document)}
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button type="button" variant="ghost" size="icon" aria-label={t('classement.titre')} onClick={() => setEcran('classement')} className="size-10 rounded-full">
                        <Hash className="size-6 text-tone-violet" aria-hidden />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{t('classement.titre')}</TooltipContent>
                  </Tooltip>
                </div>
                <div className="flex gap-2">
                  {!enLigne && (
                    <Button variant="secondary" loading={envoi === 'brouillon'} onClick={() => void envoyer(true)}>
                      {t('enregistrerBrouillon')}
                    </Button>
                  )}
                  <Button className="flex-1" loading={envoi === 'publier'} onClick={() => void envoyer(false)}>
                    {enLigne ? t('enregistrer') : t('envoyer')}
                  </Button>
                </div>
              </div>
            </footer>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
