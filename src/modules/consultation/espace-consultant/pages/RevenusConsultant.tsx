import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { toast } from 'sonner'
import { Wallet } from 'lucide-react'
import { useCollection } from '@/data'
import { DocumentPaiement } from '@/modules/consultation/consultants/components/mes/DocumentPaiement'
import { BandeauVerification, EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { BadgePaiement } from '@/shared/blocs/BadgesConsultation'
import { BandeauChiffres, CartePro, SquelettePro, type Chiffre } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState, MessagePage } from '@/shared/blocs/Etats'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Champ, ChampTelephone, ChampTexte, Encadre } from '@/shared/blocs/Formulaire'
import { Pastille, Rangee } from '@/shared/blocs/Rangees'
import { Button } from '@/shared/shadcn/button'
import { RadioGroup, RadioGroupCard } from '@/shared/shadcn/radio-group'
import type { Expert, MoyenPaiement } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { fcfa } from '@/shared/utils/format'
import { etapeAPayer, gainsDe, retirerGains } from '@/shared/utils/missions'
import { numeroValide } from '@/shared/utils/telephone'
import { ROUTES } from '@/shared/utils/routes'

/**
 * « Revenus & paiements » (canevas, page 9) : ce que ses clients ont payé, la
 * part de YIBOLO (10 %), ce qu'il peut retirer et ce qui est en attente ;
 * chaque paiement et sa facture ; ses retraits ; « Retirer mes gains » (simulé).
 */
export function RevenusConsultant() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={2} />}>
      <Contenu />
    </ChargementDonnees>
  )
}

function Contenu() {
  const { t } = useTranslation('consultant', { keyPrefix: 'revenus' })
  const { t: tc } = useTranslation()
  const moi = useMoiConsultant()
  const { id } = useParams({ strict: false }) as { id?: string }
  const paiements = useCollection('paiementsConsultation')
    .filter((p) => p.expertId === moi?.id)
    .toSorted((a, b) => b.le.localeCompare(a.le))
  const retraits = useCollection('retraits')
    .filter((r) => r.expertId === moi?.id)
    .toSorted((a, b) => b.le.localeCompare(a.le))
  const rendezVous = useCollection('rendezVous').filter((r) => r.expertId === moi?.id && r.statut === 'aPayer')
  const missions = useCollection('missions').filter((m) => m.expertId === moi?.id)
  const [retrait, setRetrait] = useState(false)
  if (!moi) return <MessagePage type="404" />
  if (id) {
    const p = paiements.find((x) => x.id === id)
    return p ? <DocumentPaiement p={p} retour={ROUTES.espaceConsultant.revenus} facture={{ emetteur: moi.nom, detail: [moi.titre, moi.ville].filter(Boolean).join(' · ') }} /> : <MessagePage type="404" />
  }
  const g = gainsDe(paiements, retraits)
  const attente = rendezVous.reduce((n, r) => n + r.montant, 0) + missions.reduce((n, m) => n + (etapeAPayer(m)?.montant ?? 0), 0)
  const chiffres: Chiffre[] = [
    { nom: t('chiffres.brut'), valeur: fcfa(g.brut) },
    { nom: t('chiffres.frais'), valeur: fcfa(g.frais) },
    { nom: t('chiffres.disponible'), valeur: fcfa(g.disponible), detail: g.retire ? t('chiffres.dejaRetire', { montant: fcfa(g.retire) }) : undefined },
    { nom: t('chiffres.attente'), valeur: fcfa(attente) },
  ]
  return (
    <div className="flex flex-col gap-2">
      <BandeauVerification moi={moi} />
      <EnteteEspace
        titre={t('titre')}
        sousTitre={t('sousTitre')}
        actions={
          <Button disabled={g.disponible <= 0} onClick={() => setRetrait(true)}>
            <Wallet aria-hidden /> {t('retirer')}
          </Button>
        }
      />
      <CartePro titre={t('chiffres.titre')} titreMasque>
        <BandeauChiffres colonnes={4} colonnesMobile={2} chiffres={chiffres} />
      </CartePro>
      <CartePro titre={t('paiements', { count: paiements.length })}>
        {paiements.length === 0 ? (
          <EmptyState titre={t('vide')} texte={t('videTexte')} className="border-x-0 border-b-0 bg-transparent" />
        ) : (
          <div>
            {paiements.map((p) => (
              <Rangee
                key={p.id}
                titre={p.libelle}
                detail={[p.clientNom, formaterDate(p.le, 'abregee'), tc(`consultation.moyens.${p.moyen}`), p.reference].join(' · ')}
                fin={
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="flex flex-col items-end text-right">
                      <b className="text-sm text-foreground">{fcfa(p.montant)}</b>
                      <span className="text-xs text-muted-foreground">{p.statut === 'paye' ? t('net', { montant: fcfa(p.montant - p.commission) }) : '—'}</span>
                    </span>
                    <BadgePaiement statut={p.statut} />
                    <Button asChild variant="outline" size="sm">
                      <Lien to={ROUTES.espaceConsultant.facture(p.id)}>{t('facture')}</Lien>
                    </Button>
                  </span>
                }
              />
            ))}
          </div>
        )}
      </CartePro>
      <CartePro titre={t('retraits')}>
        {retraits.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('aucunRetrait')}</p>
        ) : (
          <div>
            {retraits.map((r) => (
              <Rangee key={r.id} debut={<Pastille icone={Wallet} ton="vert" />} titre={t('retraitVers', { moyen: tc(`consultation.moyens.${r.moyen}`), compte: r.compte })} detail={t('retraitLe', { date: formaterDate(r.le, 'abregee') })} fin={<b className="text-sm text-foreground">{fcfa(r.montant)}</b>} />
            ))}
          </div>
        )}
      </CartePro>
      {retrait && <FenetreRetrait moi={moi} disponible={g.disponible} onFermer={() => setRetrait(false)} />}
    </div>
  )
}

