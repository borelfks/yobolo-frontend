import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Ban, CalendarClock, CheckCheck, ChevronDown, CircleCheck, FileText, Mic, MicOff, MonitorUp, Paperclip, PhoneOff, Reply, Send, Trash2, Video, VideoOff, X, type LucideIcon } from 'lucide-react'
import { useNavigate } from '@tanstack/react-router'
import { data, useCollection } from '@/data'
import { BoutonFichier } from '@/shared/blocs/BlocsPro'
import { Carte } from '@/shared/blocs/Fiche'
import { ImageParDefaut } from '@/shared/blocs/ImageParDefaut'
import { RangeePiece } from '@/shared/blocs/RangeePiece'
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/shadcn/avatar'
import { Button } from '@/shared/shadcn/button'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/shared/shadcn/dropdown-menu'
import { Textarea } from '@/shared/shadcn/textarea'
import type { Compte } from '@/shared/types'
import { useEstMobile } from '@/shared/hooks/useEstMobile'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { formaterDate } from '@/shared/utils/dates'
import { isToday, isYesterday } from 'date-fns'
import { EntreeFichier } from '@/shared/blocs/EntreeFichier'
import { joindreFichier, tailleFichier, TAILLE_MAX_DOCUMENT } from '@/shared/utils/fichiers'
import { ApercuFichier } from '@/shared/blocs/ApercuFichier'

/*
 * Une salle en ligne, simulée en attendant LiveKit, sur le modèle des
 * applications de réunion (demande du 2026-12-16 : « comme Google Meet, en
 * respectant l'app ») : la salle de consultation, la session de formation
 * (Consultation) et l'entretien d'embauche en ligne (Emploi) ; un seul code.
 * Textes : common, `salle`.
 */

/** Une personne dans la salle : son nom, sa photo (ou sa silhouette). */
export type PersonneSalle = { nom: string; photo?: string; civilite?: string; sousTitre?: string }

/**
 * Une personne dans la salle (une vidéo, simulée) : sa photo (ou sa silhouette
 * selon sa civilité) sur fond sombre, son nom en bas à gauche, le micro coupé
 * en haut à droite. `remplir` : toute la place de son cadre (la personne en
 * grand) ; sinon une vignette au format d'une vidéo.
 */
export function TuileSalle({ nom, photo, civilite, sousTitre, muet, grande, remplir, className }: PersonneSalle & { muet?: boolean; grande?: boolean; remplir?: boolean; className?: string }) {
  const { t } = useTranslation('common', { keyPrefix: 'salle' })
  return (
    <div className={cn('relative grid place-items-center overflow-hidden rounded-xl bg-primary-foreground/10', remplir ? 'h-full min-h-0 w-full' : 'aspect-video w-full', className)}>
      <Avatar className={cn('shrink-0 ring-4 ring-primary-foreground/10', grande ? 'size-20 text-titre sm:size-32' : 'size-12 text-base sm:size-16')} title={nom}>
        {photo && <AvatarImage src={photo} alt="" className="object-cover" />}
        <AvatarFallback>
          <ImageParDefaut civilite={civilite} />
        </AvatarFallback>
      </Avatar>
      {muet && (
        <span role="img" aria-label={t('microCoupe')} className="absolute top-2.5 right-2.5 grid size-8 place-items-center rounded-full bg-noir/60 text-primary-foreground">
          <MicOff className="size-4" aria-hidden />
        </span>
      )}
      <span className="absolute bottom-2.5 left-3 flex max-w-[calc(100%-24px)] flex-col text-primary-foreground [text-shadow:0_1px_2px_rgb(0_0_0/0.6)]">
        <b className={cn('truncate', grande ? 'text-sm sm:text-base' : 'text-xs sm:text-sm')}>{nom}</b>
        {sousTitre && <span className="truncate text-xs text-primary-foreground/80">{sousTitre}</span>}
      </span>
    </div>
  )
}

/** Le fil d'une conversation : un rendez-vous (salle de consultation), une mission, un entretien d'embauche, une session de formation ou une candidature. */
export type FilConversation = { rendezVousId: string } | { missionId: string } | { entretienId: string } | { sessionId: string } | { candidatureId: string }

/**
 * Une conversation et ses documents partagés, gardés avec leur fil. `ouvert` :
 * on peut encore écrire ; `onEnvoye` : après chaque message (prévenir l'autre).
 */
