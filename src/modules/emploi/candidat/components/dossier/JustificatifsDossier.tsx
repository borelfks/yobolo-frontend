import { useState, type DragEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { ArrowLeft, ArrowRight, Award, BriefcaseBusiness, CloudUpload, Eye, FileImage, FileText, GraduationCap, IdCard, Info, Lock, RefreshCw, Trash2, Upload, type LucideIcon } from 'lucide-react'
import { newId, useCollection } from '@/data'
import { ACCEPTE, CATEGORIES_JUSTIFICATIF, enregistrerProfil, estObligatoire, TYPES_ACCEPTES } from '@/modules/emploi/candidat/candidatProfil'
import { EnTeteDossier } from '@/modules/emploi/candidat/components/dossier/EnTeteDossier'
import { EntreeFichier } from '@/shared/blocs/EntreeFichier'
import { Carte, TitreCarte } from '@/shared/blocs/Fiche'
import { Encadre, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { Pastille, Rangee } from '@/shared/blocs/Rangees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { CategorieJustificatif, JustificatifPro, ProfilPro } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { joindreFichier, tailleFichier, TAILLE_MAX_DOCUMENT, telecharger } from '@/shared/utils/fichiers'
import { ROUTES } from '@/shared/utils/routes'

/** Une pièce à l'écran : déjà enregistrée (`fichierId`) ou choisie et pas encore envoyée (`fichier`). */
export type Piece = { id: string; categorie: CategorieJustificatif; nom: string; taille: number; fichierId?: string; fichier?: File; verifie?: boolean }

const ICONES: Record<CategorieJustificatif, LucideIcon> = { identite: IdCard, diplome: GraduationCap, certificat: Award, experience: BriefcaseBusiness }
const empreinte = (pieces: { id: string; fichierId?: string }[]) => pieces.map((p) => `${p.id}:${p.fichierId ?? 'nouveau'}`).join('|')

/**
 * « Ajouter mes justificatifs », étape 2 du dossier (image du client,
 * 2026-12-28) : quatre cartes, Pièce d'identité et Diplômes et formations
 * (obligatoires), Preuves d'expérience, Certificats et attestations (facultatives) ;
 * dans chacune, ses formats, une zone où glisser le fichier ou « Ajouter un
 * document », puis les documents joints (Remplacer, Supprimer). Rien n'est
 * enregistré avant « Enregistrer et continuer » ; quitter avant le demande.
 */
export function JustificatifsDossier({ compteId, profil }: { compteId: string; profil: ProfilPro }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'dossier' })
  const { t: tc } = useTranslation()
  const navigate = useNavigate()
  const enregistrees: Piece[] = profil.justificatifs ?? []
  const [pieces, setPieces] = useState<Piece[]>(enregistrees)
  const [enCours, setEnCours] = useState(false)
  // Les catégories obligatoires encore vides après un « Enregistrer et continuer ».
  const [manque, setManque] = useState<CategorieJustificatif[]>([])
  const modifie = empreinte(pieces) !== empreinte(enregistrees)

  /** Un fichier accepté (PDF, JPG, PNG, 3 Mo au plus), sinon un message. */
  const accepte = (f: File) => {
    if (!TYPES_ACCEPTES.includes(f.type)) return void toast.error(t('justificatifs.erreurs.format'))
    if (f.size > TAILLE_MAX_DOCUMENT) return void toast.error(t('justificatifs.erreurs.taille'))
    return true
  }
  const ajouter = (categorie: CategorieJustificatif, f?: File) => {
    if (!f || !accepte(f)) return
    setPieces((p) => [...p, { id: newId('just'), categorie, nom: f.name, taille: f.size, fichier: f }])
    setManque((m) => m.filter((c) => c !== categorie))
  }
  const remplacer = (id: string, f?: File) => {
    if (!f || !accepte(f)) return
    setPieces((p) => p.map((x) => (x.id === id ? { ...x, nom: f.name, taille: f.size, fichier: f, fichierId: undefined } : x)))
  }
  const supprimer = (id: string) => setPieces((p) => p.filter((x) => x.id !== id))

  const continuer = async () => {
    const vides = CATEGORIES_JUSTIFICATIF.filter((c) => estObligatoire(c) && !pieces.some((p) => p.categorie === c))
    if (vides.length) {
      setManque(vides)
      document.getElementById(`justificatifs-${vides[0]}`)?.scrollIntoView({ block: 'center' })
      return
    }
    setEnCours(true)
    try {
      const justificatifs: JustificatifPro[] = []
      for (const p of pieces) {
        const joint = p.fichier ? await joindreFichier(p.fichier) : undefined
        const fichierId = joint?.id ?? p.fichierId
        if (fichierId) justificatifs.push({ id: p.id, categorie: p.categorie, fichierId, nom: p.nom, taille: p.taille })
      }
      const { revalide } = await enregistrerProfil(compteId, profil, { justificatifs })
      if (revalide) toast.info(t('revalider'))
      void navigate({ href: ROUTES.profilPro('verification'), ignoreBlocker: true })
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    } finally {
      setEnCours(false)
    }
  }

  return (
    <div className="flex flex-col gap-2 lg:gap-4">
      <EnTeteDossier etape={1} titre={t('justificatifs.titre')} texte={t('justificatifs.texte')} />
      <div className="grid gap-2 lg:grid-cols-2 lg:gap-3">
        {CATEGORIES_JUSTIFICATIF.map((c) => (
          <CarteCategorie
            key={c}
            categorie={c}
            pieces={pieces.filter((p) => p.categorie === c)}
            manque={manque.includes(c)}
            onAjouter={(f) => ajouter(c, f)}
            onRemplacer={remplacer}
            onSupprimer={supprimer}
          />
        ))}
      </div>
      <Encadre ton="info" icone={Info}>
        <b className="block">{t('justificatifs.coherence')}</b>
        {t('justificatifs.coherenceSuite')}
      </Encadre>
      <p className="flex items-center gap-2 px-4 text-sm text-foreground-soft lg:px-0">
        <Lock className="size-4 shrink-0 text-success" aria-hidden />
        {t('justificatifs.acces')}
      </p>
      <PiedFormulaire
        modifie={modifie}
        debut={
          <Button type="button" variant="outline" className="w-full lg:w-auto" onClick={() => void navigate({ href: ROUTES.profilPro() })}>
            <ArrowLeft aria-hidden />
            {t('justificatifs.retour')}
          </Button>
        }
      >
        <Button type="button" loading={enCours} onClick={() => void continuer()}>
          {t('enregistrerContinuer')}
          <ArrowRight aria-hidden />
        </Button>
      </PiedFormulaire>
    </div>
  )
}

