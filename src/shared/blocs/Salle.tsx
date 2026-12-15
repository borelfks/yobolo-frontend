import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { FileText, Mic, MicOff, MonitorUp, PhoneOff, Send, Video, VideoOff } from 'lucide-react'
import { useNavigate } from '@tanstack/react-router'
import { data, useCollection } from '@/data'
import { BoutonFichier } from '@/shared/blocs/BlocsPro'
import { Carte } from '@/shared/blocs/Fiche'
import { Encadre } from '@/shared/blocs/Formulaire'
import { ImageParDefaut } from '@/shared/blocs/ImageParDefaut'
import { RangeePiece } from '@/shared/blocs/RangeePiece'
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/shadcn/avatar'
import { Button } from '@/shared/shadcn/button'
import { Switch } from '@/shared/shadcn/switch'
import { Textarea } from '@/shared/shadcn/textarea'
import type { Compte } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { formaterDate } from '@/shared/utils/dates'
import { joindreFichier, TAILLE_MAX_DOCUMENT } from '@/shared/utils/fichiers'

/*
 * Une salle en ligne, simulée en attendant LiveKit : la salle de consultation
 * (Consultation) et l'entretien d'embauche en ligne (Emploi) ; un seul code.
 * Textes : common, `salle`.
 */

/** Une personne dans la salle : son nom, sa photo (ou sa silhouette). */
export type PersonneSalle = { nom: string; photo?: string; civilite?: string; sousTitre?: string }

/** Une personne dans la salle : sa photo (ou sa silhouette selon sa civilité) sur fond sombre, son nom, son micro coupé. */
export function TuileSalle({ nom, photo, civilite, sousTitre, muet, grande }: PersonneSalle & { muet?: boolean; grande?: boolean }) {
  const { t } = useTranslation('common', { keyPrefix: 'salle' })
  return (
    <div className={cn('relative grid place-items-center overflow-hidden rounded-lg bg-foreground', grande ? 'min-h-[260px] sm:min-h-[380px]' : 'min-h-[120px] sm:min-h-[160px]')}>
      <Avatar className={cn('shrink-0', grande ? 'size-28 text-titre' : 'size-16 text-xl')} title={nom}>
        {photo && <AvatarImage src={photo} alt="" className="object-cover" />}
        <AvatarFallback>
          <ImageParDefaut civilite={civilite} />
        </AvatarFallback>
      </Avatar>
      <span className="absolute bottom-2.5 left-2.5 flex max-w-[calc(100%-20px)] flex-col rounded-md bg-noir/70 px-2.5 py-1 text-primary-foreground">
        <b className="truncate text-sm">{nom}</b>
        {(sousTitre || muet) && <span className="truncate text-xs">{[sousTitre, muet && t('microCoupe')].filter(Boolean).join(' · ')}</span>}
      </span>
    </div>
  )
}

/** Le fil d'une conversation : un rendez-vous (salle de consultation), une mission, un entretien d'embauche ou une session de formation. */
export type FilConversation = { rendezVousId: string } | { missionId: string } | { entretienId: string } | { sessionId: string }

