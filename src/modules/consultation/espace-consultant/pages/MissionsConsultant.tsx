import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { CalendarPlus, CircleCheck, Upload } from 'lucide-react'
import { useCollection } from '@/data'
import { EtapesMission, LivrablesMission, PaiementsMission, PropositionMission, SectionMission } from '@/modules/consultation/consultants/components/mission/BlocsMission'
import { BadgeMission } from '@/shared/blocs/BadgesConsultation'
import { Conversation } from '@/modules/consultation/consultants/components/salle/BlocsSalle'
import { LigneRdv } from '@/modules/consultation/espace-consultant/components/BlocsAgenda'
import { EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { FenetreDeposer, FenetrePlanifier, FenetreTerminer } from '@/modules/consultation/espace-consultant/components/FenetresMission'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { CartePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { Encadre } from '@/shared/blocs/Formulaire'
import { RangeePiece } from '@/shared/blocs/RangeePiece'
import { Button } from '@/shared/shadcn/button'
import type { Expert, Mission } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { ROUTES } from '@/shared/utils/routes'

/**
 * Une mission du consultant (canevas, page 8), ouverte depuis sa demande dans « Demandes de
 * prestations » : ses étapes payées, ses livrables (« Déposer un livrable »), ses points
 * d'étape (« Planifier un rendez-vous »), ses paiements (sa part), les messages, et
 * « Marquer la mission terminée ».
 */
export function MissionsConsultant() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={2} />}>
      <Contenu />
    </ChargementDonnees>
  )
}

function Contenu() {
  const moi = useMoiConsultant()
  const { id } = useParams({ strict: false }) as { id?: string }
  const m = useCollection('missions').find((x) => x.id === id && x.expertId === moi?.id)
  return moi && m ? <Detail m={m} moi={moi} /> : <MessagePage type="404" />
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
        miettes={[{ label: t('demandes'), to: ROUTES.espaceConsultant.demandesEn('confirmees') }, { label: m.reference }]}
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
