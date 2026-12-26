import { useTranslation } from 'react-i18next'
import type { UseFormRegisterReturn } from 'react-hook-form'
import { Champ, ChampMotDePasse, JaugeMotDePasse } from '@/shared/blocs/Formulaire'

/**
 * Le mot de passe d'un nouveau compte et sa confirmation, côte à côte, avec la
 * jauge : « Votre accès » d'une personne, « Infos » d'une école, d'une
 * entreprise ou d'un consultant (chaque compte a ses identifiants).
 */
export function NouveauMotDePasse({
  id,
  motDePasse,
  confirmation,
  valeur,
  erreurs,
}: {
  /** Le début des identifiants des deux champs. */
  id: string
  motDePasse: UseFormRegisterReturn
  confirmation: UseFormRegisterReturn
  /** Le mot de passe saisi (pour la jauge). */
  valeur: string
  erreurs: { motDePasse?: string; confirmation?: string }
}) {
  const { t } = useTranslation('auth', { keyPrefix: 'inscription.champs' })
  return (
    <div className="grid items-start gap-3.5 sm:grid-cols-2">
      <Champ id={`${id}-mdp`} label={t('motDePasse')} erreur={erreurs.motDePasse}>
        <ChampMotDePasse id={`${id}-mdp`} autoComplete="new-password" aria-invalid={!!erreurs.motDePasse || undefined} {...motDePasse} />
        <JaugeMotDePasse motDePasse={valeur} aide={t('motDePasseAide')} />
      </Champ>
      <Champ id={`${id}-confirmation`} label={t('confirmation')} erreur={erreurs.confirmation}>
        <ChampMotDePasse id={`${id}-confirmation`} autoComplete="new-password" aria-invalid={!!erreurs.confirmation || undefined} {...confirmation} />
      </Champ>
    </div>
  )
}
