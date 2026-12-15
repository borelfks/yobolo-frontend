import { useTranslation } from 'react-i18next'
import { ArrowLeft, Download } from 'lucide-react'
import { useCollection } from '@/data'
import { CarteCompte } from '@/shared/blocs/CadreCompte'
import { MarqueYibolo } from '@/shared/blocs/Marque'
import { Button } from '@/shared/shadcn/button'
import type { PaiementConsultation } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { fcfa } from '@/shared/utils/format'
import { dateEtHeure } from '@/shared/utils/reservations'

/**
 * Le reçu d'un paiement (le client) ou sa facture (le consultant, `facture` :
 * qui l'émet) : YIBOLO, la référence, le client, le consultant, la prestation,
 * le rendez-vous ou l'étape de mission, le moyen de paiement, le montant.
 * « Télécharger (PDF) » l'imprime seul (sans menu ni barre). Un seul code.
 */
export function DocumentPaiement({ p, retour, libelleRetour, facture }: { p: PaiementConsultation; retour: string; /** Le lien de retour (« Mes formations ») ; sinon « Mes consultations ». */ libelleRetour?: string; facture?: { emetteur: string; detail?: string } }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mes.recu' })
  const { t: tm } = useTranslation('consultation', { keyPrefix: 'mes' })
  const { t: tc } = useTranslation()
  const x = useCollection('experts').find((e) => e.id === p.expertId)
  const r = useCollection('rendezVous').find((y) => y.id === p.rendezVousId)
  const lignes: [string, string][] = [
    [t('date'), formaterDate(p.le, 'dateHeure')],
    [facture ? t('factureA') : t('client'), p.clientNom],
    ...(facture ? [] : ([[t('consultant'), x ? [x.nom, x.titre].filter(Boolean).join(' · ') : '—']] as [string, string][])),
    [t('prestation'), p.libelle],
    ...(r ? ([[t('rendezVous'), `${dateEtHeure(r.quand)} · ${tc(`consultation.modes.${r.mode}`)}`]] as [string, string][]) : []),
    [t('moyen'), `${tc(`consultation.moyens.${p.moyen}`)} · ${p.compte}`],
    [t('statut'), p.statut === 'rembourse' ? t('rembourse', { quand: formaterDate(p.rembourseLe ?? p.le, 'abregee') }) : tc('consultation.statutsPaiement.paye')],
  ]
  return (
    <CarteCompte>
      <div data-imprimer="non" className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="link-muted" className="self-start px-0">
          <Lien to={retour}>
            <ArrowLeft aria-hidden />
            {libelleRetour ?? (facture ? t('retourRevenus') : tm('retour'))}
          </Lien>
        </Button>
        <Button onClick={() => window.print()}>
          <Download aria-hidden />
          {facture ? t('telechargerFacture') : t('telecharger')}
        </Button>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        {facture ? (
          <span className="flex flex-col gap-0.5">
            <b className="text-base text-foreground">{facture.emetteur}</b>
            {facture.detail && <span className="text-xs text-muted-foreground">{facture.detail}</span>}
          </span>
        ) : (
          <MarqueYibolo />
        )}
        <span className="flex flex-col sm:items-end sm:text-right">
          <h1 className="text-titre-sm font-extrabold text-foreground">{facture ? t('titreFacture') : t('titre')}</h1>
          <span className="text-sm font-semibold text-muted-foreground">{p.reference}</span>
        </span>
      </div>
      <dl className="flex flex-col">
        {lignes.map(([k, v]) => (
          <div key={k} className="flex flex-col gap-0.5 border-t border-border py-2.5 text-sm first:border-t-0 sm:flex-row sm:justify-between sm:gap-4">
            <dt className="shrink-0 text-muted-foreground">{k}</dt>
            <dd className="font-semibold break-words text-foreground sm:text-right">{v}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-4 border-t-2 border-foreground pt-3">
          <dt className="text-base font-extrabold text-foreground">{t('total')}</dt>
          <dd className="text-titre-sm font-extrabold text-foreground">{fcfa(p.montant)}</dd>
        </div>
      </dl>
      <p className="text-xs text-muted-foreground">{facture ? t('mentionFacture') : t('mention')}</p>
    </CarteCompte>
  )
}