/** « Retirer mes gains » : le montant (au plus le disponible) vers son Mobile Money ; simulé, il arrive sous 48 heures. */
function FenetreRetrait({ moi, disponible, onFermer }: { moi: Expert; disponible: number; onFermer: () => void }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'revenus.retrait' })
  const { t: tc } = useTranslation()
  const [montant, setMontant] = useState(String(disponible))
  const [moyen, setMoyen] = useState<MoyenPaiement>(moi.encaissement?.moyen === 'orange' ? 'orange' : 'mtn')
  const [numero, setNumero] = useState(moi.encaissement?.compte ?? '')
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const valeur = Number(montant.replace(/\s/g, ''))
  const erreurs = { montant: !(valeur >= 1000 && valeur <= disponible) ? t('erreurMontant', { max: fcfa(disponible) }) : undefined, numero: !numeroValide(numero) ? t('erreurNumero') : undefined }
  const envoyer = async () => {
    setEssai(true)
    if (erreurs.montant || erreurs.numero) return
    setEnvoi(true)
    try {
      await retirerGains(moi, valeur, moyen, numero)
      toast.success(t('fait', { montant: fcfa(valeur) }))
      onFermer()
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <Fenetre
      ouverte
      onFermer={onFermer}
      titre={t('titre')}
      sousTitre={t('sousTitre')}
      pied={
        <>
          <Button variant="outline" onClick={onFermer}>
            {t('annuler')}
          </Button>
          <Button loading={envoi} onClick={() => void envoyer()}>
            {t('bouton', { montant: fcfa(valeur || 0) })}
          </Button>
        </>
      }
    >
      <Champ id="ret-montant" label={t('montant')} requis aide={t('disponible', { montant: fcfa(disponible) })} erreur={essai ? erreurs.montant : undefined}>
        <ChampTexte id="ret-montant" inputMode="numeric" value={montant} onChange={(e) => setMontant(e.target.value.replace(/[^\d\s]/g, ''))} />
      </Champ>
      <RadioGroup value={moyen} onValueChange={(v) => setMoyen(v as MoyenPaiement)} aria-label={t('vers')} className="grid gap-2.5 sm:grid-cols-2">
        {(['mtn', 'orange'] as const).map((m) => (
          <RadioGroupCard key={m} value={m} className="px-3.5 py-3">
            <b className="text-sm">{tc(`consultation.moyens.${m}`)}</b>
          </RadioGroupCard>
        ))}
      </RadioGroup>
      <Champ id="ret-numero" label={t('numero')} requis erreur={essai ? erreurs.numero : undefined}>
        <ChampTelephone id="ret-numero" value={numero} onChange={(e) => setNumero(e.target.value)} />
      </Champ>
      <Encadre ton="attention">{t('simule')}</Encadre>
    </Fenetre>
  )
}