export function Conversation({ fil, ouvert, moi, nomMoi, remplir = false, onEnvoye, messagerie }: { fil: FilConversation; ouvert: boolean; moi: Compte; nomMoi: string; /** Dans le panneau de l'appel : la conversation prend toute la hauteur. */ remplir?: boolean; onEnvoye?: () => Promise<void> | void; /** À la façon de WhatsApp (« Contacter l'entreprise », 2026-12-29) : son en-tête (photo, nom…), des bulles, les jours séparés, les documents dans les bulles, la barre d'envoi en bas. */ messagerie?: { entete?: ReactNode } }) {
  const { t } = useTranslation('common', { keyPrefix: 'salle' })
  const { t: tc } = useTranslation()
  const messages = useCollection('messagesConsultation')
    .filter((m) => ('missionId' in fil ? m.missionId === fil.missionId : 'entretienId' in fil ? m.entretienId === fil.entretienId : 'sessionId' in fil ? m.sessionId === fil.sessionId : 'candidatureId' in fil ? m.candidatureId === fil.candidatureId : m.rendezVousId === fil.rendezVousId))
    .filter((m) => !m.masquePour?.includes(moi.id))
    .sort((a, b) => a.le.localeCompare(b.le))
  const [texte, setTexte] = useState('')
  const [envoi, setEnvoi] = useState(false)
  // Le message auquel on répond (citation, comme WhatsApp) : montré au-dessus du champ, gardé avec la réponse.
  const [reponse, setReponse] = useState<MessageConversation | null>(null)
  const envoyer = async (piece?: File) => {
    if (!piece && !texte.trim()) return
    if (piece && piece.size > TAILLE_MAX_DOCUMENT) return void toast.error(t('tropLourd'))
    setEnvoi(true)
    try {
      const joint = piece ? await joindreFichier(piece) : undefined
      await data.create('messagesConsultation', { ...fil, auteurCompteId: moi.id, auteurNom: nomMoi, texte: piece ? '' : texte.trim(), piece: joint && piece ? { nom: piece.name, fichierId: joint.id } : undefined, reponseA: reponse?.id, le: new Date().toISOString() }, 'msg')
      if (!piece) setTexte('')
      setReponse(null)
      await onEnvoye?.()
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  const pieces = messages.filter((m) => m.piece)
  if (messagerie) return <Messagerie messages={messages} moi={moi} ouvert={ouvert} entete={messagerie.entete} texte={texte} setTexte={setTexte} envoi={envoi} envoyer={envoyer} reponse={reponse} setReponse={setReponse} />
  return (
    <div className={cn('flex min-h-0 flex-1 flex-col gap-3', remplir && 'h-full')}>
      <ol aria-label={t('conversation')} className={cn('flex min-h-[160px] flex-1 flex-col gap-2 overflow-y-auto', !remplir && 'max-h-[360px]')}>
        {messages.length === 0 && <li className="text-sm text-muted-foreground">{t('aucunMessage')}</li>}
        {messages.map((m) => {
          const mien = m.auteurCompteId === moi.id
          return (
            <li key={m.id} className={cn('flex max-w-[85%] flex-col gap-0.5 rounded-lg px-3 py-2 text-sm', mien ? 'self-end bg-primary-soft text-foreground' : 'self-start bg-muted text-foreground')}>
              <span className="text-xs font-semibold text-muted-foreground">
                {mien ? t('vous') : m.auteurNom} · {formaterDate(m.le, 'heure')}
              </span>
              {m.piece ? (
                <span className="flex items-center gap-1.5 font-semibold">
                  <FileText className="size-4 shrink-0 text-primary" aria-hidden />
                  <span className="[overflow-wrap:anywhere]">{t('documentPartage', { nom: m.piece.nom })}</span>
                </span>
              ) : (
                <span className="whitespace-pre-line [overflow-wrap:anywhere]">{m.texte}</span>
              )}
            </li>
          )
        })}
      </ol>
      {ouvert && (
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void envoyer()
          }}
        >
          <Textarea aria-label={t('ecrire')} placeholder={t('ecrire')} rows={2} maxLength={1000} value={texte} onChange={(e) => setTexte(e.target.value)} className="min-h-0 flex-1" />
          <Button type="submit" size="icon" aria-label={t('envoyer')} loading={envoi}>
            <Send />
          </Button>
        </form>
      )}
      <div className="flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <b className="text-sm text-foreground">{t('documents', { count: pieces.length })}</b>
          {ouvert && <BoutonFichier label={t('partager')} accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx" onFichier={(f) => void envoyer(f)} />}
        </div>
        {pieces.map((m) => (
          <RangeePiece key={m.id} titre={m.piece!.nom} detail={m.auteurNom} fichierId={m.piece!.fichierId} />
        ))}
      </div>
    </div>
  )
}

type MessageConversation = ReturnType<typeof useCollection<'messagesConsultation'>>[number]

/** Le jour d'un message, comme WhatsApp : « Aujourd'hui », « Hier », puis la date. */
function useJourMessage() {
  const { t } = useTranslation('common', { keyPrefix: 'salle' })
  return (le: string) => (isToday(new Date(le)) ? t('aujourdhui') : isYesterday(new Date(le)) ? t('hier') : formaterDate(le, 'longue'))
}

/** Ce que cite une réponse : l'auteur (« Vous » ou son nom) et un extrait (le texte, le document, ou « Ce message a été supprimé »). */
function ExtraitMessage({ message: m, moiId }: { message?: MessageConversation; moiId: string }) {
  const { t } = useTranslation('common', { keyPrefix: 'salle' })
  if (!m) return <span className="text-xs text-muted-foreground italic">{t('supprimeParAutre')}</span>
  return (
    <>
      <b className="text-xs text-primary">{m.auteurCompteId === moiId ? t('vous') : m.auteurNom}</b>
      <span className="line-clamp-2 text-xs [overflow-wrap:anywhere] text-foreground-soft">
        {m.supprimeLe ? (
          <i>{t('supprimeParAutre')}</i>
        ) : m.piece ? (
          <span className="inline-flex items-center gap-1">
            <FileText className="size-3.5 shrink-0" aria-hidden />
            {m.piece.nom}
          </span>
        ) : (
          m.texte
        )}
      </span>
    </>
  )
}

/** Ramène au message cité et le fait ressortir un instant (comme WhatsApp). */
function allerAuMessage(id: string) {
  const el = document.getElementById(`message-${id}`)
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  el.dataset.ressort = 'oui'
  window.setTimeout(() => delete el.dataset.ressort, 1200)
}

/**
 * Une bulle de la conversation, comme WhatsApp : sans bordure, une ombre légère,
 * la pointe en haut (premier message d'une suite) ; l'heure en bas à droite, sur
 * la ligne du texte quand il est court. Un document : un bloc (l'icône de son
 * type, son nom, « PDF · 340 Ko ») ; une photo : son aperçu. Un appui les ouvre dans l'application.
 * La flèche du menu (au survol ; en touchant le message sur téléphone) : Répondre,
 * Supprimer (pour tout le monde, ses messages ; pour moi, tous) ; une réponse montre le message cité.
 */
function BulleMessage({ message: m, mien, pointe, moiId, cite, onRepondre }: { message: MessageConversation; mien: boolean; pointe: boolean; moiId: string; /** Le message auquel il répond (absent : il n'est plus là). */ cite?: MessageConversation | null; onRepondre: () => void }) {
  const { t } = useTranslation('common', { keyPrefix: 'salle' })
  const { t: tc } = useTranslation()
  const fichier = useCollection('fichiers').find((f) => f.id === m.piece?.fichierId)
  const [vu, setVu] = useState(false)
  const [aSupprimer, setASupprimer] = useState(false)
  // Sur téléphone (pas de survol au doigt), toucher le message fait apparaître la flèche du menu.
  const [touche, setTouche] = useState(false)
  const nom = m.piece?.nom ?? ''
  const extension = nom.includes('.') ? nom.split('.').pop()!.toUpperCase() : ''
  const image = !m.supprimeLe && !!fichier && (fichier.type.startsWith('image/') || /^(JPE?G|PNG|WEBP)$/.test(extension))
  const enregistrer = async (champs: Partial<MessageConversation>, message: string) => {
    try {
      await data.update('messagesConsultation', m.id, champs)
      toast.success(message)
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
    }
  }
  // Pour tout le monde : le message reste à sa place, vidé, comme WhatsApp ; son document n'est plus partagé.
  const pourTous = () => enregistrer({ texte: '', piece: undefined, supprimeLe: new Date().toISOString() }, t('supprime'))
  // Pour moi : il disparaît de ma conversation seulement.
  const pourMoi = () => enregistrer({ masquePour: [...(m.masquePour ?? []), moiId] }, t('supprime'))
  const heure = (
    <span className={cn('flex items-center gap-0.5 text-legende whitespace-nowrap not-italic', image ? 'rounded-full bg-noir/40 px-1.5 py-0.5 text-primary-foreground' : 'text-muted-foreground')}>
      {formaterDate(m.le, 'heure')}
      {mien && !m.supprimeLe && <CheckCheck className={cn('size-4', image ? 'text-primary-foreground' : 'text-primary')} aria-label={t('envoye')} />}
    </span>
  )
  const fond = mien ? 'bg-primary-line' : 'bg-card'
  return (
    <div
      data-touche={touche || undefined}
      onPointerUp={(e) => e.pointerType !== 'mouse' && setTouche(!touche)}
      className={cn(
        'group/bulle relative rounded-lg px-2 py-1.5 text-sm leading-snug text-foreground shadow-bulle',
        fond,
        pointe && (mien ? 'rounded-tr-none' : 'rounded-tl-none'),
        // La pointe : un petit triangle de la couleur de la bulle, collé au coin du haut.
        pointe && "before:absolute before:top-0 before:size-2 before:content-['']",
        pointe && (mien ? 'before:-right-2 before:bg-primary-line before:[clip-path:polygon(0_0,100%_0,0_100%)]' : 'before:-left-2 before:bg-card before:[clip-path:polygon(0_0,100%_0,100%_100%)]'),
      )}
    >
      {/* Le message cité : un appui y ramène. */}
      {m.reponseA && !m.supprimeLe && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            if (cite) allerAuMessage(cite.id)
          }}
          className={cn('-mx-1 mb-1 flex w-[calc(100%+0.5rem)] min-w-48 cursor-pointer flex-col items-start gap-0.5 rounded-md border-l-4 border-primary px-2 py-1.5 text-left', mien ? 'bg-primary-soft' : 'bg-muted')}
        >
          <ExtraitMessage message={cite ?? undefined} moiId={moiId} />
        </button>
      )}
      {m.supprimeLe ? (
        <span className="flex items-center gap-1.5 pr-1 text-muted-foreground italic">
          <Ban className="size-4 shrink-0" aria-hidden />
          <span>{mien ? t('supprimeParMoi') : t('supprimeParAutre')}</span>
          <span className="ml-2 self-end">{heure}</span>
        </span>
      ) : m.piece ? (
        image ? (
          <button type="button" onClick={() => setVu(true)} aria-label={t('ouvrir', { nom })} className="relative -mx-1 -my-0.5 block cursor-pointer overflow-hidden rounded-md">
            <img src={fichier.dataUrl} alt={nom} className="block max-h-72 w-64 max-w-full object-cover" />
            <span className="absolute right-1.5 bottom-1.5">{heure}</span>
          </button>
        ) : (
          <div className="flex flex-col gap-1">
            <button type="button" onClick={() => setVu(true)} disabled={!fichier} aria-label={t('ouvrir', { nom })} className={cn('flex w-64 max-w-full cursor-pointer items-center gap-3 rounded-md p-2.5 text-left', mien ? 'bg-primary-soft' : 'bg-muted')}>
              <span className={cn('grid h-10 w-8 shrink-0 place-items-center rounded-sm text-micro font-extrabold text-primary-foreground', extension === 'PDF' ? 'bg-destructive' : /^(DOCX?)$/.test(extension) ? 'bg-primary' : /^(XLSX?)$/.test(extension) ? 'bg-success' : 'bg-muted-foreground')}>
                {extension.slice(0, 4) || <FileText className="size-4" aria-hidden />}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="line-clamp-2 text-sm font-medium [overflow-wrap:anywhere] text-foreground">{nom}</span>
                <span className="text-xs text-muted-foreground">{[extension, fichier && tailleFichier(fichier.taille)].filter(Boolean).join(' · ')}</span>
              </span>
            </button>
            <span className="self-end">{heure}</span>
          </div>
        )
      ) : (
        <>
          <span className="whitespace-pre-line [overflow-wrap:anywhere]">
            {m.texte}
            {/* La place de l'heure sur la dernière ligne, pour qu'elle ne chevauche pas le texte. */}
            <span className={cn('inline-block', mien ? 'w-16' : 'w-11')} aria-hidden />
          </span>
          <span className="absolute right-2 bottom-1">{heure}</span>
        </>
      )}
      {fichier && <ApercuFichier fichier={vu ? { nom, type: fichier.type, dataUrl: fichier.dataUrl } : null} onFermer={() => setVu(false)} />}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          aria-label={t('actionsMessage')}
          onClick={(e) => e.stopPropagation()}
          className={cn(
            'absolute top-0.5 right-0.5 grid size-7 cursor-pointer place-items-center rounded-full text-foreground-soft opacity-0 outline-none group-hover/bulle:opacity-100 group-data-touche/bulle:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:opacity-100',
            fond,
          )}
        >
          <ChevronDown className="size-4" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align={mien ? 'end' : 'start'}>
          {!m.supprimeLe && (
            <DropdownMenuItem onSelect={onRepondre}>
              <Reply aria-hidden />
              {t('repondre')}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem className="text-destructive-hover focus:text-destructive-hover [&_svg]:text-destructive-hover" onSelect={() => setASupprimer(true)}>
            <Trash2 aria-hidden />
            {t('supprimerMessage')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {/* Comme WhatsApp : pour tout le monde (ses messages pas encore supprimés), pour moi, annuler. */}
      <AlertDialog open={aSupprimer} onOpenChange={setASupprimer}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('supprimerTitre')}</AlertDialogTitle>
            <AlertDialogDescription>{mien && !m.supprimeLe ? t('supprimerTexte') : t('supprimerTexteMoi')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col gap-2 sm:flex-col sm:items-stretch">
            {mien && !m.supprimeLe && (
              <AlertDialogAction variant="destructive-solid" onClick={() => void pourTous()}>
                {t('supprimerPourTous')}
              </AlertDialogAction>
            )}
            <AlertDialogAction variant="outline" className="border-destructive text-destructive hover:bg-destructive-soft hover:text-destructive" onClick={() => void pourMoi()}>
              {t('supprimerPourMoi')}
            </AlertDialogAction>
            <AlertDialogCancel>{t('garder')}</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/**
 * La conversation à la façon de WhatsApp, aux couleurs de YIBOLO : l'en-tête, les bulles (les siennes à
 * droite en bleu pâle, celles de l'autre à gauche en blanc, l'heure dans la
 * bulle), les jours séparés, les documents dans les bulles ; en bas, le
 * trombone, le champ arrondi et le bouton rond d'envoi (Entrée envoie, Maj+Entrée va à la ligne).
 */
function Messagerie({ messages, moi, ouvert, entete, texte, setTexte, envoi, envoyer, reponse, setReponse }: { messages: MessageConversation[]; moi: Compte; ouvert: boolean; entete?: ReactNode; texte: string; setTexte: (v: string) => void; envoi: boolean; envoyer: (piece?: File) => Promise<void>; reponse: MessageConversation | null; setReponse: (m: MessageConversation | null) => void }) {
  const champ = useRef<HTMLTextAreaElement>(null)
  const { t } = useTranslation('common', { keyPrefix: 'salle' })
  const jour = useJourMessage()
  const fil = useRef<HTMLOListElement>(null)
  // Le dernier message reste visible : la conversation descend à chaque nouveau message.
  useEffect(() => {
    if (fil.current) fil.current.scrollTop = fil.current.scrollHeight
  }, [messages.length])
  return (
    <div className="flex h-[min(70dvh,640px)] min-h-[420px] flex-col overflow-hidden border-y border-border bg-background lg:rounded-lg lg:border">
      {entete && <div className="flex items-center gap-3 border-b border-border bg-card px-4 py-3">{entete}</div>}
      <ol ref={fil} aria-label={t('conversation')} className="flex flex-1 flex-col overflow-y-auto bg-background px-3 py-3 sm:px-[6%]">
        {messages.length === 0 && <li className="m-auto rounded-lg bg-card px-4 py-2 text-center text-sm text-muted-foreground shadow-bulle">{t('aucunMessage')}</li>}
        {messages.map((m, i) => {
          const mien = m.auteurCompteId === moi.id
          const avant = messages[i - 1]
          const nouveauJour = !avant || jour(avant.le) !== jour(m.le)
          // Comme WhatsApp : la pointe sur le premier message d'une suite du même auteur, moins d'écart ensuite.
          const debutSuite = nouveauJour || avant.auteurCompteId !== m.auteurCompteId
          return (
            <Fragment key={m.id}>
              {nouveauJour && (
                <li className="my-2 self-center rounded-md bg-card px-3 py-1 text-xs font-medium text-foreground-soft shadow-bulle">{jour(m.le)}</li>
              )}
              <li id={`message-${m.id}`} className={cn('flex max-w-[85%] rounded-lg transition-shadow sm:max-w-[65%] data-[ressort=oui]:ring-4 data-[ressort=oui]:ring-primary-line', mien ? 'self-end' : 'self-start', debutSuite ? 'mt-2' : 'mt-0.5')}>
                <BulleMessage
                  message={m}
                  mien={mien}
                  pointe={debutSuite}
                  moiId={moi.id}
                  cite={m.reponseA ? (messages.find((x) => x.id === m.reponseA) ?? null) : undefined}
                  onRepondre={() => {
                    setReponse(m)
                    champ.current?.focus()
                  }}
                />
              </li>
            </Fragment>
          )
        })}
      </ol>
      {ouvert && (
        <form
          // La barre d'envoi compte comme un pied de formulaire : la bulle d'aide remonte au-dessus d'elle.
          data-pied-formulaire=""
          className="flex flex-wrap items-end gap-2 border-t border-border bg-card px-3 py-2.5"
          onSubmit={(e) => {
            e.preventDefault()
            void envoyer()
          }}
        >
          {/* La réponse en cours : le message cité au-dessus du champ, avec sa croix (comme WhatsApp). */}
          {reponse && (
            <div className="flex w-full items-start gap-2 rounded-md border-l-4 border-primary bg-muted px-3 py-2">
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <ExtraitMessage message={reponse} moiId={moi.id} />
              </span>
              <Button type="button" variant="ghost" size="icon-sm" className="shrink-0 rounded-full" aria-label={t('annulerReponse')} onClick={() => setReponse(null)}>
                <X aria-hidden />
              </Button>
            </div>
          )}
          <Button asChild variant="ghost" size="icon" className="size-10 shrink-0 cursor-pointer rounded-full text-foreground-soft focus-within:outline-2 focus-within:outline-ring" title={t('partager')}>
            <label aria-label={t('partager')}>
              <Paperclip aria-hidden />
              <EntreeFichier
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  e.target.value = ''
                  if (f) void envoyer(f)
                }}
              />
            </label>
          </Button>
          <Textarea
            ref={champ}
            aria-label={t('ecrire')}
            placeholder={t('ecrire')}
            rows={1}
            maxLength={1000}
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                void envoyer()
              }
            }}
            className="max-h-32 min-h-10 flex-1 resize-none rounded-3xl bg-background px-4 py-2.5"
          />
          <Button type="submit" size="icon" className="size-10 shrink-0 rounded-full" aria-label={t('envoyer')} loading={envoi} disabled={!texte.trim()}>
            <Send />
          </Button>
        </form>
      )}
    </div>
  )
}

