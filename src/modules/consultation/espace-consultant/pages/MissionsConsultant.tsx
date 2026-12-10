import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { Briefcase, CalendarPlus, CircleCheck, Upload } from 'lucide-react'
import { useCollection } from '@/data'
import { EtapesMission, LivrablesMission, PaiementsMission, PropositionMission, SectionMission } from '@/modules/consultation/consultants/components/mission/BlocsMission'
import { BadgeMission } from '@/shared/blocs/BadgesConsultation'
import { Conversation } from '@/modules/consultation/consultants/components/salle/BlocsSalle'
import { LigneRdv } from '@/modules/consultation/espace-consultant/components/BlocsAgenda'
import { BandeauVerification, EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { FenetreDeposer, FenetrePlanifier, FenetreTerminer } from '@/modules/consultation/espace-consultant/components/FenetresMission'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { RangeePuces } from '@/modules/ecole/etablissements/components/Bases'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { CartePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState, MessagePage } from '@/shared/blocs/Etats'
import { Encadre } from '@/shared/blocs/Formulaire'
import { RangeePiece } from '@/shared/blocs/RangeePiece'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { Expert, Mission } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { fcfa } from '@/shared/utils/format'
import { totalMission } from '@/shared/utils/missions'
import { ROUTES } from '@/shared/utils/routes'

const FILTRES = ['enCours', 'propositions', 'terminees', 'toutes'] as const
type Filtre = (typeof FILTRES)[number]
const garde = (f: Filtre, m: Mission) => (f === 'toutes' ? true : f === 'enCours' ? m.statut === 'enCours' || m.statut === 'aConfirmer' : f === 'propositions' ? m.statut === 'proposee' || m.statut === 'modification' : m.statut === 'terminee' || m.statut === 'refusee')

/**
 * Les missions du consultant (canevas, page 8) : en cours, propositions,
 * terminées ; une mission : ses étapes payées, ses livrables (« Déposer un
 * livrable »), ses points d'étape (« Planifier un rendez-vous »), ses
 * paiements (sa part), les messages, et « Marquer la mission terminée ».
 */
export function MissionsConsultant() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={2} />}>
      <Contenu />
    </ChargementDonnees>
  )
}

function Contenu() {
  const { t } = useTranslation('consultant', { keyPrefix: 'mission' })
  const moi = useMoiConsultant()
  const { id } = useParams({ strict: false }) as { id?: string }
  const missions = useCollection('missions')
    .filter((m) => m.expertId === moi?.id)
    .toSorted((a, b) => b.le.localeCompare(a.le))
  const [params, setParams] = useParametresRecherche()
  if (!moi) return <MessagePage type="404" />
  if (id) {
    const m = missions.find((x) => x.id === id)
    return m ? <Detail m={m} moi={moi} /> : <MessagePage type="404" />
  }
  const filtre: Filtre = FILTRES.find((f) => f === params.get('statut')) ?? 'enCours'
  const liste = missions.filter((m) => garde(filtre, m))
  return (
    <div className="flex flex-col gap-2">
      <BandeauVerification moi={moi} />
      <EnteteEspace titre={t('titre')} sousTitre={t('sousTitre')} />
      <CartePro>
        <RangeePuces ariaLabel={t('filtreAria')} valeur={filtre} onChange={(f) => setParams((p) => (f === 'enCours' ? p.delete('statut') : p.set('statut', f), p))} options={FILTRES.map((f) => ({ valeur: f, libelle: t(`filtres.${f}`, { n: missions.filter((m) => garde(f, m)).length }) }))} />
        {liste.length === 0 ? (
          <EmptyState icone={Briefcase} titre={t('vide')} texte={t('videTexte')} className="border-x-0 border-b-0 bg-transparent" />
        ) : (
          <ul>
            {liste.map((m) => (
              <li key={m.id} className="border-t border-border">
                <Lien to={ROUTES.espaceConsultant.mission(m.id)} className="flex flex-wrap items-center gap-3 py-3.5 hover:bg-row-hover sm:flex-nowrap">
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <BadgeMission statut={m.statut} />
                      {m.devisId && <Badge variant="violet">{t('devisComparatif')}</Badge>}
                    </span>
                    <b className="text-base break-words text-foreground">{m.titre}</b>
                    <span className="text-meta text-muted-foreground">
                      {m.clientNom} · {fcfa(totalMission(m))} · {t('etapesPayees', { count: m.etapes.filter((e) => e.paiementId).length, total: m.etapes.length })}
                    </span>
                  </span>
                  <span className="text-sm font-bold text-primary">{t('voir')}</span>
                </Lien>
              </li>
            ))}
          </ul>
        )}
      </CartePro>
    </div>
  )
}

