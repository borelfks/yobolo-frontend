import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { CircleCheck, Clock } from 'lucide-react'
import { useCollection } from '@/data'
import { ModesIntervention, PhotoConsultant } from '@/modules/consultation/consultants/components/BlocsConsultant'
import { FenetrePaiement } from '@/modules/consultation/consultants/components/mes/BlocsRendezVous'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { Fait } from '@/shared/blocs/Fiche'
import { BarreEtapes, Encadre } from '@/shared/blocs/Formulaire'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { DemandeDevis, DevisConsultant } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { dateRelative } from '@/shared/utils/dates'
import { fcfa } from '@/shared/utils/format'
import { choisirDevis, relancerDevis } from '@/shared/utils/missions'
import { mesConsultationsDe } from '@/shared/utils/rendezVous'
import { ROUTES } from '@/shared/utils/routes'
import { ETAPES_DEVIS } from '@/modules/consultation/consultants/consultantsDevis'

/**
 * « 4. Comparez les devis » (canevas, page 4) : les devis reçus côte à côte (le
 * moins cher, l'écart de prix, le plus rapide), ceux qui n'ont pas encore
 * répondu (relancer) ; « Choisir ce devis » : il tient lieu de convention, le
 * client paie l'acompte et la mission commence ; les autres sont prévenus.
 */
export function ComparaisonDevis({ dd }: { dd: DemandeDevis }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'devis' })
  const { t: tc } = useTranslation()
  const { account } = useSession()
  const navigate = useNavigate()
  const experts = useCollection('experts')
  const devis = useCollection('devisConsultant').filter((d) => d.demandeDevisId === dd.id)
  const [choix, setChoix] = useState<DevisConsultant | null>(null)
  const recus = devis.filter((d) => d.montant !== undefined && (d.statut === 'envoye' || d.statut === 'retenu' || d.statut === 'nonRetenu'))
  const montants = recus.map((d) => d.montant!)
  const moinsCher = montants.length ? Math.min(...montants) : undefined
  const plusRapide = recus.length ? Math.min(...recus.map((d) => d.semaines ?? 99)) : undefined
  const choisie = dd.statut === 'choisie'
  return (
    <div className="flex flex-col gap-4">
      <BarreEtapes nombre={4} courante={3} noms={ETAPES_DEVIS.map((e) => t(`etapes.${e}`))} />
      <div className="flex flex-col gap-1">
        <h2 className="text-titre-sm font-extrabold text-foreground">{t('comparer.titre')}</h2>
        <p className="text-sm text-muted-foreground">
          {t('comparer.reference', { reference: dd.reference })} · {choisie ? t('comparer.choisi') : t('comparer.recus', { count: recus.length, total: dd.expertIds.length })}
        </p>
      </div>
      {recus.length > 0 && (
        <div className="grid gap-2.5 sm:grid-cols-3">
          <Fait libelle={t('comparer.moinsCher')} valeur={fcfa(moinsCher!)} />
          <Fait libelle={t('comparer.ecart')} valeur={fcfa(Math.max(...montants) - moinsCher!)} />
          <Fait libelle={t('comparer.plusRapide')} valeur={t('semaines', { count: plusRapide! })} />
        </div>
      )}
      <div className="grid gap-3 lg:grid-cols-3">
        {dd.expertIds.map((id) => {
          const x = experts.find((e) => e.id === id)
          const d = devis.find((v) => v.expertId === id)
          if (!x || !d) return null
          const recu = recus.includes(d)
          return (
            <article key={id} className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
              <div className="flex items-center gap-3">
                <PhotoConsultant src={x.photo || undefined} nom={x.nom} civilite={x.civilite} className="size-12" />
                <span className="flex min-w-0 flex-col">
                  <b className="text-base break-words text-foreground">{x.nom}</b>
                  {x.titre && <span className="text-meta break-words text-muted-foreground">{x.titre}</span>}
                </span>
              </div>
              {recu ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <b className="text-xl font-extrabold text-foreground">{fcfa(d.montant!)}</b>
                    {d.montant === moinsCher && recus.length > 1 && <Badge variant="green">{t('comparer.leMoinsCher')}</Badge>}
                    {d.statut === 'retenu' && <Badge variant="blue">{tc('consultation.statutsDevis.retenu')}</Badge>}
                    {d.statut === 'nonRetenu' && <Badge variant="gray">{tc('consultation.statutsDevis.nonRetenu')}</Badge>}
                  </div>
                  <span className="flex items-center gap-1.5 text-sm text-foreground-soft">
                    <Clock className="size-4" aria-hidden />
                    {t('delai', { count: d.semaines ?? 0 })}
                  </span>
                  <ModesIntervention modes={d.modes} />
                  <ul className="flex flex-col gap-1">
                    {d.livrables.map((l) => (
                      <li key={l} className="flex items-start gap-1.5 text-sm text-foreground-soft">
                        <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                        {l}
                      </li>
                    ))}
                  </ul>
                  {d.message && <p className="text-sm text-muted-foreground italic">« {d.message} »</p>}
                  {d.envoyeLe && <span className="text-xs text-muted-foreground">{t('recuLe', { quand: dateRelative(d.envoyeLe) })}</span>}
                  <div className="mt-auto flex flex-wrap gap-2">
                    {!choisie && <Button onClick={() => setChoix(d)}>{t('comparer.choisir')}</Button>}
                    {d.statut === 'retenu' && dd.missionId && account && (
                      <Button asChild>
                        <Lien to={mesConsultationsDe(account, 'missions', dd.missionId)}>{t('comparer.voirMission')}</Lien>
                      </Button>
                    )}
                    <Button asChild variant="outline">
                      <Lien to={ROUTES.consultant(x.id)}>{t('voirProfil')}</Lien>
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <Badge variant={d.statut === 'refuse' ? 'gray' : 'amber'} className="self-start">
                    {d.statut === 'refuse' ? t('comparer.decline') : t('comparer.attente')}
                  </Badge>
                  <p className="text-sm text-muted-foreground">{d.statut === 'refuse' ? t('comparer.declineTexte') : t('comparer.attenteTexte')}</p>
                  {d.statut === 'aEnvoyer' && !choisie && (
                    <Button
                      variant="outline"
                      className="mt-auto self-start"
                      onClick={() => {
                        void relancerDevis(dd, d).then(() => toast.success(t('comparer.relance', { consultant: x.nom })))
                      }}
                    >
                      {t('comparer.relancer')}
                    </Button>
                  )}
                </>
              )}
            </article>
          )
        })}
      </div>
      {!choisie && <Encadre ton="info">{t('comparer.info')}</Encadre>}
      {choix && (
        <FenetreChoix
          dd={dd}
          d={choix}
          nom={experts.find((e) => e.id === choix.expertId)?.nom ?? ''}
          tous={devis}
          onFermer={() => setChoix(null)}
          onChoisi={(missionId) => {
            if (account) void navigate({ href: mesConsultationsDe(account, 'missions', missionId) })
          }}
        />
      )}
    </div>
  )
}