/** Une catégorie de pièces : son titre, obligatoire ou non, ses formats, l'ajout (glisser ou choisir), puis ses documents. */
function CarteCategorie({
  categorie,
  pieces,
  manque,
  onAjouter,
  onRemplacer,
  onSupprimer,
}: {
  categorie: CategorieJustificatif
  pieces: Piece[]
  manque: boolean
  onAjouter: (f?: File) => void
  onRemplacer: (id: string, f?: File) => void
  onSupprimer: (id: string) => void
}) {
  const { t } = useTranslation('candidat', { keyPrefix: 'dossier.justificatifs' })
  const [survol, setSurvol] = useState(false)
  const Icone = ICONES[categorie]
  const obligatoire = estObligatoire(categorie)
  const deposer = (ev: DragEvent) => {
    ev.preventDefault()
    setSurvol(false)
    onAjouter(ev.dataTransfer.files[0])
  }
  return (
    <Carte className={cn('gap-3.5', manque && 'border-destructive sm:border-destructive')} id={`justificatifs-${categorie}`}>
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-md bg-primary-soft text-primary">
          <Icone className="size-6" aria-hidden />
        </span>
        <div className="flex min-w-0 flex-col items-start gap-1.5">
          <TitreCarte className="text-base leading-snug font-extrabold">{t(`categories.${categorie}.titre`)}</TitreCarte>
          <Badge variant={obligatoire ? 'red' : 'gray'}>{obligatoire ? t('obligatoire') : t('optionnel')}</Badge>
        </div>
      </div>
      <p className="text-sm text-foreground-soft">{t(`categories.${categorie}.texte`)}</p>
      <p className="flex items-start gap-2.5 rounded-md bg-muted px-3 py-2.5 text-xs text-foreground-soft">
        <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        <span>
          {t('formats')}
          <br />
          {t('taille')}
        </span>
      </p>
      <div
        onDragOver={(ev) => {
          ev.preventDefault()
          setSurvol(true)
        }}
        onDragLeave={() => setSurvol(false)}
        onDrop={deposer}
        className={cn('flex flex-col items-center gap-1.5 text-center text-sm text-foreground-soft lg:rounded-lg lg:border-2 lg:border-dashed lg:border-input lg:px-3 lg:py-4', survol && 'lg:border-primary lg:bg-primary-soft')}
      >
        <CloudUpload className="size-7 text-muted-foreground max-lg:hidden" aria-hidden />
        <span className="max-lg:hidden">{t('glisser')}</span>
        <span className="max-lg:hidden">{t('ou')}</span>
        <Button asChild variant="outline" size="md" className="cursor-pointer focus-within:outline-2 focus-within:outline-ring max-lg:w-full">
          <label>
            <Upload aria-hidden />
            {t('ajouter')}
            <EntreeFichier
              accept={ACCEPTE}
              className="sr-only"
              onChange={(ev) => {
                const f = ev.target.files?.[0]
                ev.target.value = ''
                onAjouter(f)
              }}
            />
          </label>
        </Button>
      </div>
      {manque && <p className="text-xs font-semibold text-destructive">{t(`erreurs.${categorie === 'identite' ? 'identite' : 'diplome'}`)}</p>}
      {pieces.length > 0 ? (
        <div className="flex flex-col">
          <b className="text-sm text-foreground">{t('televerses', { count: pieces.length })}</b>
          {pieces.map((p) => (
            <LignePiece key={p.id} piece={p} onRemplacer={(f) => onRemplacer(p.id, f)} onSupprimer={() => onSupprimer(p.id)} />
          ))}
        </div>
      ) : (
        <p className="flex flex-col items-center gap-2 py-2 text-center text-xs text-muted-foreground max-lg:hidden">
          <FileText className="size-9 text-muted-foreground/70" aria-hidden />
          {t('aucun')}
        </p>
      )}
    </Carte>
  )
}

