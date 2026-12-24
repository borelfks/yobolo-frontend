import { useTranslation } from 'react-i18next'
import { LayoutGrid } from 'lucide-react'
import { CartesLiens, type CarteLien } from '@/modules/ecole/etablissements/components/liste/CartesLiens'
import type { TypeContrat } from '@/shared/types'
import { ICONE_CONTRAT } from '@/shared/utils/emploi'
import { num } from '@/shared/utils/format'

/** La teinte de chaque type d'offre (comme les cartes des types d'école). */
const PASTILLES: Record<TypeContrat, string> = {
  Emploi: 'bg-primary-tint text-primary',
  Stage: 'bg-tone-violet-soft text-tone-violet',
  Apprentissage: 'bg-tone-orange-soft text-tone-orange',
}

/**
 * Le haut de la liste des offres, comme l'image du client (2026-12-24), dans
 * le style de l'application (sans le trait vert, retiré à la demande) :
 * « Trouvez une opportunité qui vous fait progresser. » et sa phrase, la photo à droite (cachée sur
 * téléphone : seule l'image de l'ordinateur est suivie, 2026-12-24).
 */
export function BandeauOffres() {
  const { t } = useTranslation('candidat', { keyPrefix: 'liste' })
  return (
    <section className="flex flex-col gap-4 border-b border-border bg-card px-4 py-5 sm:rounded-lg sm:border sm:p-6 lg:flex-row lg:items-center lg:gap-8">
      <div className="flex flex-col gap-2 lg:flex-[1_1_0]">
        <h1 className="text-2xl leading-tight font-extrabold tracking-[-0.01em] text-foreground sm:text-titre-xl">{t('titre')}</h1>
        <p className="text-sm text-muted-foreground sm:text-intro">{t('intro')}</p>
      </div>
      <img src="/images/maquette/emploi-hero.jpg" alt={t('photo')} className="h-44 w-full rounded-lg object-cover max-sm:hidden lg:flex-[1.2_1_0]" />
    </section>
  )
}

/**
 * Les types d'offre en cartes, comme les types de la page École : « Toutes
 * les offres », puis Emplois, Stages, Contrats d’apprentissage (ceux qui ont
 * des offres), sans nombre (retiré à la demande) ; la carte choisie en bleu. Sur téléphone,
 * de petits onglets aux noms courts (« Contrats »), comme l'image.
 */
export function TypesOffres({ nombres, actif, vers }: { nombres: Partial<Record<TypeContrat, number>>; actif: TypeContrat | null; vers: (c?: TypeContrat) => string }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'liste' })
  const { t: tc } = useTranslation()
  const types = (Object.keys(PASTILLES) as TypeContrat[]).filter((c) => nombres[c])
  const cartes: CarteLien[] = [
    { cle: 'toutes', libelle: t('toutes'), court: t('courts.toutes'), icone: LayoutGrid, pastille: 'bg-tone-teal-soft text-tone-teal', vers: vers(), actif: !actif },
    ...types.map((c) => ({ cle: c, libelle: tc(`emploi.contratsPluriel.${c}`), court: t(`courts.${c}`), icone: ICONE_CONTRAT[c], pastille: PASTILLES[c], vers: vers(c), actif: actif === c })),
  ]
  return <CartesLiens cartes={cartes} aria={t('contratsAria')} quatre={cartes.length === 4} />
}

/** « Offres en cours » et le nombre d'opportunités, au-dessus de la liste (image du client). */
export function TitreOffres({ nombre }: { nombre: number }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'liste' })
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 pt-2 sm:px-0">
      <h2 className="text-xl font-extrabold text-foreground sm:text-titre-sm">{t('enCours')}</h2>
      <p className="text-sm text-muted-foreground">{t('opportunites', { count: nombre, n: num(nombre) })}</p>
    </div>
  )
}
