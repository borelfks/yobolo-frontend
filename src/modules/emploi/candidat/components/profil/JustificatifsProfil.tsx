import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { ArrowLeft, ArrowRight, Award, BadgeCheck, BriefcaseBusiness, CircleAlert, CircleCheck, CircleHelp, Clock, Lock, Folder, GraduationCap, IdCard, Info, Upload, type LucideIcon } from 'lucide-react'
import { newId, useCollection } from '@/data'
import { useProfilsPro } from '@/data/hooks'
import { ACCEPTE, CATEGORIES_JUSTIFICATIF, enregistrerProfil, enVerification, estObligatoire, etatPieces, nouvelleReference, profilDossierComplet, TYPES_ACCEPTES } from '@/modules/emploi/candidat/candidatProfil'
import { EnTeteDossier } from '@/modules/emploi/candidat/components/dossier/EnTeteDossier'
import { LignePiece, type Piece } from '@/modules/emploi/candidat/components/profil/LignePiece'
import { BadgePieces, EtapesVerification } from '@/modules/emploi/candidat/components/profil/BlocsProfil'
import { ApercuFichier, type FichierAVoir } from '@/shared/blocs/ApercuFichier'
import { CarteCompte, EnTeteCompte } from '@/shared/blocs/CadreCompte'
import { EntreeFichier } from '@/shared/blocs/EntreeFichier'
import { Carte } from '@/shared/blocs/Fiche'
import { Encadre, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import type { CategorieJustificatif, Compte, JustificatifPro, ProfilPro } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { joindreFichier, TAILLE_MAX_DOCUMENT } from '@/shared/utils/fichiers'
import { ROUTES } from '@/shared/utils/routes'


const ICONES: Record<CategorieJustificatif, LucideIcon> = { identite: IdCard, diplome: GraduationCap, experience: BriefcaseBusiness, certificat: Award }
const empreinte = (pieces: { id: string; fichierId?: string }[]) => pieces.map((p) => `${p.id}:${p.fichierId ?? 'nouveau'}`).join('|')

/**
 * « Justificatifs et vérification du profil » (document du client, écran
 * 2.2, 2026-12-28), une fois le dossier envoyé : où en est la vérification
 * (les mêmes trois temps que « Dossier soumis ») et le nombre de pièces à
 * traiter, puis une ligne par pièce (les mêmes que l'étape 2 du dossier :
 * pièce d'identité et diplôme obligatoires, preuve d'expérience et
 * certifications facultatives) avec son état, « Ajouter un document » et ses
 * documents dessous (Voir, Remplacer, Supprimer) : plusieurs diplômes, preuves
 * d'expérience ou certifications ; une seule pièce d'identité. « Envoyer les pièces à vérifier »
 * renvoie le dossier à YIBOLO et ouvre « Dossier soumis » ; il reste gris tant
 * que rien n'a changé ou que les pièces obligatoires manquent. `creation` : la
 * même page sert d'étape 2 du dossier (« Ajouter mes justificatifs », comme lors
 * de la modification) : les étapes en haut, « Retour au profil » et « Enregistrer
 * et continuer » (vers la vérification) en bas.
 */
export function JustificatifsProfil({ compte, profil, creation = false }: { compte: Compte; profil?: ProfilPro; creation?: boolean }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.justificatifs' })
  const { t: td } = useTranslation('candidat', { keyPrefix: 'dossier' })
  const { t: tc } = useTranslation()
  const navigate = useNavigate()
  const profils = useProfilsPro()
  const enregistrees: Piece[] = profil?.justificatifs ?? []
  const [pieces, setPieces] = useState<Piece[]>(enregistrees)
  const [enCours, setEnCours] = useState<'plusTard' | 'envoyer' | null>(null)
  // Les pièces obligatoires encore vides après un envoi refusé : en rouge, avec leur message dessous.
  const [manque, setManque] = useState<CategorieJustificatif[]>([])
  const modifie = empreinte(pieces) !== empreinte(enregistrees)
  const statut = profil?.statut
  // En vérification : la page se lit seulement ; rien ne s'ajoute, ne se remplace ni ne se retire avant la décision de YIBOLO.
  const lecture = !creation && enVerification(profil)
  const etats = CATEGORIES_JUSTIFICATIF.map((c) => ({ c, etat: etatPieces(c, pieces.filter((p) => p.categorie === c), statut) }))
  const aTraiter = etats.filter((x) => x.etat === 'aFournir' || x.etat === 'actionRequise').length
  const projetPret = profilDossierComplet(profil)
  // L'état du dossier en un badge : des pièces à traiter, prêtes à envoyer, en cours de vérification, ou vérifié.
  const resume = aTraiter
    ? { variante: 'amber' as const, icone: CircleAlert, texte: t('aTraiter', { count: aTraiter }) }
    : modifie || !statut
      ? { variante: 'blue' as const, icone: CircleCheck, texte: t('aJour') }
      : statut === 'Validé'
        ? { variante: 'green' as const, icone: BadgeCheck, texte: t('verifie') }
        : { variante: 'amber' as const, icone: Clock, texte: t('enCours') }
  // Envoyer : les pièces obligatoires et le projet sont prêts, et il y a du nouveau (des pièces changées, ou un dossier non validé).
  const peutEnvoyer = projetPret && (modifie || statut === 'Refusé')

  /** Un fichier accepté (PDF, JPG, PNG, 3 Mo au plus), sinon un message. */
  const accepte = (f: File) => {
    if (!TYPES_ACCEPTES.includes(f.type)) return void toast.error(t('erreurs.format'))
    if (f.size > TAILLE_MAX_DOCUMENT) return void toast.error(t('erreurs.taille'))
    return true
  }
  const ajouter = (categorie: CategorieJustificatif, f?: File) => {
    if (!f || !accepte(f)) return
    setPieces((p) => [...p, { id: newId('just'), categorie, nom: f.name, taille: f.size, fichier: f }])
    setManque((m) => m.filter((c) => c !== categorie))
  }

  /**
   * Un document vérifié, ou envoyé et en cours de vérification, ne se retire ni
   * ne se remplace (demande du 2026-12-28) ; seul un refus de l'admin le retire du dossier.
   */
  // Voir un document : tous ceux de la page, dans l'ordre, avec les flèches (« 2 / 5 »).
  const fichiers = useCollection('fichiers')
  const ordonnees = CATEGORIES_JUSTIFICATIF.flatMap((c) => pieces.filter((p) => p.categorie === c))
  const aVoir: FichierAVoir[] = ordonnees.map((p) => (p.fichier ? { nom: p.nom, fichier: p.fichier } : (fichiers.find((f) => f.id === p.fichierId) ?? { nom: p.nom })))
  const [indexVu, setIndexVu] = useState<number | null>(null)
  const verrouDe = (p: Piece) => (p.verifie ? 'verifie' : lecture || (statut === 'En attente' && !p.fichier && enregistrees.some((x) => x.id === p.id)) ? 'envoye' : undefined)

  /**
   * Les pièces obligatoires sont-elles là ? Sinon, comme un champ de formulaire
   * (pas de message éphémère) : chaque pièce manquante en rouge avec son message,
   * la page descend jusqu'à la première et son bouton reçoit le focus.
   */
  const piecesPretes = () => {
    const vides = CATEGORIES_JUSTIFICATIF.filter((c) => estObligatoire(c) && !pieces.some((p) => p.categorie === c))
    setManque(vides)
    if (!vides.length) return true
    const carte = document.getElementById(`piece-${vides[0]}`)
    carte?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    carte?.querySelector<HTMLInputElement>('input[type=file]')?.focus({ preventScroll: true })
    return false
  }
  const remplacer = (id: string, f?: File) => {
    if (!f || !accepte(f)) return
    setPieces((p) => p.map((x) => (x.id === id ? { ...x, nom: f.name, taille: f.size, fichier: f, fichierId: undefined } : x)))
  }

  /** À la création (étape 2 du dossier) : les pièces obligatoires, puis la vérification (étape 3). */
  const continuer = async () => {
    if (!piecesPretes()) return
    await enregistrer(false)
    void navigate({ href: ROUTES.profilPro('verification'), ignoreBlocker: true })
  }

  const enregistrer = async (envoyer: boolean) => {
    setEnCours(envoyer ? 'envoyer' : 'plusTard')
    try {
      const justificatifs: JustificatifPro[] = []
      for (const p of pieces) {
        const fichierId = p.fichier ? (await joindreFichier(p.fichier)).id : p.fichierId
        if (fichierId) justificatifs.push({ id: p.id, categorie: p.categorie, fichierId, nom: p.nom, taille: p.taille, ...(p.verifie ? { verifie: true } : {}) })
      }
      const { revalide } = await enregistrerProfil(compte.id, profil, { justificatifs, ...(envoyer ? { reference: profil?.reference ?? nouvelleReference(profils) } : {}) }, { envoyer })
      if (envoyer || revalide) {
        toast.success(t('envoyees'))
        void navigate({ href: ROUTES.profilPro('soumis'), ignoreBlocker: true })
      } else {
        setPieces(justificatifs)
        if (!creation) toast.success(t('enregistrees'))
      }
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    } finally {
      setEnCours(null)
    }
  }

  return (
    <div className="flex flex-col gap-2 lg:gap-4">
      {creation ? (
        // La création : l'étape 2 du dossier, avec ses trois étapes en haut.
        <EnTeteDossier etape={1} titre={td('justificatifs.titre')} texte={td('justificatifs.texte')} />
      ) : (
      <CarteCompte className="gap-5">
        <EnTeteCompte titre={t('titre')} texte={t('texte')} />
        {/* Où en est le dossier : le titre et son état en badge, puis les trois temps sur toute la largeur. */}
        <div className="flex flex-col gap-5 rounded-lg bg-primary-wash p-4 lg:p-5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="grid size-11 shrink-0 place-items-center rounded-md bg-card text-primary">
              <Folder className="size-6" aria-hidden />
            </span>
            <b className="text-base text-foreground lg:text-lg">{t('dossier')}</b>
            <Badge variant={resume.variante} className="h-7 gap-1.5 px-3 text-meta [&>svg]:size-4">
              <resume.icone aria-hidden />
              {resume.texte}
            </Badge>
          </div>
          <div className="rounded-lg bg-card px-2 py-4 sm:px-4">
            <EtapesVerification profil={profil} aEnvoyer={modifie} />
          </div>
        </div>
        {!projetPret && (
          <Encadre ton="attention">
            {t('projet')}{' '}
            <Lien to={ROUTES.profilPro('modifier')} className="font-bold">
              {t('projetLien')}
            </Lien>
          </Encadre>
        )}
      </CarteCompte>
      )}

      {etats.map(({ c, etat }) => {
        const Icone = ICONES[c]
        const siennes = pieces.filter((p) => p.categorie === c)
        // Plusieurs documents par pièce (diplômes, preuves d'expérience, certifications) ; une seule pièce d'identité.
        const action = lecture ? null : !siennes.length ? (estObligatoire(c) ? 'ajouterDocument' : 'ajouter') : c !== 'identite' ? 'ajouterAutre' : null
        return (
          <Carte key={c} id={`piece-${c}`} className={cn('gap-3', manque.includes(c) && 'border-destructive sm:border-destructive')}>
            <div className="flex items-start gap-3.5 lg:items-center lg:gap-5">
              <span className="grid size-12 shrink-0 place-items-center rounded-md bg-primary-wash text-primary">
                <Icone className="size-6" aria-hidden />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-2 lg:flex-row lg:items-center lg:gap-5">
                <div className="flex min-w-0 flex-col gap-0.5 lg:flex-1">
                  <h2 className="text-base font-extrabold text-foreground lg:text-lg">
                    {t(`categories.${c}.titre`)} {!estObligatoire(c) && <i className="text-sm font-normal text-muted-foreground">{t('facultatif')}</i>}
                  </h2>
                  <p className="text-sm text-foreground-soft max-lg:hidden">{t(`categories.${c}.texte`)}</p>
                  <p className="text-xs text-muted-foreground">{t('format')}</p>
                </div>
                <div className="flex min-w-0 flex-col items-start gap-1 lg:w-60">
                  <BadgePieces etat={etat} />
                  {manque.includes(c) && <span className="text-xs font-semibold text-destructive">{t(`erreurs.manque.${c === 'identite' ? 'identite' : 'diplome'}`)}</span>}
                  {etat === 'actionRequise' && <span className="text-xs text-foreground-soft">{profil?.motifRefus || t('actionRequise')}</span>}
                </div>
              </div>
              <div className="flex shrink-0 justify-end lg:min-w-52">
                {action && (
                  <Button asChild variant="outline" size="md" className="cursor-pointer focus-within:outline-2 focus-within:outline-ring max-lg:size-10 max-lg:rounded-md max-lg:px-0">
                    <label>
                      <Upload aria-hidden />
                      <span className="max-lg:sr-only">{t(action)}</span>
                      <EntreeFichier
                        accept={ACCEPTE}
                        className="sr-only"
                        aria-label={`${t(action)} : ${t(`categories.${c}.titre`)}`}
                        onChange={(ev) => {
                          const f = ev.target.files?.[0]
                          ev.target.value = ''
                          ajouter(c, f)
                        }}
                      />
                    </label>
                  </Button>
                )}
              </div>
            </div>
            {/* Les documents joints : Voir, Remplacer, Supprimer (comme à l'étape 2 du dossier). */}
            {siennes.length > 0 && (
              <div className="flex flex-col border-t border-border lg:ml-[62px]">
                {siennes.map((p) => (
                  <LignePiece key={p.id} piece={p} verrou={verrouDe(p)} onVoir={() => setIndexVu(ordonnees.findIndex((x) => x.id === p.id))} onRemplacer={(f) => remplacer(p.id, f)} onSupprimer={() => setPieces((x) => x.filter((y) => y.id !== p.id))} />
                ))}
              </div>
            )}
          </Carte>
        )
      })}

      <ApercuFichier fichiers={aVoir} index={indexVu} onFermer={() => setIndexVu(null)} />
      <Encadre ton="info" icone={Info} className="mx-4 lg:mx-0">
        {t('prive')}
      </Encadre>
      {lecture ? (
        <Encadre ton="attention" icone={Lock} className="mx-4 lg:mx-0">
          {t('verrouille')}
        </Encadre>
      ) : creation ? (
        <PiedFormulaire
          modifie={modifie}
          debut={
            <Button type="button" variant="outline" className="w-full lg:w-auto" onClick={() => void navigate({ href: ROUTES.profilPro() })}>
              <ArrowLeft aria-hidden />
              {td('justificatifs.retour')}
            </Button>
          }
        >
          <Button type="button" loading={enCours === 'plusTard'} onClick={() => void continuer()}>
            {td('enregistrerContinuer')}
            <ArrowRight aria-hidden />
          </Button>
        </PiedFormulaire>
      ) : (
      <PiedFormulaire
        modifie={modifie}
        debut={
          <Lien to={ROUTES.help} className="inline-flex items-center gap-2 text-sm font-bold max-lg:hidden">
            <CircleHelp className="size-5" aria-hidden />
            {t('aide')}
          </Lien>
        }
      >
        <Button type="button" variant="outline" disabled={!modifie || !!enCours} loading={enCours === 'plusTard'} onClick={() => void enregistrer(false)}>
          <span className="lg:hidden">{t('plusTardCourt')}</span>
          <span className="max-lg:hidden">{t('plusTard')}</span>
        </Button>
        <Button type="button" disabled={!peutEnvoyer || !!enCours} loading={enCours === 'envoyer'} onClick={() => piecesPretes() && void enregistrer(true)}>
          {t('envoyer')}
        </Button>
      </PiedFormulaire>
      )}
      <Lien to={ROUTES.help} className="inline-flex items-center justify-center gap-2 pb-2 text-sm font-bold lg:hidden">
        <CircleHelp className="size-5" aria-hidden />
        {t('aide')}
      </Lien>
    </div>
  )
}
