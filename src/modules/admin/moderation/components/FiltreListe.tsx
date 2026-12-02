import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/shadcn/select'

/** La valeur « tous » d'un filtre (première option : « Tous les statuts », « Toutes les notes »…). */
const TOUS = 'tous'

/**
 * Une liste déroulante de filtre, à côté de la recherche d'une liste (canevas
 * « LISTES ») : pleine largeur sur téléphone, à sa taille sur ordinateur.
 */
export function FiltreListe({ label, tous, valeur, onChange, options }: { label: string; tous: string; valeur: string; onChange: (v: string) => void; options: { valeur: string; libelle: string }[] }) {
  return (
    <Select value={valeur} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="w-full md:w-auto md:flex-none">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={TOUS}>{tous}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.valeur} value={o.valeur}>
            {o.libelle}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
