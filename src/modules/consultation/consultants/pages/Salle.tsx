import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from '@tanstack/react-router'
import { toast } from 'sonner'
import { CircleCheck, Mic, MicOff, MonitorUp, PhoneOff, Video, VideoOff } from 'lucide-react'
import { useCollection } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { Conversation, NotesSalle, TuileSalle } from '@/modules/consultation/consultants/components/salle/BlocsSalle'
import { useClient } from '@/modules/consultation/consultants/hooks/useClient'
import { ModaleAvis } from '@/modules/ecole/avis/components/ModaleAvis'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { Carte, TitreCarte } from '@/shared/blocs/Fiche'
import { Encadre } from '@/shared/blocs/Formulaire'
import { SkeletonCard, SkeletonZone } from '@/shared/blocs/Squelettes'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'
import { Button } from '@/shared/shadcn/button'
import { Switch } from '@/shared/shadcn/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/shadcn/tabs'
import type { Expert, RendezVous } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { dateRelative } from '@/shared/utils/dates'
import { mesConsultationsDe, terminer } from '@/shared/utils/rendezVous'
import { dateEtHeure } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'

/**
 * La salle de consultation d'un rendez-vous en ligne (canevas, page 7),
 * simulée en attendant LiveKit : l'accueil (micro, caméra), l'appel (les deux
 * personnes, la conversation et les documents gardés avec le rendez-vous, les
 * notes privées du consultant), puis la fin (avis du client). Seuls le client
 * et le consultant y entrent.
 */
export function Salle() {
  return (
    <div className="mx-auto flex w-full max-w-pro flex-col gap-3 px-0 pb-6 sm:px-4 sm:pt-4">
      <ChargementDonnees
        fallback={
          <SkeletonZone>
            <SkeletonCard />
          </SkeletonZone>
        }
      >
        <ContenuSalle />
      </ChargementDonnees>
    </div>
  )
}

function ContenuSalle() {
  const { t } = useTranslation('consultation', { keyPrefix: 'salle' })
  const { account } = useSession()
  const { id = '' } = useParams({ strict: false }) as { id?: string }
  const r = useCollection('rendezVous').find((x) => x.id === id)
  const x = useCollection('experts').find((e) => e.id === r?.expertId)
  const client = useClient()
  const [dedans, setDedans] = useState(false)
  const [micro, setMicro] = useState(true)
  const [camera, setCamera] = useState(true)
  if (!r || !x || !account || !client) return <MessagePage type="404" />
  const estConsultant = account.consultantId === r.expertId
  if (!estConsultant && r.clientCompteId !== account.id) return <MessagePage type="acces" />
  const retour = estConsultant ? ROUTES.espaceConsultant.rendezVous(r.id) : mesConsultationsDe(account, 'rendez-vous', r.id)
  const autre = estConsultant ? { nom: r.clientNom, photo: undefined, civilite: undefined, sousTitre: undefined } : { nom: x.nom, photo: x.photo || undefined, civilite: x.civilite, sousTitre: x.titre }

  if (r.statut === 'termine') return <Fin r={r} x={x} estConsultant={estConsultant} retour={retour} />
  if (r.statut !== 'confirme' || r.mode !== 'enLigne')
    return (
      <Carte className="gap-3 p-5">
        <TitreCarte>{r.titre}</TitreCarte>
        <Encadre ton="attention">{r.statut === 'annule' ? t('annule') : r.statut === 'aPayer' ? t('aPayer') : t('pasEnLigne')}</Encadre>
        <Button asChild variant="secondary" className="self-start">
          <Lien to={retour}>{t('retour')}</Lien>
        </Button>
      </Carte>
    )

  if (!dedans)
    return (
      <Carte className="mx-auto w-full max-w-[720px] gap-4 p-5">
        <div className="flex flex-col gap-1">
          <h1 className="text-titre-sm font-extrabold text-foreground">{t('titre')}</h1>
          <p className="text-sm text-muted-foreground">{t('avec', { titre: r.titre, nom: autre.nom })}</p>
        </div>
        <TuileSalle nom={client.nom} photo={account.avatar || undefined} civilite={account.civilite} sousTitre={camera ? undefined : t('cameraCoupee')} muet={!micro} grande />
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
        <Encadre ton="info">{t('quand', { quand: dateEtHeure(r.quand), relatif: dateRelative(r.quand, { semaine: false }) })}</Encadre>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setDedans(true)}>{t('entrer')}</Button>
          <Button asChild variant="secondary">
            <Lien to={retour}>{t('retour')}</Lien>
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">{t('simule')}</p>
      </Carte>
    )

  return <Appel r={r} estConsultant={estConsultant} autre={autre} moi={{ nom: client.nom, photo: account.avatar || undefined, civilite: account.civilite }} micro={micro} camera={camera} setMicro={setMicro} setCamera={setCamera} retour={retour} />
}

