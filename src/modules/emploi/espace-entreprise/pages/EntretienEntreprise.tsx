import { useState } from 'react'
import { useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { CircleCheck, CircleDashed, CircleX, Clock, Pencil, Video } from 'lucide-react'
import { useCollection } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { EnTeteCandidat } from '@/modules/emploi/espace-entreprise/components/BlocsEntretien'
import { FaitsEntretien } from '@/shared/blocs/FaitsEntretien'
import { FenetreRefus } from '@/modules/emploi/espace-entreprise/components/FenetreRefus'
import { useDecisionCandidature } from '@/modules/emploi/espace-entreprise/hooks/useDecisionCandidature'
import { useMonEntreprise } from '@/modules/emploi/espace-entreprise/hooks/useMonEntreprise'
import { BadgeCandidature, BadgeEntretien } from '@/shared/blocs/BadgesEmploi'
import { CartePro, EntetePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { Champ, Encadre } from '@/shared/blocs/Formulaire'
import { Etape, Pastille } from '@/shared/blocs/Rangees'
import { Conversation } from '@/shared/blocs/Salle'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'
import { Button } from '@/shared/shadcn/button'
import { RadioGroup, RadioGroupOption } from '@/shared/shadcn/radio-group'
import { Textarea } from '@/shared/shadcn/textarea'
import type { Candidature, CompteRenduEntretien, Entretien } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { annulerEntretien, enregistrerCompteRendu, peutRejoindre, peutTerminer, terminerEntretien } from '@/shared/utils/entretiens'
import { SalleEntretien } from '@/shared/blocs/SalleEntretien'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { useEtatCandidature } from '@/shared/hooks/useEtatCandidature'
import { ROUTES } from '@/shared/utils/routes'

/**
 * « Détail de l'entretien » (images du client) : le candidat, les détails, son
 * avancement (proposition, confirmation, entretien, compte rendu) ; « Modifier
 * la proposition », « Annuler l'entretien » ; « Rejoindre l'entretien » (l'appel
 * s'ouvre dans la page) le jour d'un entretien en ligne confirmé ; « Marquer comme terminé » ; puis le compte
 * rendu interne (jamais vu par le candidat), la décision (retenir, mettre en
 * attente, ne pas retenir) et les échanges avec le candidat.
 */
export function EntretienEntreprise() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={3} />}>
      <Detail />
    </ChargementDonnees>
  )
}

