import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Search } from 'lucide-react'
import { ChampFiltre, type FiltreBarre } from '@/modules/ecole/etablissements/components/liste/ChampFiltre'
import { FILTRES_OFFRES, type FiltreOffre } from '@/modules/emploi/candidat/candidatListing'
import { Button } from '@/shared/shadcn/button'
import { cn } from '@/shared/utils/cn'

/** Les choix de la recherche des offres (un par champ ; vide : tout). */
export type ChoixOffres = Record<FiltreOffre, string>

/**
 * La recherche des offres, comme l'image du client (2026-12-24) mais dans le
 * style de la page École : Localisation (région ou ville), Niveau d’études,
 * Domaine, Métier, puis « Rechercher », sur une ligne (deux par ligne sur
 * téléphone). Les choix s'appliquent à « Rechercher » ; « Tout effacer »
 * quand une recherche est faite. `champs` donne les champs pour les choix en
 * cours (leurs nombres suivent les autres choix).
 */
export function RechercheOffres({ choix, champs, onRechercher, onEffacer }: { choix: ChoixOffres; champs: (choix: ChoixOffres) => FiltreBarre[]; onRechercher: (choix: ChoixOffres) => void; onEffacer: () => void }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'liste' })
  const [brouillon, setBrouillon] = useState(choix)
  const actifs = FILTRES_OFFRES.some((f) => choix[f])
  return (
    <form
      role="search"
      aria-label={t('rechercheAria')}
      onSubmit={(e) => {
        e.preventDefault()
        onRechercher(brouillon)
      }}
      className="flex flex-col gap-2.5 border-b border-border bg-card px-4 py-3.5 sm:rounded-lg sm:border sm:p-4"
    >
      <div className="grid grid-cols-2 gap-2.5 lg:flex">
        {champs(brouillon).map((c) => (
          <ChampFiltre
            key={c.cle}
            compact
            icone={c.icone}
            libelle={c.libelle}
            tous={c.tous}
            aide={c.aide}
            valeur={c.valeur}
            groupes={c.groupes}
            recherche={c.recherche}
            resume={c.resume}
            onChange={(v) => setBrouillon((b) => ({ ...b, [c.cle]: v }))}
            className={cn(c.cle === 'lieu' ? 'lg:flex-[1.35_1_0]' : 'lg:flex-[1_1_0]')}
          />
        ))}
        <Button type="submit" size="lg" className="h-12 max-lg:col-span-2">
          <Search className="size-[18px]" strokeWidth={2.4} aria-hidden />
          {t('rechercher')}
        </Button>
      </div>
      {actifs && (
        <Button type="button" variant="link" className="self-end px-1.5" onClick={onEffacer}>
          {t('toutEffacer')}
        </Button>
      )}
    </form>
  )
}