/** Une conversation et ses documents partagés, gardés avec leur fil. `ouvert` : on peut encore écrire. */
export function Conversation({ fil, ouvert, moi, nomMoi }: { fil: FilConversation; ouvert: boolean; moi: Compte; nomMoi: string }) {
  const { t } = useTranslation('common', { keyPrefix: 'salle' })
  const { t: tc } = useTranslation()
  const messages = useCollection('messagesConsultation')
    .filter((m) => ('missionId' in fil ? m.missionId === fil.missionId : 'entretienId' in fil ? m.entretienId === fil.entretienId : 'sessionId' in fil ? m.sessionId === fil.sessionId : m.rendezVousId === fil.rendezVousId))
    .sort((a, b) => a.le.localeCompare(b.le))
  const [texte, setTexte] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const envoyer = async (piece?: File) => {
    if (!piece && !texte.trim()) return
    if (piece && piece.size > TAILLE_MAX_DOCUMENT) return void toast.error(t('tropLourd'))
    setEnvoi(true)
    try {
      const joint = piece ? await joindreFichier(piece) : undefined
      await data.create('messagesConsultation', { ...fil, auteurCompteId: moi.id, auteurNom: nomMoi, texte: piece ? '' : texte.trim(), piece: joint && piece ? { nom: piece.name, fichierId: joint.id } : undefined, le: new Date().toISOString() }, 'msg')
      if (!piece) setTexte('')
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  const pieces = messages.filter((m) => m.piece)
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <ol aria-label={t('conversation')} className="flex max-h-[360px] min-h-[160px] flex-1 flex-col gap-2 overflow-y-auto">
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

/** Le micro et la caméra de qui entre dans la salle (gardés de l'accueil à l'appel). */
export type ReglagesSalle = { micro: boolean; camera: boolean; setMicro: (v: boolean) => void; setCamera: (v: boolean) => void }

/** Où mène le retour (ou « Quitter ») : une autre page (`vers`), ou rester sur la page (`onClick`, l'entretien d'embauche). */
export type RetourSalle = { vers: string; libelle: string } | { onClick: () => void; libelle: string }

/**
 * L'accueil de la salle : le titre, avec qui, sa propre tuile, le micro et la
 * caméra, quand (`info`), « Entrer dans la salle » et le retour.
 */
export function AccueilSalle({ titre, sousTitre, moi, reglages, info, onEntrer, retour }: { titre: string; sousTitre: string; moi: PersonneSalle; reglages: ReglagesSalle; info: ReactNode; onEntrer: () => void; retour: RetourSalle }) {
  const { t } = useTranslation('common', { keyPrefix: 'salle' })
  const { micro, camera, setMicro, setCamera } = reglages
  return (
    <Carte className="mx-auto w-full max-w-[720px] gap-4 p-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-titre-sm font-extrabold text-foreground">{titre}</h1>
        <p className="text-sm text-muted-foreground">{sousTitre}</p>
      </div>
      <TuileSalle nom={moi.nom} photo={moi.photo} civilite={moi.civilite} sousTitre={camera ? undefined : t('cameraCoupee')} muet={!micro} grande />
      <div className="flex flex-wrap gap-5">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <Switch checked={micro} onCheckedChange={setMicro} />
          {t('micro')}
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <Switch checked={camera} onCheckedChange={setCamera} />
          {t('camera')}
        </label>
      </div>
      <Encadre ton="info">{info}</Encadre>
      <div className="flex flex-wrap gap-2">
        <Button onClick={onEntrer}>{t('entrer')}</Button>
        {'vers' in retour ? (
          <Button asChild variant="secondary">
            <Lien to={retour.vers}>{retour.libelle}</Lien>
          </Button>
        ) : (
          <Button variant="secondary" onClick={retour.onClick}>
            {retour.libelle}
          </Button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{t('simule')}</p>
    </Carte>
  )
}

/**
 * L'appel : la grande tuile de l'autre (ou l'écran partagé), sa propre tuile,
 * micro, caméra, partage d'écran, « Quitter », et l'action de fin (`terminer`,
 * pour qui mène la séance) ; à droite, `panneau` (conversation, notes).
 */
export function AppelSalle({ titre, quand, autre, moi, reglages, retour, terminer, panneau }: { titre: string; quand: string; autre: PersonneSalle; moi: PersonneSalle; reglages: ReglagesSalle; /** « Quitter » : une autre page, ou une action (rester sur la page). */ retour: string | (() => void); terminer?: { libelle: string; onClick: () => void }; panneau: ReactNode }) {
  const { t } = useTranslation('common', { keyPrefix: 'salle' })
  const navigate = useNavigate()
  const [partage, setPartage] = useState(false)
  const { micro, camera, setMicro, setCamera } = reglages
  const bascule = (actif: boolean, libelle: string, Icone: typeof Mic, IconeCoupee: typeof Mic, onClick: () => void) => (
    <Button type="button" variant={actif ? 'secondary' : 'destructive-solid'} size="icon" aria-label={libelle} aria-pressed={!actif} onClick={onClick}>
      {actif ? <Icone /> : <IconeCoupee />}
    </Button>
  )
  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section aria-label={titre} className="flex flex-col gap-3 bg-noir p-3 sm:rounded-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 text-primary-foreground">
          <h1 className="text-base font-extrabold">{titre}</h1>
          <span className="text-xs">{quand}</span>
        </div>
        <TuileSalle nom={partage ? t('ecranPartage', { nom: moi.nom }) : autre.nom} photo={partage ? moi.photo : autre.photo} civilite={partage ? moi.civilite : autre.civilite} sousTitre={partage ? undefined : autre.sousTitre} grande />
        <div className="grid grid-cols-2 gap-3 sm:w-[340px] sm:self-end">
          <TuileSalle nom={t('vous')} photo={moi.photo} civilite={moi.civilite} sousTitre={camera ? undefined : t('cameraCoupee')} muet={!micro} />
          {partage && <TuileSalle nom={autre.nom} photo={autre.photo} civilite={autre.civilite} />}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          {bascule(micro, micro ? t('couperMicro') : t('activerMicro'), Mic, MicOff, () => setMicro(!micro))}
          {bascule(camera, camera ? t('couperCamera') : t('activerCamera'), Video, VideoOff, () => setCamera(!camera))}
          <Button type="button" variant={partage ? 'default' : 'secondary'} size="icon" aria-label={t('partagerEcran')} aria-pressed={partage} onClick={() => setPartage(!partage)}>
            <MonitorUp />
          </Button>
          <Button type="button" variant="destructive-solid" onClick={() => (typeof retour === 'string' ? void navigate({ href: retour }) : retour())}>
            <PhoneOff aria-hidden />
            {t('quitter')}
          </Button>
          {terminer && (
            <Button type="button" onClick={terminer.onClick}>
              {terminer.libelle}
            </Button>
          )}
        </div>
      </section>
      <Carte className="gap-3 p-4">{panneau}</Carte>
    </div>
  )
}
