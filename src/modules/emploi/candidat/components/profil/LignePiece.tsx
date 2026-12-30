import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Clock, Eye, FileImage, FileText, Lock, RefreshCw, Trash2 } from 'lucide-react'
import { useCollection } from '@/data'
import { ACCEPTE } from '@/modules/emploi/candidat/candidatProfil'
import { EntreeFichier } from '@/shared/blocs/EntreeFichier'
import { Pastille, Rangee } from '@/shared/blocs/Rangees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { CategorieJustificatif } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { tailleFichier } from '@/shared/utils/fichiers'
import { ApercuFichier, type FichierAVoir } from '@/shared/blocs/ApercuFichier'

/** Une pièce à l'écran : déjà enregistrée (`fichierId`) ou choisie et pas encore envoyée (`fichier`). */
export type Piece = { id: string; categorie: CategorieJustificatif; nom: string; taille: number; fichierId?: string; fichier?: File; verifie?: boolean; /** La formation, l'expérience ou le projet qu'elle justifie. */ pour?: string }

/**
 * Un document joint, comme les autres pièces de l'application (`Rangee`) : une
 * pastille selon le type (rouge pour un PDF, bleue pour une photo), le nom sur
 * deux lignes au plus (en entier au survol), le type et la taille ; puis
 * Voir, Remplacer et Supprimer en boutons-icônes (40 px sur téléphone). Un
 * document vérifié par YIBOLO, ou envoyé et en vérification : Voir et « Vérifié »
 * ou « Envoyé · En vérification », sans Remplacer ni Supprimer.
 */
export function LignePiece({ piece, verrou, lecture = false, onRemplacer, onSupprimer }: { piece: Piece; /** Vérifié, ou envoyé et en vérification : ni Remplacer ni Supprimer. */ verrou?: 'verifie' | 'envoye'; /** Voir seulement (un document géré ailleurs, ex. dans « Parcours et langues »). */ lecture?: boolean; onRemplacer?: (f?: File) => void; onSupprimer?: () => void }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'dossier.justificatifs' })
  const enregistre = useCollection('fichiers').find((f) => f.id === piece.fichierId)
  const pdf = /\.pdf$/i.test(piece.nom)
  const extension = piece.nom.split('.').at(-1)?.toUpperCase()
  // Ouvrir le fichier dans l'application : celui de la base, ou celui qui vient d'être choisi (pas encore enregistré).
  const [aVoir, setAVoir] = useState<FichierAVoir | null>(null)
  const voir = () => setAVoir(piece.fichier ? { nom: piece.nom, fichier: piece.fichier } : (enregistre ?? null))
  // 40 px sur téléphone (zone de toucher), 32 px dans les cartes étroites de l'ordinateur.
  const bouton = 'size-10 shrink-0 text-muted-foreground hover:text-foreground lg:size-8'
  return (
    <>
    <ApercuFichier fichier={aVoir} onFermer={() => setAVoir(null)} />
    <Rangee
      compacte
      className="gap-2.5 py-2.5"
      debut={<Pastille icone={pdf ? FileText : FileImage} ton={pdf ? 'rouge' : 'bleu'} carree />}
      titre={
        <span className="line-clamp-2 text-sm [overflow-wrap:anywhere]" title={piece.nom}>
          {piece.nom}
        </span>
      }
      detail={[extension, tailleFichier(piece.taille)].filter(Boolean).join(' · ')}
      fin={
        <span className="flex shrink-0 items-center">
          <Button type="button" variant="ghost" size="icon" className={bouton} onClick={voir} aria-label={t('voirAria', { nom: piece.nom })} title={t('voir')}>
            <Eye className="size-[18px]" aria-hidden />
          </Button>
          {/* Vérifié par YIBOLO : il ne se retire ni ne se remplace plus. */}
          {verrou ? (
            <Badge variant={verrou === 'verifie' ? 'green' : 'blue'} className="ml-1">
              {verrou === 'verifie' ? <Lock aria-hidden /> : <Clock aria-hidden />}
              {t(verrou === 'verifie' ? 'verifie' : 'envoye')}
            </Badge>
          ) : lecture ? null : (
            <>
          <Button asChild variant="ghost" size="icon" className={cn(bouton, 'cursor-pointer focus-within:outline-2 focus-within:outline-ring')} title={t('remplacer')}>
            <label>
              <RefreshCw className="size-[18px]" aria-hidden />
              <EntreeFichier
                accept={ACCEPTE}
                className="sr-only"
                aria-label={t('remplacerAria', { nom: piece.nom })}
                onChange={(ev) => {
                  const f = ev.target.files?.[0]
                  ev.target.value = ''
                  onRemplacer?.(f)
                }}
              />
            </label>
          </Button>
          <Button type="button" variant="ghost" size="icon" className={cn(bouton, 'hover:text-destructive')} onClick={onSupprimer} aria-label={t('supprimerAria', { nom: piece.nom })} title={t('supprimer')}>
            <Trash2 className="size-[18px]" aria-hidden />
          </Button>
            </>
          )}
        </span>
      }
    />
    </>
  )
}