function Detail({ m, moi }: { m: Mission; moi: Expert }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'mission' })
  const { t: tc } = useTranslation()
  const { account } = useSession()
  const points = useCollection('rendezVous').filter((r) => r.missionId === m.id)
  const avis = useCollection('avisConsultants').find((a) => a.id === m.avisId)
  const [fenetre, setFenetre] = useState<'deposer' | 'planifier' | 'terminer' | null>(null)
  const etat = {
    proposee: { ton: 'info' as const, texte: t('etat.proposee', { client: m.clientNom, date: formaterDate(m.le, 'abregee') }) },
    modification: { ton: 'attention' as const, texte: t('etat.modification', { points: m.modification?.points.join(', ') ?? '', detail: m.modification?.detail ?? '' }) },
    refusee: { ton: 'attention' as const, texte: t('etat.refusee', { motif: [m.refus?.motif, m.refus?.detail].filter(Boolean).join(' : ') }) },
    enCours: { ton: 'info' as const, texte: t('etat.enCours') },
    aConfirmer: { ton: 'info' as const, texte: t('etat.aConfirmer', { client: m.clientNom }) },
    terminee: { ton: 'succes' as const, texte: avis ? t('etat.termineeAvis', { note: avis.note }) : t('etat.terminee') },
  }[m.statut]
  return (
    <div className="flex flex-col gap-2">
      <EnteteEspace
        titre={m.titre}
        sousTitre={t('pour', { client: m.clientNom, type: tc(`consultation.typesClient.${m.clientType}`) })}
        miettes={[{ label: t('titre'), to: ROUTES.espaceConsultant.missions }, { label: m.reference }]}
        actions={
          <span className="flex flex-wrap gap-2">
            {m.statut === 'modification' && (
              <Button asChild>
                <Lien to={ROUTES.espaceConsultant.nouvelleVersion(m.id)}>{t('actions.nouvelleVersion')}</Lien>
              </Button>
            )}
            {m.statut === 'enCours' && (
              <>
                <Button variant="secondary" onClick={() => setFenetre('planifier')}>
                  <CalendarPlus aria-hidden /> {t('actions.planifier')}
                </Button>
                <Button onClick={() => setFenetre('terminer')}>
                  <CircleCheck aria-hidden /> {t('actions.terminer')}
                </Button>
              </>
            )}
          </span>
        }
      />
      <CartePro titre={t('etapesTitre')} action={<BadgeMission statut={m.statut} />}>
        <Encadre ton={etat.ton}>{etat.texte}</Encadre>
        <EtapesMission m={m} />
        <SectionMission
          titre={t('livrablesTitre')}
          action={
            m.statut === 'enCours' && (
              <Button size="sm" onClick={() => setFenetre('deposer')}>
                <Upload aria-hidden /> {t('actions.deposer')}
              </Button>
            )
          }
        >
          <LivrablesMission m={m} vide={t('aucunLivrable')} />
        </SectionMission>
        {points.length > 0 && (
          <SectionMission titre={t('points')}>
            <ul>
              {points.map((r) => (
                <LigneRdv key={r.id} r={r} avecJour />
              ))}
            </ul>
          </SectionMission>
        )}
        <SectionMission titre={t('paiementsTitre')}>
          <PaiementsMission m={m} consultant />
        </SectionMission>
      </CartePro>
      <CartePro titre={t('proposition')}>
        <PropositionMission m={m} />
        {m.pieces.length > 0 && (
          <div>
            {m.pieces.map((p) => (
              <RangeePiece key={p.fichierId ?? p.nom} titre={p.nom} fichierId={p.fichierId} />
            ))}
          </div>
        )}
      </CartePro>
      {account && (
        <CartePro titre={t('messages')}>
          <Conversation fil={{ missionId: m.id }} ouvert={m.statut !== 'refusee' && m.statut !== 'terminee'} moi={account} nomMoi={moi.nom} />
        </CartePro>
      )}
      {fenetre === 'deposer' && <FenetreDeposer m={m} onFermer={() => setFenetre(null)} />}
      {fenetre === 'planifier' && <FenetrePlanifier m={m} moi={moi} onFermer={() => setFenetre(null)} />}
      {fenetre === 'terminer' && <FenetreTerminer m={m} onFermer={() => setFenetre(null)} />}
    </div>
  )
}