/** Le micro et la caméra de qui entre dans la salle (gardés de l'accueil à l'appel). */
export type ReglagesSalle = { micro: boolean; camera: boolean; setMicro: (v: boolean) => void; setCamera: (v: boolean) => void }

/** Où mène le retour (ou « Quitter ») : une autre page (`vers`), ou rester sur la page (`onClick`, l'entretien d'embauche). */
export type RetourSalle = { vers: string; libelle: string } | { onClick: () => void; libelle: string }

/** Un bouton rond de la salle (micro, caméra, écran, panneaux) : gris quand il est actif, rouge quand il est coupé, bleu quand il est allumé. */
function BoutonRond({ libelle, etat, onClick, children, className }: { libelle: string; etat: 'normal' | 'coupe' | 'allume'; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      title={libelle}
      aria-label={libelle}
      aria-pressed={etat !== 'normal'}
      onClick={onClick}
      className={cn(
        'size-11 shrink-0 rounded-full sm:size-12 [&_svg]:size-5',
        etat === 'coupe' && 'bg-destructive text-primary-foreground hover:bg-destructive/90 hover:text-primary-foreground',
        etat === 'allume' && 'bg-primary-soft text-primary hover:bg-primary-soft/90 hover:text-primary',
        etat === 'normal' && 'bg-primary-foreground/15 text-primary-foreground hover:bg-primary-foreground/25 hover:text-primary-foreground',
        className,
      )}
    >
      {children}
    </Button>
  )
}

