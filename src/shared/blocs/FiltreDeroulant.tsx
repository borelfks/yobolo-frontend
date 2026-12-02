import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/shadcn/select'

type Option<V extends string> = { valeur: V; libelle: string }

/**
 * Une liste déroulante de filtre, à côté de la recherche d'une liste (canevas
 * « LISTES ») : pleine largeur sur téléphone, à sa taille sur ordinateur.
 * `tous` : la première option (« Tous les statuts », « Toutes les notes »…).
 */
export function FiltreDeroulant<V extends string>({ label, valeur, options, surChoix, tous }: { label: string; valeur: V; options: Option<V>[]; surChoix: (v: V) => void; tous?: Option<V> }) {
  const liste = tous ? [tous, ...options] : options
  return (
    <Select
      value={valeur}
      onValueChange={(v) => {
        const choisie = liste.find((o) => o.valeur === v)
        if (choisie) surChoix(choisie.valeur)
      }}
    >
      <SelectTrigger aria-label={label} className="w-full md:w-auto md:flex-none">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {liste.map((o) => (
          <SelectItem key={o.valeur} value={o.valeur}>
            {o.libelle}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
