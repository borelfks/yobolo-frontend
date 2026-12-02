import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/shadcn/select'

/**
 * Une liste déroulante de filtre, à côté de la recherche d'une liste
 * (« Tous les statuts », « Toutes les régions »…) : pleine largeur sur
 * téléphone, à sa taille sur ordinateur.
 */
export function FiltreListe<V extends string>({ label, valeur, options, surChoix }: { label: string; valeur: V; options: { valeur: V; libelle: string }[]; surChoix: (v: V) => void }) {
  return (
    <Select value={valeur} onValueChange={(v) => {
      const choisie = options.find((o) => o.valeur === v)
      if (choisie) surChoix(choisie.valeur)
    }}>
      <SelectTrigger aria-label={label} className="w-full md:w-auto md:flex-none">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.valeur} value={o.valeur}>
            {o.libelle}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