/**
 * L'accueil de la salle (avant d'entrer, comme les applications de réunion) :
 * à gauche l'aperçu de sa vidéo avec le micro et la caméra en boutons ronds ;
 * à droite le titre, avec qui, quand (`info`), « Entrer dans la salle » et le
 * retour.
 */
export function AccueilSalle({ titre, sousTitre, moi, reglages, info, onEntrer, retour }: { titre: string; sousTitre: string; moi: PersonneSalle; reglages: ReglagesSalle; info: ReactNode; onEntrer: () => void; retour: RetourSalle }) {
  const { t } = useTranslation('common', { keyPrefix: 'salle' })
  const { micro, camera, setMicro, setCamera } = reglages
  return (
    <Carte className="mx-auto w-full max-w-[1040px] p-4 sm:p-6">
      <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10">
        <div className="relative overflow-hidden rounded-xl bg-foreground">
          {camera ? (
            <TuileSalle nom={moi.nom} photo={moi.photo} civilite={moi.civilite} muet={!micro} grande />
          ) : (
            <div className="grid aspect-video w-full place-items-center text-sm font-semibold text-primary-foreground">{t('cameraEteinte')}</div>
          )}
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-3">
            <BoutonRond libelle={micro ? t('couperMicro') : t('activerMicro')} etat={micro ? 'normal' : 'coupe'} onClick={() => setMicro(!micro)}>
              {micro ? <Mic /> : <MicOff />}
            </BoutonRond>
            <BoutonRond libelle={camera ? t('couperCamera') : t('activerCamera')} etat={camera ? 'normal' : 'coupe'} onClick={() => setCamera(!camera)}>
              {camera ? <Video /> : <VideoOff />}
            </BoutonRond>
          </div>
        </div>
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-titre-sm font-extrabold text-foreground">{titre}</h1>
            <p className="text-sm text-muted-foreground">{sousTitre}</p>
          </div>
          <p className="flex items-start gap-2 rounded-md bg-primary-wash px-3 py-2 text-left text-meta font-semibold text-foreground">
            <CalendarClock className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <span>{info}</span>
          </p>
          <Button size="lg" className="w-full max-w-64" onClick={onEntrer}>
            {t('entrer')}
          </Button>
          {'vers' in retour ? (
            <Button asChild variant="link" size="sm">
              <Lien to={retour.vers}>{retour.libelle}</Lien>
            </Button>
          ) : (
            <Button variant="link" size="sm" onClick={retour.onClick}>
              {retour.libelle}
            </Button>
          )}
        </div>
      </div>
      <p className="mt-5 border-t border-border pt-3 text-center text-xs text-muted-foreground">{t('simule')}</p>
    </Carte>
  )
}