/**
 * Un document joint, comme les autres pièces de l'application (`Rangee`) : une
 * pastille selon le type (rouge pour un PDF, bleue pour une photo), le nom sur
 * deux lignes au plus (en entier au survol), le type et la taille ; puis
 * Voir, Remplacer et Supprimer en boutons-icônes (40 px sur téléphone). Un
 * document vérifié par YIBOLO : Voir et « Vérifié », sans Remplacer ni Supprimer.
 */
export function LignePiece({ piece, onRemplacer, onSupprimer }: { piece: Piece; onRemplacer: (f?: File) => void; onSupprimer: () => void }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'dossier.justificatifs' })
  const enregistre = useCollection('fichiers').find((f) => f.id === piece.fichierId)
  const pdf = /\.pdf$/i.test(piece.nom)
  const extension = piece.nom.split('.').at(-1)?.toUpperCase()
  // Ouvrir le fichier : celui de la base, ou celui qui vient d'être choisi (pas encore enregistré).
  const voir = () => {
    if (piece.fichier) {
      const adresse = URL.createObjectURL(piece.fichier)
      telecharger(adresse, piece.nom)
      window.setTimeout(() => URL.revokeObjectURL(adresse), 1000)
    } else if (enregistre) telecharger(enregistre.dataUrl, enregistre.nom)
  }
  // 40 px sur téléphone (zone de toucher), 32 px dans les cartes étroites de l'ordinateur.
  const bouton = 'size-10 shrink-0 text-muted-foreground hover:text-foreground lg:size-8'
  return (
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
          {piece.verifie ? (
            <Badge variant="green" className="ml-1">
              <Lock aria-hidden />
              {t('verifie')}
            </Badge>
          ) : (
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
                  onRemplacer(f)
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
  )
}
