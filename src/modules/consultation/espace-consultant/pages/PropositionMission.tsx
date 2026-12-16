import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate, useParams } from '@tanstack/react-router'
import { toast } from 'sonner'
import { FileText, Plus, X } from 'lucide-react'
import { useCollection } from '@/data'
import { EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { BoutonFichier, CartePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { Fait } from '@/shared/blocs/Fiche'
import { BarreEtapes, Champ, ChampTexte, Encadre, ListeEtiquettes, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Textarea } from '@/shared/shadcn/textarea'
import type { DemandeConsultation, EtapeMission, Expert, Mission, PieceConsultant } from '@/shared/types'
import { joindreFichier, TAILLE_MAX_DOCUMENT } from '@/shared/utils/fichiers'
import { fcfa } from '@/shared/utils/format'
import { echeanceParDefaut, proposerMission } from '@/shared/utils/missions'
import { commissionDe } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'

const ETAPES = ['contenu', 'tarification', 'pieces', 'envoi'] as const
type EtapeSaisie = { id: string; titre: string; montant: string; echeance: string }

/**
 * « Envoyer une proposition » (canevas, page 8) : en réponse à une demande, ou
 * une nouvelle version après une demande de modification. 4 étapes : Contenu
 * (titre, contexte, objectifs, livrables), Tarification (étapes payées une à
 * une, avec leur échéance), Pièces jointes, Révision et envoi. Acceptée par le
 * client, elle tient lieu de convention.
 */
export function PropositionMission() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={1} />}>
      <Editeur />
    </ChargementDonnees>
  )
}

function Editeur() {
  const moi = useMoiConsultant()
  const { id = '' } = useParams({ strict: false }) as { id?: string }
  const { pathname } = useLocation()
  const versionDeMission = pathname.includes('/missions/')
  const mission = useCollection('missions').find((m) => m.id === id && m.expertId === moi?.id)
  const demande = useCollection('demandesConsultation').find((d) => d.id === id && d.expertId === moi?.id)
  if (!moi) return <MessagePage type="404" />
  if (versionDeMission) return mission && (mission.statut === 'modification' || mission.statut === 'proposee') ? <Formulaire moi={moi} mission={mission} /> : <MessagePage type="404" />
  return demande && demande.statut === 'envoyee' ? <Formulaire moi={moi} demande={demande} /> : <MessagePage type="404" />
}

