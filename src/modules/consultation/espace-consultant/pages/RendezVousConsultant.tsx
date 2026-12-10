import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { useCollection } from '@/data'
import { FaitsRendezVous, FenetreAnnuler } from '@/modules/consultation/consultants/components/mes/BlocsRendezVous'
import { NotesSalle } from '@/modules/consultation/consultants/components/salle/BlocsSalle'
import { EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { ArticleAvis } from '@/modules/ecole/avis/components/BlocsAvis'
import { quandAvis } from '@/modules/ecole/avis/avisDates'
import { BadgeRendezVous } from '@/shared/blocs/BadgesConsultation'
import { CartePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { Fait } from '@/shared/blocs/Fiche'
import { Encadre } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { fcfa } from '@/shared/utils/format'
import { commissionDe, occupe } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'

/**
 * Un rendez-vous dans l'agenda du consultant : le client, la date, le lieu,
 * le paiement (et sa part, YIBOLO prélevant 10 %), le message du client ;
 * ouvrir la salle, annuler (le client est remboursé), ses notes, l'avis reçu.
 */
export function RendezVousConsultant() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={2} />}>
      <Detail />
    </ChargementDonnees>
  )
}

function Detail() {
  const { t } = useTranslation('consultant', { keyPrefix: 'rdv' })
  const { t: tc } = useTranslation()
  const moi = useMoiConsultant()
  const { id } = useParams({ strict: false }) as { id?: string }
  const r = useCollection('rendezVous').find((x) => x.id === id && x.expertId === moi?.id)
  const paiement = useCollection('paiementsConsultation').find((p) => p.id === r?.paiementId)
  const avis = useCollection('avisConsultants').find((a) => a.id === r?.avisId)
  const [maintenant] = useState(() => new Date())
  const [annuler, setAnnuler] = useState(false)
  if (!moi || !r) return <MessagePage type="404" />
  const aVenir = occupe(r) && new Date(r.quand) > maintenant
  const etat = {
    aPayer: { ton: 'attention' as const, texte: t('etat.aPayer', { client: r.clientNom }) },
    confirme: { ton: 'info' as const, texte: r.mode === 'enLigne' ? t('etat.confirmeEnLigne') : t('etat.confirme') },
    termine: { ton: 'succes' as const, texte: avis ? t('etat.avis', { note: avis.note }) : t('etat.termine') },
    annule: { ton: 'attention' as const, texte: r.annulePar === 'consultant' ? t('etat.annuleParVous', { motif: r.motifAnnulation ?? '—' }) : r.annulePar === 'yibolo' ? t('etat.annuleYibolo', { motif: r.motifAnnulation ?? '—' }) : t('etat.annuleParClient', { motif: r.motifAnnulation || '—' }) },
  }[r.statut]
  return (
    <div className="flex flex-col gap-2">
      <EnteteEspace
        titre={r.titre}
        sousTitre={t('sousTitre', { client: r.clientNom, type: tc(`consultation.typesClient.${r.clientType}`) })}
        miettes={[{ label: t('agenda'), to: ROUTES.espaceConsultant.agenda() }, { label: r.reference }]}
        actions={
          <span className="flex flex-wrap gap-2">
            {aVenir && (
              <Button variant="destructive" onClick={() => setAnnuler(true)}>
                {t('annuler')}
              </Button>
            )}
            {r.statut === 'confirme' && r.mode === 'enLigne' && (
              <Button asChild>
                <Lien to={ROUTES.salle(r.id)}>{t('salle')}</Lien>
              </Button>
            )}
          </span>
        }
      />
      <CartePro titre={t('titre')} action={<BadgeRendezVous statut={r.statut} />}>
        <Encadre ton={etat.ton}>{etat.texte}</Encadre>
        <FaitsRendezVous r={r} paiement={paiement} />
        {paiement && paiement.statut === 'paye' && <Fait libelle={t('net')} valeur={t('netValeur', { net: fcfa(paiement.montant - paiement.commission), commission: fcfa(paiement.commission) })} />}
        {!paiement && r.statut !== 'annule' && <Fait libelle={t('net')} valeur={t('netValeur', { net: fcfa(r.montant - commissionDe(r.montant)), commission: fcfa(commissionDe(r.montant)) })} />}
        {r.message && <Fait libelle={t('message')} valeur={<span className="font-normal whitespace-pre-line">{r.message}</span>} />}
        {r.demandeId && (
          <Button asChild variant="outline" className="self-start">
            <Lien to={ROUTES.espaceConsultant.demande(r.demandeId)}>{t('voirDemande')}</Lien>
          </Button>
        )}
      </CartePro>
      <CartePro titre={t('notes')}>
        <NotesSalle r={r} />
      </CartePro>
      {avis && (
        <CartePro titre={t('avisRecu')}>
          <ArticleAvis avatar={avis.avatar} nom={avis.nom} meta={quandAvis(avis.le)} note={avis.note} texte={avis.texte} />
        </CartePro>
      )}
      {annuler && <FenetreAnnuler r={r} par="consultant" ouverte onFermer={() => setAnnuler(false)} />}
    </div>
  )
}
