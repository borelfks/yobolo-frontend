import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, Briefcase } from 'lucide-react'
import { useCollection } from '@/data'
import { EtapesMission, LivrablesMission, PaiementsMission, PropositionMission, SectionMission, SuiviMission } from '@/modules/consultation/consultants/components/mission/BlocsMission'
import { BadgeMission } from '@/shared/blocs/BadgesConsultation'
import { FenetreAccepterMission, FenetreConfirmerFin, FenetreExaminer, FenetreModifierMission, FenetrePayerEtape, FenetreRefuserMission } from '@/modules/consultation/consultants/components/mission/FenetresClient'
import { Conversation } from '@/modules/consultation/consultants/components/salle/BlocsSalle'
import { ModaleAvis } from '@/modules/ecole/avis/components/ModaleAvis'
import { CarteCompte, EnTeteCompte, LigneCompte } from '@/shared/blocs/CadreCompte'
import { EmptyState } from '@/shared/blocs/Etats'
import { LogoEcole } from '@/shared/blocs/Fiche'
import { Encadre } from '@/shared/blocs/Formulaire'
import { RangeePiece } from '@/shared/blocs/RangeePiece'
import { Button } from '@/shared/shadcn/button'
import type { Compte, EtapeMission, LivrableMission, Mission } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { fcfa } from '@/shared/utils/format'
import { etatEtape, totalMission } from '@/shared/utils/missions'
import { mesConsultationsDe } from '@/shared/utils/rendezVous'
import { ROUTES } from '@/shared/utils/routes'

type Fenetre = { genre: 'accepter' | 'modifier' | 'refuser' | 'confirmer' | 'avis' } | { genre: 'payer'; e: EtapeMission } | { genre: 'examiner'; l: LivrableMission } | null

/** Les missions d'un client (« Mes consultations › Missions ») : la plus récente d'abord. */
export function ListeMissions({ compte, missions }: { compte: Compte; missions: Mission[] }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mes' })
  const experts = useCollection('experts')
  if (missions.length === 0)
    return (
      <EmptyState
        icone={Briefcase}
        titre={t('vide.missions')}
        texte={t('vide.missionsTexte')}
        action={
          <Button asChild>
            <Lien to={ROUTES.consultation}>{t('trouver')}</Lien>
          </Button>
        }
        className="rounded-none border-x-0 border-b-0 bg-transparent px-4 py-8"
      />
    )
  return (
    <div>
      {[...missions]
        .sort((a, b) => b.le.localeCompare(a.le))
        .map((m) => {
          const x = experts.find((e) => e.id === m.expertId)
          return (
            <LigneCompte
              key={m.id}
              image={<LogoEcole src={x?.photo || undefined} nom={x?.nom ?? m.titre} genre="personne" civilite={x?.civilite} className="size-full text-2xl" />}
              badges={<BadgeMission statut={m.statut} />}
              titre={m.titre}
              sous={x ? [x.nom, x.titre].filter(Boolean).join(' · ') : undefined}
              details={`${fcfa(totalMission(m))} · ${t('etapesPayees', { count: m.etapes.filter((e) => e.paiementId).length, total: m.etapes.length })}`}
              actions={
                <Button asChild variant="secondary" size="md">
                  <Lien to={mesConsultationsDe(compte, 'missions', m.id)}>{t('voir')}</Lien>
                </Button>
              }
            />
          )
        })}
    </div>
  )
}