function Detail() {
  const { t } = useTranslation('entreprise', { keyPrefix: 'entretiens' })
  const { t: tc } = useTranslation()
  const { id = '' } = useParams({ strict: false }) as { id?: string }
  const { account } = useSession()
  const { entreprise, candidatures, offres } = useMonEntreprise()
  const e = useCollection('entretiens').find((x) => x.id === id && x.entrepriseId === entreprise?.id)
  const [maintenant] = useState(() => new Date())
  const [annuler, setAnnuler] = useState(false)
  const [motif, setMotif] = useState('')
  const [terminer, setTerminer] = useState(false)
  const [params, setParams] = useParametresRecherche()
  const [salle, setSalle] = useState(params.get('rejoindre') === '1')
  const c = candidatures.find((x) => x.id === e?.candidatureId)
  if (!entreprise || !account || !e || !c) return <MessagePage type="404" />
  // L'appel s'ouvre dans la page de l'entretien ; « Quitter » y revient.
  if (salle && peutRejoindre(e, maintenant))
    return (
      <SalleEntretien
        e={e}
        moi={account}
        estEntreprise
        onQuitter={() => {
          setSalle(false)
          if (params.get('rejoindre')) setParams(new URLSearchParams(), { replace: true })
        }}
      />
    )
  const offre = offres.find((o) => o.id === e.offreId)
  const actif = e.statut === 'propose' || e.statut === 'confirme'

  const essayer = async (faire: () => Promise<unknown>, message: string) => {
    try {
      await faire()
      toast.success(message)
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <EntetePro
        racine={{ label: tc('espacePro.filEntreprise'), to: ROUTES.entreprise.root }}
        miettes={[{ label: t('titre'), to: ROUTES.entreprise.entretiens() }, { label: e.candidatNom }]}
        titre={t('detailTitre')}
        sousTitre={t('detailSousTitre', { nom: e.candidatNom, offre: offre?.titre ?? '' })}
        actions={
          actif && (
            <>
              <Button asChild variant="outline">
                <Lien to={ROUTES.entreprise.modifierEntretien(e.id)}>
                  <Pencil aria-hidden />
                  {t('modifier')}
                </Lien>
              </Button>
              <Button variant="outline" className="border-destructive text-destructive-hover" onClick={() => setAnnuler(true)}>
                {t('annulerEntretien')}
              </Button>
            </>
          )
        }
      />
      <div className="grid items-start gap-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-2">
          <CartePro titre={t('candidat')} action={<BadgeEntretien e={e} />}>
            <EnTeteCandidat c={c} offre={offre?.titre} />
            <Button asChild variant="link" className="self-start px-0">
              <Lien to={ROUTES.entreprise.candidatures(e.offreId)}>{t('voirCandidatures')}</Lien>
            </Button>
          </CartePro>
          <CartePro titre={t('detailsTitre')}>
            <FaitsEntretien e={e} />
            {e.statut === 'annule' && <Encadre ton="attention">{[t(e.annulePar === 'candidat' ? 'declinee' : 'annulee', { quand: e.annuleLe ? formaterDate(e.annuleLe, 'dateHeure') : '' }), e.motif && t('message', { motif: e.motif })].filter(Boolean).join(' ')}</Encadre>}
          </CartePro>
          {e.statut === 'termine' && <CompteRendu e={e} />}
          {e.statut === 'termine' && <Decision c={c} offre={offre?.titre} />}
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <CartePro titre={t('avancement.titre')}>
            <Avancement e={e} />
            {/* Un entretien en ligne se rejoint ici, le jour prévu, une fois confirmé (« il rejoint juste »). */}
            {e.format === 'enLigne' && actif && (
              <>
                <Button disabled={!peutRejoindre(e, maintenant)} onClick={() => setSalle(true)}>
                  <Video aria-hidden />
                  {tc('emploi.entretiens.bureau')}
                </Button>
                {!peutRejoindre(e, maintenant) && <p className="text-xs text-muted-foreground">{tc('emploi.entretiens.bureauAide')}</p>}
              </>
            )}
            {peutTerminer(e, maintenant) && (
              <Button variant="secondary" onClick={() => setTerminer(true)}>
                {t('marquerTermine')}
              </Button>
            )}
          </CartePro>
          <CartePro titre={t('echanges')} description={t('echangesAide')}>
            <Conversation fil={{ entretienId: e.id }} ouvert={e.statut !== 'annule'} moi={account} nomMoi={entreprise.nom} />
          </CartePro>
        </div>
      </div>
      <AlertDialog open={annuler} onOpenChange={setAnnuler}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('annulerTitre')}</AlertDialogTitle>
            <AlertDialogDescription>{t('annulerTexte', { nom: e.candidatNom })}</AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea aria-label={t('annulerMessage')} placeholder={t('annulerMessage')} rows={3} maxLength={300} value={motif} onChange={(ev) => setMotif(ev.target.value)} />
          <AlertDialogFooter>
            <AlertDialogCancel>{t('garder')}</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive hover:bg-destructive-hover" onClick={() => void essayer(() => annulerEntretien(e, entreprise, motif), t('annuleToast'))}>
              {t('annulerEntretien')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={terminer} onOpenChange={setTerminer}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('terminerTitre')}</AlertDialogTitle>
            <AlertDialogDescription>{t('terminerTexte')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('garder')}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void essayer(() => terminerEntretien(e), t('termineToast'))}>{t('marquerTermine')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/** L'avancement : proposition envoyée, confirmation du candidat, entretien, compte rendu. */
function Avancement({ e }: { e: Entretien }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'entretiens.avancement' })
  const fait = <Pastille icone={CircleCheck} ton="vert" />
  const attente = <Pastille icone={Clock} ton="ambre" />
  const avenir = <Pastille icone={CircleDashed} ton="gris" />
  const decline = <Pastille icone={CircleX} ton="rouge" />
  const confirme = !!e.confirmeLe && e.statut !== 'propose'
  return (
    <div>
      <Etape debut={fait} quand={formaterDate(e.proposeLe, 'dateHeure')}>
        <b>{t('proposition')}</b>
      </Etape>
      <Etape debut={e.statut === 'annule' && !confirme ? decline : confirme ? fait : attente} quand={confirme && e.confirmeLe ? formaterDate(e.confirmeLe, 'dateHeure') : undefined}>
        <b>{t('confirmation')}</b> {!confirme && <span className="text-muted-foreground">· {e.statut === 'annule' ? t(e.annulePar === 'candidat' ? 'declinee' : 'annulee') : t('enAttente')}</span>}
      </Etape>
      <Etape debut={e.statut === 'termine' ? fait : avenir} quand={formaterDate(e.quand, 'dateHeure')}>
        <b>{t('entretien')}</b>
      </Etape>
      <Etape debut={e.compteRendu ? fait : avenir} quand={e.compteRendu ? formaterDate(e.compteRendu.le, 'dateHeure') : undefined}>
        <b>{t('compteRendu')}</b>
      </Etape>
    </div>
  )
}