function Formulaire({ moi, demande, mission }: { moi: Expert; demande?: DemandeConsultation; mission?: Mission }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'proposition' })
  const { t: tc } = useTranslation()
  const { t: tm } = useTranslation('consultant', { keyPrefix: 'mission' })
  const navigate = useNavigate()
  const clientNom = mission?.clientNom ?? demande?.clientNom ?? ''
  const [etape, setEtape] = useState(0)
  const [titre, setTitre] = useState(mission?.titre ?? demande?.objet ?? '')
  const [contexte, setContexte] = useState(mission?.contexte ?? demande?.besoin ?? '')
  const [objectifs, setObjectifs] = useState<string[]>(mission?.objectifs ?? [])
  const [livrables, setLivrables] = useState<string[]>(mission?.livrables ?? [])
  // Une demande de mission : la première échéance est la fin de la période souhaitée par le client.
  const [etapes, setEtapes] = useState<EtapeSaisie[]>(() =>
    mission ? mission.etapes.map((e) => ({ id: e.id, titre: e.titre, montant: String(e.montant), echeance: e.echeance })) : [{ id: 'e1', titre: '', montant: '', echeance: demande?.periode?.au ?? echeanceParDefaut(0) }],
  )
  const [pieces, setPieces] = useState<PieceConsultant[]>(mission?.pieces ?? [])
  const [clauses, setClauses] = useState(mission?.clauses ?? '')
  const [message, setMessage] = useState(mission?.message ?? '')
  const [resume, setResume] = useState('')
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const montant = (e: EtapeSaisie) => Number(e.montant.replace(/\s/g, ''))
  const total = etapes.reduce((n, e) => n + (montant(e) || 0), 0)
  const erreurs = [
    {
      titre: titre.trim().length < 5 ? t('erreurs.titre') : undefined,
      contexte: contexte.trim().length < 20 ? t('erreurs.contexte') : undefined,
      objectifs: objectifs.length === 0 ? t('erreurs.objectifs') : undefined,
      livrables: livrables.length === 0 ? t('erreurs.livrables') : undefined,
    },
    { etapes: etapes.some((e) => e.titre.trim().length < 3 || !(montant(e) >= 1000) || !e.echeance) ? t('erreurs.etapes') : undefined },
    {},
    { resume: mission && resume.trim().length < 5 ? t('erreurs.resume') : undefined },
  ][etape]!
  const montrees: Record<string, string | undefined> = essai ? erreurs : {}

  const suivant = async () => {
    setEssai(true)
    if (Object.values(erreurs).some(Boolean)) return
    setEssai(false)
    if (etape < 3) return setEtape(etape + 1)
    setEnvoi(true)
    try {
      const champs = {
        titre: titre.trim(),
        contexte: contexte.trim(),
        objectifs,
        livrables,
        etapes: etapes.map<EtapeMission>((e, i) => ({ id: `e${i + 1}`, titre: e.titre.trim(), montant: montant(e), echeance: e.echeance })),
        pieces,
        clauses: clauses.trim() || undefined,
        message: message.trim() || undefined,
      }
      const m = await proposerMission(moi, champs, { demande, mission }, resume)
      toast.success(t('fait', { client: clientNom }))
      void navigate({ href: ROUTES.espaceConsultant.mission(m.id), ignoreBlocker: true })
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  const majEtape = (i: number, champs: Partial<EtapeSaisie>) => setEtapes(etapes.map((e, j) => (j === i ? { ...e, ...champs } : e)))
  const ajouterPiece = async (f: File) => {
    if (f.size > TAILLE_MAX_DOCUMENT) return void toast.error(t('tropLourd'))
    const joint = await joindreFichier(f)
    setPieces([...pieces, { nom: f.name, fichierId: joint.id }])
  }

  return (
    <div className="flex flex-col gap-2">
      <EnteteEspace
        titre={mission ? t('titreVersion') : t('titre')}
        sousTitre={t('sousTitre', { client: clientNom })}
        miettes={[mission ? { label: mission.titre, to: ROUTES.espaceConsultant.mission(mission.id) } : { label: tm('demandes'), to: ROUTES.espaceConsultant.demandes }, { label: t('fil') }]}
      />
      {mission?.modification && (
        <Encadre ton="attention">
          {t('modification', { points: mission.modification.points.join(', '), detail: mission.modification.detail })}
        </Encadre>
      )}
      <CartePro>
        <BarreEtapes nombre={4} courante={etape} noms={ETAPES.map((e) => t(`etapes.${e}`))} />
        {etape === 0 && (
          <div className="flex flex-col gap-4">
            <Champ id="pr-titre" label={t('titreMission')} requis erreur={montrees.titre}>
              <ChampTexte id="pr-titre" maxLength={120} value={titre} onChange={(e) => setTitre(e.target.value)} aria-invalid={!!montrees.titre || undefined} />
            </Champ>
            <Champ id="pr-contexte" label={t('contexte')} requis erreur={montrees.contexte}>
              <Textarea id="pr-contexte" rows={4} maxLength={1000} value={contexte} onChange={(e) => setContexte(e.target.value)} aria-invalid={!!montrees.contexte || undefined} />
            </Champ>
            <Champ id="pr-objectifs" label={t('objectifs')} requis aide={t('entree')} erreur={montrees.objectifs}>
              <ListeEtiquettes id="pr-objectifs" valeurs={objectifs} onChange={setObjectifs} placeholder={t('objectifExemple')} invalide={!!montrees.objectifs} maxLength={150} />
            </Champ>
            <Champ id="pr-livrables" label={t('livrables')} requis aide={t('entree')} erreur={montrees.livrables}>
              <ListeEtiquettes id="pr-livrables" valeurs={livrables} onChange={setLivrables} placeholder={t('livrableExemple')} invalide={!!montrees.livrables} maxLength={150} />
            </Champ>
          </div>
        )}
        {etape === 1 && (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">{t('tarificationAide')}</p>
            {etapes.map((e, i) => (
              <fieldset key={e.id} className="flex flex-col gap-3 rounded-lg border border-border p-3.5">
                <legend className="px-1 text-sm font-bold text-foreground">{t('etapeN', { n: i + 1 })}</legend>
                <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
                  <Champ id={`pr-e${i}-titre`} label={t('etapeTitre')} requis>
                    <ChampTexte id={`pr-e${i}-titre`} maxLength={100} value={e.titre} onChange={(ev) => majEtape(i, { titre: ev.target.value })} />
                  </Champ>
                  <Champ id={`pr-e${i}-montant`} label={t('montant')} requis>
                    <ChampTexte id={`pr-e${i}-montant`} inputMode="numeric" value={e.montant} onChange={(ev) => majEtape(i, { montant: ev.target.value.replace(/[^\d\s]/g, '') })} />
                  </Champ>
                  <Champ id={`pr-e${i}-echeance`} label={t('echeance')} requis>
                    <ChampTexte id={`pr-e${i}-echeance`} type="date" value={e.echeance} onChange={(ev) => majEtape(i, { echeance: ev.target.value })} />
                  </Champ>
                  {etapes.length > 1 && (
                    <Button type="button" variant="ghost" size="icon" aria-label={t('retirerEtape', { n: i + 1 })} onClick={() => setEtapes(etapes.filter((_, j) => j !== i))}>
                      <X />
                    </Button>
                  )}
                </div>
              </fieldset>
            ))}
            <Button type="button" variant="secondary" className="self-start" onClick={() => setEtapes([...etapes, { id: `e${Date.now()}`, titre: '', montant: '', echeance: echeanceParDefaut(etapes.length) }])}>
              <Plus aria-hidden /> {t('ajouterEtape')}
            </Button>
            {montrees.etapes && <p className="text-xs font-semibold text-destructive">{montrees.etapes}</p>}
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Fait libelle={t('total')} valeur={fcfa(total)} />
              <Fait libelle={t('net')} valeur={fcfa(total - commissionDe(total))} />
            </div>
          </div>
        )}
        {etape === 2 && (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">{t('piecesAide')}</p>
            {pieces.map((p, i) => (
              <span key={`${p.nom}-${i}`} className="flex items-center justify-between gap-3 rounded-md border border-border bg-muted px-3 py-2.5 text-sm font-semibold">
                <span className="flex min-w-0 items-center gap-2">
                  <FileText className="size-4 shrink-0 text-destructive" aria-hidden />
                  <span className="truncate">{p.nom}</span>
                </span>
                <Button type="button" variant="ghost" size="icon-sm" aria-label={t('retirer', { nom: p.nom })} onClick={() => setPieces(pieces.filter((_, j) => j !== i))}>
                  <X />
                </Button>
              </span>
            ))}
            <BoutonFichier label={t('joindre')} accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png" onFichier={(f) => void ajouterPiece(f)} className="self-start" />
          </div>
        )}
        {etape === 3 && (
          <div className="flex flex-col gap-3">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Fait libelle={t('mission')} valeur={titre} />
              <Fait libelle={t('etapesNb')} valeur={t('nbEtapes', { count: etapes.length })} />
              <Fait libelle={t('total')} valeur={fcfa(total)} />
              <Fait libelle={t('piecesNb')} valeur={pieces.length ? pieces.map((p) => p.nom).join(', ') : '—'} />
            </div>
            <Champ id="pr-clauses" label={t('clauses')} facultatif aide={t('clausesAide')}>
              <Textarea id="pr-clauses" rows={3} maxLength={1000} placeholder={t('clausesExemple')} value={clauses} onChange={(e) => setClauses(e.target.value)} />
            </Champ>
            <Champ id="pr-message" label={t('message', { client: clientNom })} facultatif aide={`${message.length} / 500`}>
              <Textarea id="pr-message" rows={3} maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)} />
            </Champ>
            {mission && (
              <Champ id="pr-resume" label={t('resume')} requis aide={t('resumeAide', { n: (mission.version ?? 1) + 1 })} erreur={montrees.resume}>
                <Textarea id="pr-resume" rows={2} maxLength={300} placeholder={t('resumeExemple')} value={resume} onChange={(e) => setResume(e.target.value)} aria-invalid={!!montrees.resume || undefined} />
              </Champ>
            )}
            <Encadre ton="info">{t('info')}</Encadre>
          </div>
        )}
        <PiedFormulaire modifie>
          <Button type="button" variant="secondary" onClick={() => (etape > 0 ? setEtape(etape - 1) : void navigate({ href: mission ? ROUTES.espaceConsultant.mission(mission.id) : ROUTES.espaceConsultant.demande(demande!.id) }))}>
            {etape > 0 ? t('precedent') : t('annuler')}
          </Button>
          <Button type="button" loading={envoi} onClick={() => void suivant()}>
            {etape === 3 ? t('envoyer') : t('continuer')}
          </Button>
        </PiedFormulaire>
      </CartePro>
    </div>
  )
}