/** Une mission, vue par le client : le suivi, la proposition, les étapes à payer, les livrables à examiner, les paiements, les messages. */
export function DetailMission({ m, compte }: { m: Mission; compte: Compte }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mission' })
  const { t: tm } = useTranslation('consultation', { keyPrefix: 'mes' })
  const x = useCollection('experts').find((e) => e.id === m.expertId)
  const [fenetre, setFenetre] = useState<Fenetre>(null)
  const nom = x?.nom ?? ''
  const encadre = {
    proposee: { ton: 'info' as const, texte: t('etat.proposee', { consultant: nom, date: formaterDate(m.le, 'abregee') }) },
    modification: { ton: 'attention' as const, texte: t('etat.modification', { consultant: nom }) },
    refusee: { ton: 'attention' as const, texte: t('etat.refusee', { motif: m.refus?.motif ?? '—' }) },
    enCours: { ton: 'info' as const, texte: t('etat.enCours') },
    aConfirmer: { ton: 'succes' as const, texte: t('etat.aConfirmer', { consultant: nom }) },
    terminee: { ton: 'succes' as const, texte: m.avisId ? t('etat.termineeAvis') : t('etat.terminee', { date: formaterDate(m.confirmeeLe ?? m.le, 'abregee') }) },
  }[m.statut]
  return (
    <CarteCompte>
      <Button asChild variant="link-muted" className="self-start px-0">
        <Lien to={mesConsultationsDe(compte, 'missions')}>
          <ArrowLeft aria-hidden />
          {tm('retourMissions')}
        </Lien>
      </Button>
      <EnTeteCompte titre={m.titre} texte={t('avec', { consultant: [nom, x?.titre].filter(Boolean).join(' · ') })} action={<BadgeMission statut={m.statut} />} />
      <SuiviMission m={m} />
      <Encadre ton={encadre.ton}>{encadre.texte}</Encadre>
      {m.statut === 'proposee' && (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setFenetre({ genre: 'accepter' })}>{t('actions.accepter')}</Button>
          <Button variant="secondary" onClick={() => setFenetre({ genre: 'modifier' })}>
            {t('actions.modifier')}
          </Button>
          <Button variant="destructive" onClick={() => setFenetre({ genre: 'refuser' })}>
            {t('actions.refuser')}
          </Button>
        </div>
      )}
      {m.statut === 'aConfirmer' && (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setFenetre({ genre: 'confirmer' })}>{t('actions.confirmer')}</Button>
          <Button asChild variant="outline">
            <Lien to={ROUTES.help}>{t('actions.signaler')}</Lien>
          </Button>
        </div>
      )}
      {m.statut === 'terminee' && !m.avisId && (
        <Button className="self-start" onClick={() => setFenetre({ genre: 'avis' })}>
          {t('actions.evaluer')}
        </Button>
      )}
      <SectionMission titre={m.statut === 'proposee' || m.statut === 'modification' || m.statut === 'refusee' ? t('laProposition') : t('laMission')}>
        <PropositionMission m={m} />
      </SectionMission>
      <SectionMission titre={t('etapesTitre', { montant: fcfa(totalMission(m)) })}>
        <EtapesMission
          m={m}
          action={(e) =>
            etatEtape(m, e) === 'aPayer' && (
              <Button size="sm" onClick={() => setFenetre({ genre: 'payer', e })}>
                {t('actions.payerEtape')}
              </Button>
            )
          }
        />
      </SectionMission>
      {m.statut !== 'proposee' && m.statut !== 'refusee' && (
        <SectionMission titre={t('livrablesTitre')}>
          <LivrablesMission
            m={m}
            vide={t('aucunLivrable')}
            action={(l) =>
              l.statut === 'aValider' &&
              m.statut === 'enCours' && (
                <Button size="sm" onClick={() => setFenetre({ genre: 'examiner', l })}>
                  {t('actions.examiner')}
                </Button>
              )
            }
          />
        </SectionMission>
      )}
      {m.statut !== 'proposee' && m.statut !== 'modification' && m.statut !== 'refusee' && (
        <SectionMission titre={t('paiementsTitre')}>
          <PaiementsMission m={m} />
        </SectionMission>
      )}
      {m.pieces.length > 0 && (
        <SectionMission titre={t('pieces')}>
          <div>
            {m.pieces.map((p) => (
              <RangeePiece key={p.fichierId ?? p.nom} titre={p.nom} fichierId={p.fichierId} />
            ))}
          </div>
        </SectionMission>
      )}
      <SectionMission titre={t('messages')}>
        <Conversation fil={{ missionId: m.id }} ouvert={m.statut !== 'refusee' && m.statut !== 'terminee'} moi={compte} nomMoi={m.clientNom} />
      </SectionMission>
      {fenetre?.genre === 'accepter' && <FenetreAccepterMission m={m} onFermer={() => setFenetre(null)} />}
      {fenetre?.genre === 'modifier' && <FenetreModifierMission m={m} onFermer={() => setFenetre(null)} />}
      {fenetre?.genre === 'refuser' && <FenetreRefuserMission m={m} onFermer={() => setFenetre(null)} />}
      {fenetre?.genre === 'payer' && <FenetrePayerEtape m={m} e={fenetre.e} onFermer={() => setFenetre(null)} />}
      {fenetre?.genre === 'examiner' && <FenetreExaminer m={m} l={fenetre.l} onFermer={() => setFenetre(null)} />}
      {fenetre?.genre === 'confirmer' && <FenetreConfirmerFin m={m} onFermer={() => setFenetre(null)} onConfirmee={() => setFenetre({ genre: 'avis' })} />}
      {fenetre?.genre === 'avis' && <ModaleAvis genre="consultant" id={m.expertId} nom={nom} rendezVous={{ id: m.id, expertId: m.expertId, titre: m.titre, mission: true }} open onClose={() => setFenetre(null)} />}
    </CarteCompte>
  )
}
