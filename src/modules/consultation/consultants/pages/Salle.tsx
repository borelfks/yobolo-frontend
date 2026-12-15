import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { toast } from 'sonner'
import { CircleCheck } from 'lucide-react'
import { useCollection } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { NotesSalle } from '@/modules/consultation/consultants/components/salle/BlocsSalle'
import { AccueilSalle, AppelSalle, Conversation, type PersonneSalle, type ReglagesSalle } from '@/shared/blocs/Salle'
import { useClient } from '@/modules/consultation/consultants/hooks/useClient'
import { ModaleAvis } from '@/modules/ecole/avis/components/ModaleAvis'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { Carte, TitreCarte } from '@/shared/blocs/Fiche'
import { Encadre } from '@/shared/blocs/Formulaire'
import { SkeletonCard, SkeletonZone } from '@/shared/blocs/Squelettes'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'
import { Button } from '@/shared/shadcn/button'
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

  const reglages = { micro, camera, setMicro, setCamera }
  const moi = { nom: client.nom, photo: account.avatar || undefined, civilite: account.civilite }
  if (!dedans)
    return <AccueilSalle titre={t('titre')} sousTitre={t('avec', { titre: r.titre, nom: autre.nom })} moi={moi} reglages={reglages} info={t('quand', { quand: dateEtHeure(r.quand), relatif: dateRelative(r.quand, { semaine: false }) })} onEntrer={() => setDedans(true)} retour={{ vers: retour, libelle: t('retour') }} />

  return <Appel r={r} estConsultant={estConsultant} autre={autre} moi={moi} reglages={reglages} retour={retour} />
}

function Appel({ r, estConsultant, autre, moi, reglages, retour }: { r: RendezVous; estConsultant: boolean; autre: PersonneSalle; moi: PersonneSalle; reglages: ReglagesSalle; retour: string }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'salle' })
  const { t: tc } = useTranslation()
  const { account } = useSession()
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
  return (
    <>
      <AppelSalle
        titre={r.titre}
        quand={t('enCours', { quand: dateEtHeure(r.quand) })}
        autre={autre}
        moi={moi}
        reglages={reglages}
        retour={retour}
        terminer={estConsultant ? { libelle: t('terminer'), onClick: () => setFinir(true) } : undefined}
        panneau={
          <Tabs defaultValue="conversation" className="gap-3">
            <TabsList>
              <TabsTrigger value="conversation">{tc('salle.conversation')}</TabsTrigger>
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
        }
      />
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
    </>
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