/** Le compte rendu interne : points abordés, observations, points à approfondir, suite envisagée. Réservé à l'équipe. */
function CompteRendu({ e }: { e: Entretien }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'entretiens.compteRendu' })
  const { t: tc } = useTranslation()
  const [points, setPoints] = useState(e.compteRendu?.points ?? '')
  const [observations, setObservations] = useState(e.compteRendu?.observations ?? '')
  const [approfondir, setApprofondir] = useState(e.compteRendu?.approfondir ?? '')
  const [suite, setSuite] = useState<CompteRenduEntretien['suite']>(e.compteRendu?.suite ?? 'poursuivre')
  const [erreur, setErreur] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const enregistrer = async () => {
    if (points.trim().length < 5 || observations.trim().length < 5) return setErreur(true)
    setEnvoi(true)
    try {
      await enregistrerCompteRendu(e, { points: points.trim(), observations: observations.trim(), approfondir: approfondir.trim() || undefined, suite })
      setErreur(false)
      toast.success(t('enregistre'))
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <CartePro titre={t('titre')} description={t('aide')}>
      <Champ id="cr-points" label={t('points')} requis erreur={erreur && points.trim().length < 5 ? t('requis') : undefined}>
        <Textarea id="cr-points" rows={3} maxLength={2000} placeholder={t('pointsExemple')} value={points} onChange={(x) => setPoints(x.target.value)} aria-invalid={(erreur && points.trim().length < 5) || undefined} />
      </Champ>
      <Champ id="cr-observations" label={t('observations')} requis erreur={erreur && observations.trim().length < 5 ? t('requis') : undefined}>
        <Textarea id="cr-observations" rows={3} maxLength={2000} placeholder={t('observationsExemple')} value={observations} onChange={(x) => setObservations(x.target.value)} aria-invalid={(erreur && observations.trim().length < 5) || undefined} />
      </Champ>
      <Champ id="cr-approfondir" label={t('approfondir')} facultatif>
        <Textarea id="cr-approfondir" rows={2} maxLength={1000} value={approfondir} onChange={(x) => setApprofondir(x.target.value)} />
      </Champ>
      <Champ id="cr-suite" label={t('suite')} requis>
        <RadioGroup id="cr-suite" value={suite} onValueChange={(v) => setSuite(v as CompteRenduEntretien['suite'])} className="grid gap-2 sm:grid-cols-2">
          <RadioGroupOption value="poursuivre">{t('suites.poursuivre')}</RadioGroupOption>
          <RadioGroupOption value="plusTard">{t('suites.plusTard')}</RadioGroupOption>
        </RadioGroup>
      </Champ>
      <Button className="self-end" loading={envoi} onClick={() => void enregistrer()}>
        {t('enregistrer')}
      </Button>
    </CartePro>
  )
}

/** La décision après l'entretien : retenir, mettre en attente, ne pas retenir (motif) ; le candidat est prévenu. */
function Decision({ c, offre }: { c: Candidature; offre?: string }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'entretiens.decision' })
  const { t: tca } = useTranslation('entreprise', { keyPrefix: 'candidatures' })
  const decider = useDecisionCandidature()
  const [refus, setRefus] = useState<Candidature | null>(null)
  const etat = useEtatCandidature()
  const ouverte = c.statut === 'nouvelle' || c.statut === 'attente'
  return (
    <CartePro titre={t('titre')} description={ouverte ? t('aide') : undefined} action={<BadgeCandidature etat={etat(c)} />}>
      {ouverte ? (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void decider(c, 'retenue')}>{tca('retenir')}</Button>
          {c.statut === 'nouvelle' && (
            <Button variant="outline" onClick={() => void decider(c, 'attente')}>
              {tca('mettreEnAttente')}
            </Button>
          )}
          <Button variant="outline" className="border-destructive text-destructive-hover" onClick={() => setRefus(c)}>
            {t('nePasRetenir')}
          </Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{t('envoyee')}</p>
      )}
      <FenetreRefus
        candidature={refus}
        offre={offre}
        onFermer={() => setRefus(null)}
        onRefuser={async (x, motif, message) => {
          if (await decider(x, 'refusee', motif, message)) setRefus(null)
        }}
      />
    </CartePro>
  )
}