/** Choisir un devis : l'acompte (50 %) maintenant, le solde à la remise des livrables ; il tient lieu de convention. */
function FenetreChoix({ dd, d, nom, tous, onFermer, onChoisi }: { dd: DemandeDevis; d: DevisConsultant; nom: string; tous: DevisConsultant[]; onFermer: () => void; onChoisi: (missionId: string) => void }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'devis.choix' })
  const { t: td } = useTranslation('consultation', { keyPrefix: 'devis' })
  const montant = d.montant ?? 0
  const acompte = Math.round(montant / 2)
  const autres = tous.filter((x) => x.id !== d.id && x.statut !== 'refuse').length
  return (
    <FenetrePaiement
      titre={t('titre', { consultant: nom })}
      sousTitre={t('sousTitre')}
      montant={acompte}
      libelleBouton={t('bouton', { montant: fcfa(acompte) })}
      accord={t('accord', { consultant: nom })}
      ouverte
      onFermer={onFermer}
      details={
        <>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <Fait libelle={t('montant')} valeur={fcfa(montant)} />
            <Fait libelle={t('delai')} valeur={td('semaines', { count: d.semaines ?? 0 })} />
            <Fait libelle={t('acompte')} valeur={fcfa(acompte)} />
            <Fait libelle={t('solde')} valeur={fcfa(montant - acompte)} />
          </div>
          {autres > 0 && <p className="text-xs text-muted-foreground">{t('autres', { count: autres })}</p>}
        </>
      }
      onPayer={async (moyen, numero) => {
        const m = await choisirDevis(dd, d, tous, moyen, numero)
        toast.success(t('fait'))
        onChoisi(m.id)
      }}
    />
  )
}
