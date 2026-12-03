import { useState } from 'react'
import { Search } from 'lucide-react'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'

/**
 * La recherche d'une liste (canevas : écoles, auto-écoles, offres d'emploi) :
 * un champ et « Rechercher », sous les pilules. Le texte cherché est gardé
 * dans l'adresse (`?q=`) par la page.
 */
export function RechercheListe({ valeur, placeholder, bouton, onRecherche }: { valeur: string; placeholder: string; bouton: string; onRecherche: (q: string) => void }) {
  const [texte, setTexte] = useState(valeur)
  return (
    <form
      role="search"
      className="flex items-center gap-2 px-4"
      onSubmit={(e) => {
        e.preventDefault()
        onRecherche(texte.trim())
      }}
    >
      <div className="relative min-w-0 flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input type="search" value={texte} onChange={(e) => setTexte(e.target.value)} aria-label={placeholder} placeholder={placeholder} className="pl-9" />
      </div>
      <Button type="submit" className="flex-none">
        {bouton}
      </Button>
    </form>
  )
}