/** Un panneau de l'appel, ouvert à droite (la conversation, les notes du consultant…). */
export type PanneauSalle = { id: string; libelle: string; icone: LucideIcon; contenu: ReactNode }

/** Une durée en « 03:12 » ou « 1:03:12 ». */
const duree = (secondes: number) => {
  const h = Math.floor(secondes / 3600)
  const m = String(Math.floor((secondes % 3600) / 60)).padStart(2, '0')
  const s = String(secondes % 60).padStart(2, '0')
  return h ? `${h}:${m}:${s}` : `${m}:${s}`
}

/**
 * L'appel, en plein écran (comme les applications de réunion) : la personne
 * en grand (ou l'écran partagé), sa propre vignette dans un coin, la durée de
 * l'appel ; en bas, l'heure et le titre, les boutons ronds (micro, caméra,
 * partage d'écran, raccrocher), les panneaux (conversation, notes) qui
 * s'ouvrent à droite, et l'action de fin (`terminer`, pour qui mène la séance).
 */
export function AppelSalle({ titre, quand, autre, moi, reglages, retour, terminer, panneaux }: { titre: string; quand: string; autre: PersonneSalle; moi: PersonneSalle; reglages: ReglagesSalle; /** « Quitter » : une autre page, ou une action (rester sur la page). */ retour: string | (() => void); terminer?: { libelle: string; onClick: () => void }; panneaux: PanneauSalle[] }) {
  const { t } = useTranslation('common', { keyPrefix: 'salle' })
  const navigate = useNavigate()
  const estMobile = useEstMobile()
  const [partage, setPartage] = useState(false)
  // Sur ordinateur, la conversation est ouverte dès l'entrée ; sur téléphone, elle s'ouvre par son bouton.
  const [ouvert, setOuvert] = useState<string | null>(() => (estMobile ? null : (panneaux[0]?.id ?? null)))
  const [debut] = useState(() => Date.now())
  const [maintenant, setMaintenant] = useState(() => Date.now())
  useEffect(() => {
    const minuteur = window.setInterval(() => setMaintenant(Date.now()), 1000)
    return () => window.clearInterval(minuteur)
  }, [])
  const { micro, camera, setMicro, setCamera } = reglages
  const panneau = panneaux.find((p) => p.id === ouvert)
  const quitter = () => (typeof retour === 'string' ? void navigate({ href: retour }) : retour())
  return (
    <section aria-label={titre} className="fixed inset-0 z-50 flex flex-col bg-foreground text-primary-foreground">
      <div className="relative flex min-h-0 flex-1 gap-3 p-2 sm:p-4">
        <div className="relative flex min-w-0 flex-1">
          {partage ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-xl bg-primary-foreground/10 px-4 text-center">
              <MonitorUp className="size-12 text-primary-foreground/70" aria-hidden />
              <b className="text-base sm:text-lg">{t('vousPresentez')}</b>
              <Button type="button" variant="secondary" size="sm" onClick={() => setPartage(false)}>
                {t('arreterPartage')}
              </Button>
            </div>
          ) : (
            <TuileSalle nom={autre.nom} photo={autre.photo} civilite={autre.civilite} sousTitre={autre.sousTitre} grande remplir />
          )}
          <span className="absolute top-3 left-3 flex items-center gap-2 rounded-full bg-noir/50 px-3 py-1 text-xs font-semibold">
            <span aria-hidden className="size-2 rounded-full bg-destructive" />
            {t('enCours', { duree: duree(Math.max(0, Math.floor((maintenant - debut) / 1000))) })}
          </span>
          <div className="absolute right-3 bottom-3 flex w-32 flex-col gap-2 sm:w-56">
            {partage && <TuileSalle nom={autre.nom} photo={autre.photo} civilite={autre.civilite} className="bg-foreground shadow-floating ring-1 ring-primary-foreground/15" />}
            {camera ? (
              <TuileSalle nom={t('vous')} photo={moi.photo} civilite={moi.civilite} muet={!micro} className="bg-foreground shadow-floating ring-1 ring-primary-foreground/15" />
            ) : (
              <div className="relative grid aspect-video w-full place-items-center rounded-xl bg-foreground text-xs font-semibold shadow-floating ring-1 ring-primary-foreground/15">
                {t('vous')} · {t('cameraCoupee')}
              </div>
            )}
          </div>
        </div>
        {panneau && (
          <aside aria-label={panneau.libelle} className="flex min-h-0 flex-col overflow-hidden bg-card text-foreground max-lg:absolute max-lg:inset-0 max-lg:z-10 lg:w-[360px] lg:rounded-xl">
            <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
              <h2 className="text-base font-extrabold">{panneau.libelle}</h2>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={t('fermerPanneau')} onClick={() => setOuvert(null)}>
                <X />
              </Button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4">{panneau.contenu}</div>
          </aside>
        )}
      </div>
      <div className="flex shrink-0 items-center justify-center gap-2 px-3 pt-1 pb-3 sm:justify-between sm:px-5 sm:pb-4">
        <p className="hidden min-w-0 flex-1 items-center gap-2 text-sm md:flex">
          <b className="shrink-0">{formaterDate(new Date(maintenant), 'heure')}</b>
          <span aria-hidden className="text-primary-foreground/40">|</span>
          <span className="truncate" title={quand}>
            {titre}
          </span>
        </p>
        <div className="flex items-center gap-2 sm:gap-3">
          <BoutonRond libelle={micro ? t('couperMicro') : t('activerMicro')} etat={micro ? 'normal' : 'coupe'} onClick={() => setMicro(!micro)}>
            {micro ? <Mic /> : <MicOff />}
          </BoutonRond>
          <BoutonRond libelle={camera ? t('couperCamera') : t('activerCamera')} etat={camera ? 'normal' : 'coupe'} onClick={() => setCamera(!camera)}>
            {camera ? <Video /> : <VideoOff />}
          </BoutonRond>
          <BoutonRond libelle={partage ? t('arreterPartage') : t('partagerEcran')} etat={partage ? 'allume' : 'normal'} onClick={() => setPartage(!partage)}>
            <MonitorUp />
          </BoutonRond>
          <Button type="button" variant="destructive-solid" title={t('quitter')} aria-label={t('quitter')} onClick={quitter} className="h-11 w-14 shrink-0 rounded-full sm:h-12 sm:w-16 [&_svg]:size-5">
            <PhoneOff aria-hidden />
          </Button>
        </div>
        <div className="flex items-center justify-end gap-2 sm:flex-1 sm:gap-3">
          {panneaux.map((p) => (
            <BoutonRond key={p.id} libelle={p.libelle} etat={ouvert === p.id ? 'allume' : 'normal'} onClick={() => setOuvert(ouvert === p.id ? null : p.id)}>
              <p.icone />
            </BoutonRond>
          ))}
          {terminer && (
            <Button type="button" onClick={terminer.onClick} className="shrink-0 max-sm:size-11 max-sm:p-0" title={terminer.libelle} aria-label={terminer.libelle}>
              <CircleCheck aria-hidden />
              <span className="max-sm:sr-only">{terminer.libelle}</span>
            </Button>
          )}
        </div>
      </div>
    </section>
  )
}
