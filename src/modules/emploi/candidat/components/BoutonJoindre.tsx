import { Button } from '@/shared/shadcn/button'
import { EntreeFichier } from '@/shared/blocs/EntreeFichier'

/** Un bouton « Joindre » / « Remplacer » qui ouvre le choix d'un fichier. */
export function BoutonJoindre({ libelle, onFichier }: { libelle: string; onFichier: (f: File) => void }) {
  return (
    <Button asChild variant="outline" size="sm" className="cursor-pointer focus-within:outline-2 focus-within:outline-ring">
      <label>
        {libelle}
        <EntreeFichier
          accept=".pdf,.jpg,.jpeg,.png"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) onFichier(f)
          }}
        />
      </label>
    </Button>
  )
}
