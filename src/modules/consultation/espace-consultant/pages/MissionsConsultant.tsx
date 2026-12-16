import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { CalendarPlus, CircleCheck, FilePen, Upload } from 'lucide-react'
import { useCollection } from '@/data'
import { AFaireMission, AvancementMission, EtapesMission, LivrablesMission, OngletsMission, ConventionMission, PaiementsMission, SectionMission, type TacheMission } from '@/modules/consultation/consultants/components/mission/BlocsMission'
import { BadgeMission } from '@/shared/blocs/BadgesConsultation'
import { Conversation } from '@/shared/blocs/Salle'
import { LigneRdv } from '@/modules/consultation/espace-consultant/components/BlocsAgenda'
import { EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { FenetreDeposer, FenetrePlanifier, FenetreTerminer } from '@/modules/consultation/espace-consultant/components/FenetresMission'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { CartePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { RangeePiece } from '@/shared/blocs/RangeePiece'
import { Button } from '@/shared/shadcn/button'
import type { Expert, Mission } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { fcfa } from '@/shared/utils/format'
import { etapeAPayer, peutTerminer } from '@/shared/utils/missions'
import { ROUTES } from '@/shared/utils/routes'

/**
 * Une mission du consultant (canevas, page 8), ouverte depuis sa demande dans « Demandes de
 * prestations » ; rangée le 2026-12-16 (« trop touffu ») : « À faire maintenant » (corriger
 * un livrable, déposer le suivant, marquer la mission terminée ; ce qu'on attend du client),
 * puis les onglets Suivi (avancement, étapes, livrables, points d'étape), Messages, La
 * proposition, Paiements (sa part) ; « Planifier un rendez-vous » en haut.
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
  const nbMessages = useCollection('messagesConsultation').filter((x) => x.missionId === m.id).length
  const [fenetre, setFenetre] = useState<'deposer' | 'planifier' | 'terminer' | null>(null)
  const avant = m.statut === 'proposee' || m.statut === 'modification' || m.statut === 'refusee'
  const client = m.clientNom
  const deposer = (
    <Button onClick={() => setFenetre('deposer')}>
      <Upload aria-hidden /> {t('actions.deposer')}
    </Button>
  )

  // Ce que le consultant doit faire tout de suite (ou ce qu'il attend du client).
  const taches: TacheMission[] = []
  const modifier = (m.statut === 'proposee' || m.statut === 'modification') && (
    <Button asChild variant={m.statut === 'proposee' ? 'secondary' : 'default'}>
      <Lien to={ROUTES.espaceConsultant.nouvelleVersion(m.id)}>
        <FilePen aria-hidden /> {t('actions.modifierConvention')}
      </Lien>
    </Button>
  )
  if (m.statut === 'proposee') taches.push({ id: 'reponse', titre: t('afaire.attenteReponse', { client }), texte: t('afaire.attenteReponseTexte', { date: formaterDate(m.le, 'abregee') }), action: modifier, attente: true })
  if (m.statut === 'modification')
    taches.push({
      id: 'modification',
      titre: t('afaire.modification', { client }),
      texte: [m.modification?.points.join(', '), m.modification?.detail].filter(Boolean).join(' : '),
      action: modifier,
    })
  if (m.statut === 'refusee') taches.push({ id: 'refusee', titre: t('afaire.refusee', { client }), texte: [m.refus?.motif, m.refus?.detail].filter(Boolean).join(' : '), attente: true })
  if (m.statut === 'enCours') {
    for (const l of m.livres.filter((l) => l.statut === 'ajustement')) taches.push({ id: `ajuster-${l.id}`, titre: t('afaire.ajuster', { titre: l.titre }), texte: t('afaire.ajusterTexte', { motif: l.motif ?? '—' }), action: deposer })
    if (peutTerminer(m))
      taches.push({
        id: 'terminer',
        titre: t('afaire.terminer'),
        texte: t('afaire.terminerTexte', { client }),
        action: (
          <Button onClick={() => setFenetre('terminer')}>
            <CircleCheck aria-hidden /> {t('actions.terminer')}
          </Button>
        ),
      })
    else if (!m.livres.some((l) => l.statut === 'aValider' || l.statut === 'ajustement'))
      taches.push({ id: 'deposer', titre: t('afaire.deposer'), texte: t('afaire.deposerTexte', { deposes: m.livres.length, prevus: m.livrables.length }), action: deposer })
    const aPayer = etapeAPayer(m)
    if (aPayer) taches.push({ id: 'paiement', titre: t('afaire.attentePaiement', { client, n: m.etapes.indexOf(aPayer) + 1, titre: aPayer.titre }), texte: t('afaire.attentePaiementTexte', { montant: fcfa(aPayer.montant), date: formaterDate(aPayer.echeance, 'abregee') }), attente: true })
    for (const l of m.livres.filter((l) => l.statut === 'aValider')) taches.push({ id: `valider-${l.id}`, titre: t('afaire.attenteValidation', { client, titre: l.titre }), texte: t('afaire.attenteValidationTexte', { date: formaterDate(l.le, 'abregee') }), attente: true })
  }
  if (m.statut === 'aConfirmer') taches.push({ id: 'confirmation', titre: t('afaire.attenteConfirmation', { client }), attente: true })
  if (m.statut === 'terminee') taches.push({ id: 'fin', titre: t('afaire.terminee'), texte: avis ? t('etat.termineeAvis', { note: avis.note }) : t('etat.terminee'), attente: true })

  return (
    <div className="flex flex-col gap-2">
      <EnteteEspace
        titre={m.titre}
        sousTitre={t('pour', { client, type: tc(`consultation.typesClient.${m.clientType}`) })}
        miettes={[{ label: t('demandes'), to: ROUTES.espaceConsultant.demandesEn('confirmees') }, { label: m.reference }]}
        actions={
          <span className="flex flex-wrap items-center gap-3">
            <BadgeMission statut={m.statut} />
            {m.statut === 'enCours' && (
              <Button variant="secondary" onClick={() => setFenetre('planifier')}>
                <CalendarPlus aria-hidden /> {t('actions.planifier')}
              </Button>
            )}
          </span>
        }
      />
      <CartePro titre={m.titre} titreMasque>
        <AFaireMission taches={taches} />
        <OngletsMission
          depart={avant ? 'proposition' : 'suivi'}
          nbMessages={nbMessages}
          suivi={
            <>
              {!avant && <AvancementMission m={m} />}
              <SectionMission titre={t('etapesTitre')}>
                <EtapesMission m={m} />
              </SectionMission>
              {!avant && (
                <SectionMission titre={t('livrablesTitre')} action={m.statut === 'enCours' && <Button size="sm" variant="secondary" onClick={() => setFenetre('deposer')}><Upload aria-hidden /> {t('actions.deposer')}</Button>}>
                  <LivrablesMission m={m} vide={t('aucunLivrable')} />
                </SectionMission>
              )}
              {points.length > 0 && (
                <SectionMission titre={t('points')}>
                  <ul>
                    {points.map((r) => (
                      <LigneRdv key={r.id} r={r} avecJour />
                    ))}
                  </ul>
                </SectionMission>
              )}
            </>
          }
          messages={account && <Conversation fil={{ missionId: m.id }} ouvert={m.statut !== 'refusee' && m.statut !== 'terminee'} moi={account} nomMoi={moi.nom} />}
          proposition={
            <>
              <ConventionMission m={m} actions={modifier} />
              {m.pieces.length > 0 && (
                <div>
                  {m.pieces.map((p) => (
                    <RangeePiece key={p.fichierId ?? p.nom} titre={p.nom} fichierId={p.fichierId} />
                  ))}
                </div>
              )}
            </>
          }
          paiements={avant ? undefined : <PaiementsMission m={m} consultant />}
          convention={!!m.accepteeLe}
        />
      </CartePro>
      {fenetre === 'deposer' && <FenetreDeposer m={m} onFermer={() => setFenetre(null)} />}
      {fenetre === 'planifier' && <FenetrePlanifier m={m} moi={moi} onFermer={() => setFenetre(null)} />}
      {fenetre === 'terminer' && <FenetreTerminer m={m} onFermer={() => setFenetre(null)} />}
    </div>
  )
}
