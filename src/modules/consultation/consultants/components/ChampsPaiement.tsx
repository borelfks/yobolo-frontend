import { useTranslation } from 'react-i18next'
import { CreditCard } from 'lucide-react'
import { LogoMarque } from '@/shared/blocs/LogoMarque'
import type { SaisiePaiement } from '@/modules/consultation/consultants/paiementClient'
import { Champ, ChampTelephone, ChampTexte, Encadre } from '@/shared/blocs/Formulaire'
import { RadioGroup, RadioGroupCard } from '@/shared/shadcn/radio-group'
import type { MoyenPaiement } from '@/shared/types'
import { MOYENS_PAIEMENT } from '@/shared/utils/reservations'

/**
 * Le paiement (simulé) d'un rendez-vous : MTN Mobile Money, Orange Money ou
 * carte bancaire, puis le numéro ou la carte. `erreurs` : celles à montrer
 * (après un essai de paiement).
 */
export function ChampsPaiement({ valeur, onChange, erreurs, moyens = MOYENS_PAIEMENT }: { valeur: SaisiePaiement; onChange: (v: SaisiePaiement) => void; erreurs: Partial<Record<'numero' | 'carte' | 'expiration' | 'cvc', string>>; /** Les moyens proposés (une place de formation : Mobile Money seulement). */ moyens?: readonly MoyenPaiement[] }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'paiement' })
  const { t: tc } = useTranslation()
  const maj = (champs: Partial<SaisiePaiement>) => onChange({ ...valeur, ...champs })
  return (
    <div className="flex flex-col gap-4">
      <RadioGroup value={valeur.moyen} onValueChange={(m) => maj({ moyen: m as MoyenPaiement })} aria-label={t('moyen')} className={moyens.length === 2 ? 'grid gap-2.5 sm:grid-cols-2' : 'grid gap-2.5 sm:grid-cols-3'}>
        {moyens.map((m) => (
          <RadioGroupCard key={m} value={m} className="gap-2.5 px-3.5 py-3">
            {m === 'carte' ? <CreditCard className="size-5 shrink-0 text-primary" aria-hidden /> : <LogoMarque marque={m} className="size-6 rounded-md" />}
            <b className="text-sm">{tc(`consultation.moyens.${m}`)}</b>
          </RadioGroupCard>
        ))}
      </RadioGroup>
      {valeur.moyen === 'carte' ? (
        <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <Champ id="pai-carte" label={t('carte')} requis erreur={erreurs.carte}>
            <ChampTexte id="pai-carte" inputMode="numeric" autoComplete="cc-number" placeholder="4242 4242 4242 4242" maxLength={19} value={valeur.carte} onChange={(e) => maj({ carte: e.target.value })} aria-invalid={!!erreurs.carte || undefined} />
          </Champ>
          <Champ id="pai-expiration" label={t('expiration')} requis erreur={erreurs.expiration}>
            <ChampTexte id="pai-expiration" inputMode="numeric" autoComplete="cc-exp" placeholder={t('expirationExemple')} maxLength={5} value={valeur.expiration} onChange={(e) => maj({ expiration: e.target.value })} aria-invalid={!!erreurs.expiration || undefined} />
          </Champ>
          <Champ id="pai-cvc" label={t('cvc')} requis erreur={erreurs.cvc}>
            <ChampTexte id="pai-cvc" inputMode="numeric" autoComplete="cc-csc" placeholder="123" maxLength={3} value={valeur.cvc} onChange={(e) => maj({ cvc: e.target.value })} aria-invalid={!!erreurs.cvc || undefined} />
          </Champ>
        </div>
      ) : (
        <Champ id="pai-numero" label={t('numero', { moyen: tc(`consultation.moyens.${valeur.moyen}`) })} requis aide={t('numeroAide')} erreur={erreurs.numero}>
          <ChampTelephone id="pai-numero" value={valeur.numero} onChange={(e) => maj({ numero: e.target.value })} aria-invalid={!!erreurs.numero || undefined} />
        </Champ>
      )}
      <Encadre ton="attention">{t('simule')}</Encadre>
    </div>
  )
}