function Appel({
  r,
  estConsultant,
  autre,
  moi,
  micro,
  camera,
  setMicro,
  setCamera,
  retour,
}: {
  r: RendezVous
  estConsultant: boolean
  autre: { nom: string; photo?: string; civilite?: string; sousTitre?: string }
  moi: { nom: string; photo?: string; civilite?: string }
  micro: boolean
  camera: boolean
  setMicro: (v: boolean) => void
  setCamera: (v: boolean) => void
  retour: string
}) {
  const { t } = useTranslation('consultation', { keyPrefix: 'salle' })
  const { t: tc } = useTranslation()
  const { account } = useSession()
  const navigate = useNavigate()
  const [partage, setPartage] = useState(false)
  const [finir, setFinir] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  if (!account) return null
  const terminerLa = async () => {
    setEnvoi(true)
    try {
      await terminer(r)
      toast.success(t('terminee'))
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
      setFinir(false)
    }
  }
  const bascule = (actif: boolean, libelle: string, Icone: typeof Mic, IconeCoupee: typeof Mic, onClick: () => void) => (
    <Button type="button" variant={actif ? 'secondary' : 'destructive-solid'} size="icon" aria-label={libelle} aria-pressed={!actif} onClick={onClick}>
      {actif ? <Icone /> : <IconeCoupee />}
    </Button>
  )
  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section aria-label={t('titre')} className="flex flex-col gap-3 bg-noir p-3 sm:rounded-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 text-primary-foreground">
          <h1 className="text-base font-extrabold">{r.titre}</h1>
          <span className="text-xs">{t('enCours', { quand: dateEtHeure(r.quand) })}</span>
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
          <Button type="button" variant="destructive-solid" onClick={() => void navigate({ href: retour })}>
            <PhoneOff aria-hidden />
            {t('quitter')}
          </Button>
          {estConsultant && (
            <Button type="button" onClick={() => setFinir(true)}>
              {t('terminer')}
            </Button>
          )}
        </div>
      </section>
      <Carte className="gap-3 p-4">
        <Tabs defaultValue="conversation" className="gap-3">
          <TabsList>
            <TabsTrigger value="conversation">{t('conversation')}</TabsTrigger>
            {estConsultant && <TabsTrigger value="notes">{t('notes')}</TabsTrigger>}
          </TabsList>
          <TabsContent value="conversation">
            <Conversation fil={{ rendezVousId: r.id }} ouvert={r.statut === 'confirme'} moi={account} nomMoi={moi.nom} />
          </TabsContent>
          {estConsultant && (
            <TabsContent value="notes">
              <NotesSalle r={r} />
            </TabsContent>
          )}
        </Tabs>
      </Carte>
      <AlertDialog open={finir} onOpenChange={setFinir}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('terminerTitre')}</AlertDialogTitle>
            <AlertDialogDescription>{t('terminerTexte', { nom: autre.nom })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('continuerAppel')}</AlertDialogCancel>
            <AlertDialogAction
              disabled={envoi}
              onClick={(e) => {
                e.preventDefault()
                void terminerLa()
              }}
            >
              {t('terminer')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/** La fin de la consultation : le client donne son avis ; le consultant garde ses notes. */
function Fin({ r, x, estConsultant, retour }: { r: RendezVous; x: Expert; estConsultant: boolean; retour: string }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'salle' })
  const [avis, setAvis] = useState(false)
  return (
    <Carte className="mx-auto w-full max-w-[720px] gap-4 p-5">
      <div className="flex flex-col items-center gap-2 text-center">
        <CircleCheck className="size-14 fill-success text-card" aria-hidden />
        <h1 className="text-titre-sm font-extrabold text-foreground">{t('fin.titre')}</h1>
        <p className="text-sm text-muted-foreground">{estConsultant ? t('fin.texteConsultant', { nom: r.clientNom }) : r.avisId ? t('fin.merci') : t('fin.texteClient', { nom: x.nom })}</p>
      </div>
      {estConsultant && <NotesSalle r={r} />}
      <div className="flex flex-wrap justify-center gap-2">
        {!estConsultant && !r.avisId && <Button onClick={() => setAvis(true)}>{t('fin.avis')}</Button>}
        <Button asChild variant="secondary">
          <Lien to={retour}>{t('retour')}</Lien>
        </Button>
      </div>
      {avis && <ModaleAvis genre="consultant" id={x.id} nom={x.nom} rendezVous={r} open onClose={() => setAvis(false)} />}
    </Carte>
  )
}
