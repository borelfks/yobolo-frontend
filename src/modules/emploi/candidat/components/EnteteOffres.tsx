import { useTranslation } from 'react-i18next'
import { CartesLiens, type CarteLien } from '@/modules/ecole/etablissements/components/liste/CartesLiens'
import type { TypeContrat } from '@/shared/types'
import { CONTRATS, ICONE_CONTRAT } from '@/shared/utils/emploi'
import { num } from '@/shared/utils/format'

/** La teinte de chaque type d'offre (comme les cartes des types d'école). */
const PASTILLES: Record<TypeContrat, string> = {
  Emploi: 'bg-primary-tint text-primary',
  Stage: 'bg-tone-violet-soft text-tone-violet',
  Apprentissage: 'bg-tone-orange-soft text-tone-orange',
}

/** La photo du haut selon le type d'offre (découpées des images du client). */
const PHOTOS: Record<TypeContrat, string> = {
  Emploi: '/images/maquette/emploi-hero.jpg',
  Stage: '/images/maquette/emploi-hero-stage.jpg',
  Apprentissage: '/images/maquette/emploi-hero-apprentissage.jpg',
}

/**
 * Le haut de la liste des offres, comme les images du client (2026-12-24),
 * dans le style de l'application (sans le trait vert, retiré à la demande) :
 * le titre, sa phrase et la photo **du type choisi** (Emplois : « Trouvez une
 * opportunité… » ; Stages : « Trouvez un stage… » ; Contrats d’apprentissage :
 * « Apprenez un métier… ») ; la photo est cachée sur téléphone.
 */
export function BandeauOffres({ type }: { type: TypeContrat }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'liste' })
  return (
    <section className="flex flex-col gap-4 border-b border-border bg-card px-4 py-5 sm:rounded-lg sm:border sm:p-6 lg:flex-row lg:items-center lg:gap-8">
      <div className="flex flex-col gap-2 lg:flex-[1_1_0]">
        <h1 className="text-2xl leading-tight font-extrabold tracking-[-0.01em] text-foreground sm:text-titre-xl">{t(`parType.${type}.titre`)}</h1>
        <p className="text-sm text-muted-foreground sm:text-intro">{t(`parType.${type}.intro`)}</p>
      </div>
      <img src={PHOTOS[type]} alt={t(`parType.${type}.photo`)} className="h-44 w-full rounded-lg object-cover object-[center_30%] max-sm:hidden lg:flex-[1.2_1_0]" />
    </section>
  )
}

/**
 * Les types d'offre en cartes, comme les types de la page École (image du
 * client) : Emplois, Stages, Contrats d’apprentissage, sans nombre ; la liste
 * s'ouvre sur Emplois (plus de « Toutes les offres », retiré à la demande) ;
 * la carte choisie en bleu. Sur téléphone, de petits onglets aux noms courts
 * (« Contrats »).
 */
export function TypesOffres({ actif, vers }: { actif: TypeContrat; vers: (c: TypeContrat) => string }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'liste' })
  const { t: tc } = useTranslation()
  const cartes: CarteLien[] = CONTRATS.map((c) => ({ cle: c, libelle: tc(`emploi.contratsPluriel.${c}`), court: t(`courts.${c}`), icone: ICONE_CONTRAT[c], pastille: PASTILLES[c], vers: vers(c), actif: actif === c }))
  return <CartesLiens cartes={cartes} aria={t('contratsAria')} trois />
}

/** « Offres en cours » (« Stages en cours »…) et leur nombre, selon le type choisi, au-dessus de la liste (images du client). */
export function TitreOffres({ type, nombre }: { type: TypeContrat; nombre: number }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'liste' })
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 pt-2 sm:px-0">
      <h2 className="text-xl font-extrabold text-foreground sm:text-titre-sm">{t(`parType.${type}.enCours`)}</h2>
      <p className="text-sm text-muted-foreground">{t(`parType.${type}.nombre`, { count: nombre, n: num(nombre) })}</p>
    </div>
  )
}
