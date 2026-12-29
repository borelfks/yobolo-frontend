import { useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { FileText, ImagePlus, Play, Video, X } from 'lucide-react'
import { data } from '@/data'
import { useDomainesExpertise, useSujetsPublication } from '@/data/hooks'
import { DOMAINES_MAX, FORMATS, LIMITES, SUJETS_MAX, TEXTE_MAX, TITRE_MAX } from '@/modules/communaute/accueil/accueilPublier'
import { Carte, PhotoRonde } from '@/modules/communaute/accueil/components/Carte'
import { EditeurRiche } from '@/modules/communaute/accueil/components/TexteEnrichi'
import { useMaFiche } from '@/modules/communaute/accueil/hooks/useMaFiche'
import { longueur, texteBrut } from '@/shared/utils/texteEnrichi'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { Button } from '@/shared/shadcn/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/shared/shadcn/dialog'
import { Champ, ListeMultiple } from '@/shared/blocs/Formulaire'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/shadcn/tooltip'
import type { Expert, MediaPublication, Publication } from '@/shared/types'
import { statutConsultant } from '@/shared/utils/consultation'
import { lireFichier, tailleFichier } from '@/shared/utils/fichiers'
import { EntreeFichier } from '@/shared/blocs/EntreeFichier'
import { useMotsClesDomaines } from '@/shared/hooks/useMotsClesDomaines'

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
        <PhotoRonde src={account.avatar || fiche.photo || undefined} nom={account.name} civilite={account.civilite ?? fiche.civilite} className="size-10" />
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

/** Une vignette de l'aperçu : la photo (« À la une » pour la première) ou la vidéo (sa première image et ▶), avec sa croix ronde. */
function VignetteMedia({ m, premiere, onRetirer }: { m: MediaPublication; premiere: boolean; onRetirer: () => void }) {
  const { t } = useTranslation('accueil', { keyPrefix: 'publier' })
  return (
    <div className="relative aspect-square min-w-0 overflow-hidden rounded-md bg-foreground">
      {m.type === 'image' ? (
        <img src={m.src} alt="" className="size-full object-cover" />
      ) : (
        <>
          <video src={m.src} poster={m.affiche} muted preload="metadata" className="size-full object-cover" aria-hidden />
          <span aria-hidden className="absolute inset-0 grid place-items-center">
            <span className="grid size-11 place-items-center rounded-full bg-card/90 text-foreground shadow-thumb">
              <Play className="ml-0.5 size-5 fill-current" />
            </span>
          </span>
        </>
      )}
      {premiere && <span className="absolute bottom-2 left-2 rounded-full bg-card px-2.5 py-0.5 text-xs font-bold text-foreground shadow-thumb">{t('aLaUne')}</span>}
      <Button type="button" size="icon-sm" variant="secondary" aria-label={t('retirer', { nom: m.nom })} onClick={onRetirer} className="absolute top-2 right-2 size-8 rounded-full bg-card/95 shadow-thumb">
        <X className="size-4" />
      </Button>
    </div>
  )
}

/**
 * « Créer une publication », comme la fenêtre de Facebook (décision du
 * 2026-12-08) : toute la page, titre centré et croix ronde ; l'auteur, puis
 * ses domaines et ses sujets en listes à choix multiples (sans autre écran) ;
 * un titre facultatif et le texte enrichi ; autant de photos et de vidéos
 * que l'auteur veut, mélangées, et un document PDF ; « Ajouter à votre
 * publication » (Photo, Vidéo, Document) ; « Enregistrer le brouillon » et
 * « Publier ». Une publication en ligne se modifie.
 */
export function EditeurPublication({ fiche, publication, choisir, onFermer }: { fiche: Expert; publication?: Publication; choisir?: TypeMedia; onFermer: () => void }) {
  const { t } = useTranslation('accueil', { keyPrefix: 'publier' })
  const { t: tc } = useTranslation()
  const { account } = useSession()
  const domaines = useDomainesExpertise()
 const motsDomaine = useMotsClesDomaines()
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
  const depart = { titre: publication?.titre ?? '', texte: publication?.texte ?? '', domaines: publication?.domaines ?? [], sujets: publication?.sujets ?? [] }
  const { register, watch, setValue, handleSubmit, getValues, setError, formState } = useForm({ resolver: zodResolver(schema), defaultValues: depart })
  const [medias, setMedias] = useState<MediaPublication[]>(publication?.medias ?? [])
  const [erreurMedia, setErreurMedia] = useState('')
  const [envoi, setEnvoi] = useState<'publier' | 'brouillon' | null>(null)
  const champs = { image: useRef<HTMLInputElement>(null), video: useRef<HTMLInputElement>(null), document: useRef<HTMLInputElement>(null) }
  const [aChoisir, setAChoisir] = useState(choisir)
  const e = formState.errors
  const valider = formState.isSubmitted
  const { mots, minutes } = longueur(watch('texte'))
  const choixDomaines = watch('domaines')
  const choixSujets = watch('sujets')
  const visuels = medias.filter((m) => m.type !== 'document')
  const document = medias.find((m) => m.type === 'document')
  const prenom = account?.prenom ?? fiche.nom.split(' ')[0]

  const ajouter = async (type: TypeMedia, fichiers: FileList | null) => {
    if (!fichiers?.length) return
    setErreurMedia('')
    const liste = [...fichiers]
    const formats = FORMATS[type].split(',')
    if (liste.some((f) => !formats.includes(f.type))) return setErreurMedia(t(`erreurs.format.${type}`))
    if (liste.some((f) => f.size > LIMITES[type])) return setErreurMedia(t(`erreurs.taille.${type}`))
    const nouveaux: MediaPublication[] = []
    for (const f of type === 'document' ? liste.slice(0, 1) : liste) nouveaux.push({ type, src: await lireFichier(f), nom: f.name, taille: f.size })
    // Photos et vidéos s'ajoutent, dans l'ordre choisi ; le document remplace le précédent.
    setMedias((m) => (type === 'document' ? [...m.filter((x) => x.type !== 'document'), ...nouveaux] : [...m, ...nouveaux]))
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
      () => {
        if (!brouillon) return
        const { titre, texte } = getValues()
        if (!titre.trim() && !texteBrut(texte).trim()) setError('texte', { message: t('erreurs.brouillon') })
      },
    )()
  const choisirFichier = (type: TypeMedia) => champs[type].current?.click()
  const libelleAjout = (type: TypeMedia) => t(type === 'image' ? 'ajouterImages' : type === 'video' ? 'ajouterVideo' : 'ajouterDocument')
  const champFichier = (type: TypeMedia) => (
    <EntreeFichier
      ref={champs[type]}
      accept={FORMATS[type]}
      multiple={type !== 'document'}
      hidden
      aria-label={libelleAjout(type)}
      onChange={(ev) => void ajouter(type, ev.target.files).finally(() => (ev.target.value = ''))}
    />
  )
  const outilMedia = (type: TypeMedia) => {
    const Icone = ICONES[type]
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button type="button" variant="ghost" size="icon" aria-label={libelleAjout(type)} onClick={() => choisirFichier(type)} className="size-10 rounded-full">
            <Icone className={`size-6 ${TONS[type]}`} aria-hidden />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{libelleAjout(type)}</TooltipContent>
      </Tooltip>
    )
  }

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
        <header className="relative flex h-16 shrink-0 items-center justify-center border-b border-border px-16">
          <DialogTitle className="truncate text-xl font-extrabold text-foreground">{enLigne ? t('titreModifier') : publication ? t('titreBrouillon') : t('titre')}</DialogTitle>
          <Button variant="secondary" size="icon" aria-label={t('fermer')} onClick={onFermer} className="absolute right-4 size-10 rounded-full sm:right-6">
            <X className="size-5" />
          </Button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto grid w-full max-w-[1120px] px-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
            {/* Ce qu'on écrit : l'auteur, le titre, le texte, puis ce qu'on y a joint. */}
            <section aria-label={t('zones.contenu')} className="flex min-w-0 flex-col gap-3 py-6 lg:py-8 lg:pr-10 [&>*]:shrink-0">
              <div className="flex items-center gap-2.5">
                <PhotoRonde src={account?.avatar || fiche.photo || undefined} nom={fiche.nom} civilite={account?.civilite ?? fiche.civilite} className="size-10" />
                <span className="flex min-w-0 flex-col">
                  <b className="text-sm text-foreground">{fiche.nom}</b>
                  {fiche.titre && <span className="truncate text-xs text-muted-foreground">{fiche.titre}</span>}
                </span>
              </div>
              <textarea
                rows={1}
                aria-label={t('champs.titre')}
                maxLength={TITRE_MAX}
                placeholder={t('champs.titrePlaceholder')}
                className="field-sizing-content w-full resize-none bg-transparent pt-2 text-titre-sm leading-tight font-extrabold text-foreground outline-none placeholder:text-muted-foreground/70 lg:text-titre"
                {...register('titre')}
              />
              {e.titre && <p className="-mt-2 text-xs font-semibold text-destructive">{e.titre.message}</p>}
              <EditeurRiche id="pub-texte" valeur={getValues('texte')} onChange={(v) => setValue('texte', v, { shouldValidate: valider })} placeholder={t('champs.textePlaceholder', { prenom })} invalide={!!e.texte} hauteur="min-h-[30vh]" />
              {e.texte ? <p className="-mt-2 text-xs font-semibold text-destructive">{e.texte.message}</p> : mots > 0 && <p className="-mt-2 text-xs text-muted-foreground">{t('longueur', { mots, minutes })}</p>}
              {visuels.length > 0 && (
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {visuels.map((m, i) => (
                    <VignetteMedia key={`${m.nom}-${i}`} m={m} premiere={i === 0} onRetirer={() => setMedias((l) => l.filter((x) => x !== m))} />
                  ))}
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
            </section>
            {/* Comment la classer et ce qu'on y joint : une colonne qui reste visible sur ordinateur, sous le texte sur téléphone. */}
            <aside aria-label={t('zones.reglages')} className="flex flex-col border-t border-border lg:sticky lg:top-0 lg:min-h-full lg:border-t-0 lg:border-l lg:pl-8">
              <section className="flex flex-col gap-3 py-6 lg:pt-8" aria-labelledby="pub-classement">
                <span className="flex flex-col gap-0.5">
                  <h3 id="pub-classement" className="text-base font-extrabold text-foreground">
                    {t('classement.titre')}
                  </h3>
                  <span className="text-xs text-muted-foreground">{t('classement.aide')}</span>
                </span>
                <Champ id="pub-domaines" label={t('champs.domaines')} requis erreur={e.domaines?.message}>
                  <ListeMultiple
                    id="pub-domaines"
                    recherche={tc('formulaire.rechercherDomaine')}
                    valeurs={choixDomaines}
                    onChange={(v) => v.length <= DOMAINES_MAX && setValue('domaines', v, { shouldValidate: valider })}
                    options={domaines.map((d) => ({ value: d.id, label: d.nom, motsCles: motsDomaine(d.id) }))}
                    placeholder={t('champs.domainesPlaceholder')}
                    invalide={!!e.domaines}
                  />
                </Champ>
                <Champ id="pub-sujets" label={t('champs.sujets')} facultatif erreur={e.sujets?.message}>
                  <ListeMultiple
                    id="pub-sujets"
                    valeurs={choixSujets}
                    onChange={(v) => v.length <= SUJETS_MAX && setValue('sujets', v, { shouldValidate: valider })}
                    options={sujets.map((s) => ({ value: s.id, label: `#${s.nom}` }))}
                    placeholder={t('champs.sujetsPlaceholder')}
                  />
                </Champ>
              </section>
              <section className="flex flex-col gap-1 border-t border-border py-6" aria-labelledby="pub-ajouter">
                <h3 id="pub-ajouter" className="pb-1.5 text-base font-extrabold text-foreground">
                  {t('ajouterA')}
                </h3>
                {(['image', 'video', 'document'] as const).map((type) => {
                  const Icone = ICONES[type]
                  const nombre = type === 'document' ? (document ? 1 : 0) : visuels.filter((m) => m.type === type).length
                  return (
                    <Button key={type} type="button" variant="ghost" onClick={() => choisirFichier(type)} className="h-11 w-full justify-start gap-3 rounded-md px-2.5 font-semibold text-foreground-soft hover:bg-accent">
                      <Icone aria-hidden className={`size-6 ${TONS[type]}`} />
                      <span className="flex-1 text-left">{libelleAjout(type)}</span>
                      {nombre > 0 && <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-bold text-foreground">{nombre}</span>}
                    </Button>
                  )
                })}
                <p className="pt-1.5 text-xs text-muted-foreground">{t('formats')}</p>
              </section>
            </aside>
          </div>
        </div>
        <footer className="shrink-0 border-t border-border bg-card px-4 py-3">
          <div className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center gap-2">
            {/* Sur téléphone, la colonne est sous le texte : Photo, Vidéo, Document restent à portée de pouce. */}
            <div className="flex w-full items-center gap-1 lg:hidden">
              <span className="mr-auto text-sm font-bold text-foreground">{t('ajouterA')}</span>
              {outilMedia('image')}
              {outilMedia('video')}
              {outilMedia('document')}
            </div>
            <div className="flex w-full gap-2 lg:ml-auto lg:w-auto">
              {!enLigne && (
                <Button variant="secondary" loading={envoi === 'brouillon'} onClick={() => void envoyer(true)}>
                  {t('enregistrerBrouillon')}
                </Button>
              )}
              <Button className="flex-1 lg:min-w-40 lg:flex-none" loading={envoi === 'publier'} onClick={() => void envoyer(false)}>
                {enLigne ? t('enregistrer') : t('envoyer')}
              </Button>
            </div>
          </div>
        </footer>
      </DialogContent>
    </Dialog>
  )
}
