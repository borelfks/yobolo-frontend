import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, Briefcase } from 'lucide-react'
import { useCollection } from '@/data'
import { AFaireMission, AvancementMission, EtapesMission, LivrablesMission, OngletsMission, ConventionMission, PaiementsMission, SectionMission, SuiviMission, type TacheMission } from '@/modules/consultation/consultants/components/mission/BlocsMission'
import { BadgeMission } from '@/shared/blocs/BadgesConsultation'
import { FenetreAccepterMission, FenetreConfirmerFin, FenetreExaminer, FenetreModifierMission, FenetrePayerEtape, FenetreRefuserMission } from '@/modules/consultation/consultants/components/mission/FenetresClient'
import { Conversation } from '@/shared/blocs/Salle'
import { ModaleAvis } from '@/modules/ecole/avis/components/ModaleAvis'
import { CarteCompte, EnTeteCompte, LigneCompte } from '@/shared/blocs/CadreCompte'
import { EmptyState } from '@/shared/blocs/Etats'
import { LogoEcole } from '@/shared/blocs/Fiche'
import { RangeePiece } from '@/shared/blocs/RangeePiece'
import { Button } from '@/shared/shadcn/button'
import type { Compte, EtapeMission, LivrableMission, Mission } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { fcfa } from '@/shared/utils/format'
import { etapeAPayer, totalMission } from '@/shared/utils/missions'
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

/**
 * Une mission, vue par le client (rangée le 2026-12-16 : « trop touffu, ça
 * embrouille ») : en tête, le titre, le consultant, l'état et « À faire
 * maintenant » (répondre à la proposition, payer une étape, examiner un
 * livrable, confirmer la fin, évaluer) ; puis les onglets Suivi (avancement,
 * étapes, livrables), Messages, La proposition, Paiements.
 */
export function DetailMission({ m, compte }: { m: Mission; compte: Compte }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mission' })
  const { t: tm } = useTranslation('consultation', { keyPrefix: 'mes' })
  const x = useCollection('experts').find((e) => e.id === m.expertId)
  const nbMessages = useCollection('messagesConsultation').filter((msg) => msg.missionId === m.id).length
  const [fenetre, setFenetre] = useState<Fenetre>(null)
  const nom = x?.nom ?? ''
  const avant = m.statut === 'proposee' || m.statut === 'modification' || m.statut === 'refusee'

  // Ce que le client doit faire tout de suite (ou ce qu'il attend).
  const taches: TacheMission[] = []
  const repondre = (
    <>
      <Button onClick={() => setFenetre({ genre: 'accepter' })}>{t('actions.accepter')}</Button>
      <Button variant="secondary" onClick={() => setFenetre({ genre: 'modifier' })}>
        {t('actions.modifier')}
      </Button>
      <Button variant="destructive" onClick={() => setFenetre({ genre: 'refuser' })}>
        {t('actions.refuser')}
      </Button>
    </>
  )
  if (m.statut === 'proposee')
    taches.push({
      id: 'repondre',
      titre: t('afaire.repondre', { consultant: nom }),
      texte: t('afaire.repondreTexte', { montant: fcfa(totalMission(m)), date: formaterDate(m.le, 'abregee') }),
      action: repondre,
    })
  if (m.statut === 'modification') taches.push({ id: 'version', titre: t('afaire.attendreVersion', { consultant: nom }), texte: t('afaire.prevenu'), attente: true })
  if (m.statut === 'refusee') taches.push({ id: 'refusee', titre: t('afaire.refusee'), texte: t('etat.refusee', { motif: m.refus?.motif ?? '—' }), attente: true })
  if (m.statut === 'enCours') {
    const aPayer = etapeAPayer(m)
    if (aPayer)
      taches.push({
        id: 'payer',
        titre: t('afaire.payer', { n: m.etapes.indexOf(aPayer) + 1, titre: aPayer.titre }),
        texte: t('afaire.payerTexte', { montant: fcfa(aPayer.montant), date: formaterDate(aPayer.echeance, 'abregee') }),
        action: <Button onClick={() => setFenetre({ genre: 'payer', e: aPayer })}>{t('actions.payerEtape')}</Button>,
      })
    for (const l of m.livres.filter((l) => l.statut === 'aValider'))
      taches.push({
        id: `examiner-${l.id}`,
        titre: t('afaire.examiner', { titre: l.titre }),
        texte: t('afaire.examinerTexte', { date: formaterDate(l.le, 'abregee') }),
        action: <Button onClick={() => setFenetre({ genre: 'examiner', l })}>{t('actions.examiner')}</Button>,
      })
    if (taches.length === 0) taches.push({ id: 'travaille', titre: t('afaire.travaille', { consultant: nom }), texte: t('afaire.prevenu'), attente: true })
  }
  if (m.statut === 'aConfirmer')
    taches.push({
      id: 'confirmer',
      titre: t('afaire.confirmer'),
      texte: t('afaire.confirmerTexte', { consultant: nom }),
      action: (
        <>
          <Button onClick={() => setFenetre({ genre: 'confirmer' })}>{t('actions.confirmer')}</Button>
          <Button asChild variant="outline">
            <Lien to={ROUTES.help}>{t('actions.signaler')}</Lien>
          </Button>
        </>
      ),
    })
  if (m.statut === 'terminee')
    taches.push(
      m.avisId
        ? { id: 'fin', titre: t('afaire.terminee'), texte: t('etat.termineeAvis'), attente: true }
        : { id: 'avis', titre: t('afaire.evaluer', { consultant: nom }), texte: t('etat.terminee', { date: formaterDate(m.confirmeeLe ?? m.le, 'abregee') }), action: <Button onClick={() => setFenetre({ genre: 'avis' })}>{t('actions.evaluer')}</Button> },
    )

  return (
    <CarteCompte>
      <Button asChild variant="link-muted" className="self-start px-0">
        <Lien to={mesConsultationsDe(compte, 'missions')}>
          <ArrowLeft aria-hidden />
          {tm('retourMissions')}
        </Lien>
      </Button>
      <EnTeteCompte titre={m.titre} texte={t('avec', { consultant: [nom, x?.titre].filter(Boolean).join(' · ') })} action={<BadgeMission statut={m.statut} />} />
      {avant && <SuiviMission m={m} />}
      <AFaireMission taches={taches} />
      <OngletsMission
        depart={avant ? 'proposition' : 'suivi'}
        nbMessages={nbMessages}
        suivi={
          <>
            {!avant && <AvancementMission m={m} />}
            <SectionMission titre={t('etapesTitre', { montant: fcfa(totalMission(m)) })}>
              <EtapesMission m={m} />
            </SectionMission>
            {!avant && (
              <SectionMission titre={t('livrablesTitre')}>
                <LivrablesMission m={m} vide={t('aucunLivrable')} />
              </SectionMission>
            )}
          </>
        }
        messages={<Conversation fil={{ missionId: m.id }} ouvert={m.statut !== 'refusee' && m.statut !== 'terminee'} moi={compte} nomMoi={m.clientNom} />}
        proposition={
          <>
            <ConventionMission m={m} actions={m.statut === 'proposee' && repondre} />
            {m.pieces.length > 0 && (
              <SectionMission titre={t('pieces')}>
                <div>
                  {m.pieces.map((p) => (
                    <RangeePiece key={p.fichierId ?? p.nom} titre={p.nom} fichierId={p.fichierId} />
                  ))}
                </div>
              </SectionMission>
            )}
          </>
        }
        paiements={avant ? undefined : <PaiementsMission m={m} />}
        convention={!!m.accepteeLe}
      />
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
