import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { ArrowLeft, ArrowRight, BadgeCheck, Briefcase, CircleAlert, CircleCheck, CircleHelp, Clock, Lock, Folder, GraduationCap, IdCard, Info, Lightbulb, Pencil, Upload, type LucideIcon } from 'lucide-react'
import { newId } from '@/data'
import { useProfilsPro } from '@/data/hooks'
import { ACCEPTE, categorieFormation, enregistrerProfil, enVerification, etatPieces, nouvelleReference, parcoursJustifie, piecesDuParcours, profilDossierComplet, TYPES_ACCEPTES } from '@/modules/emploi/candidat/candidatProfil'
import { EnTeteDossier } from '@/modules/emploi/candidat/components/dossier/EnTeteDossier'
import { LignePiece, type Piece } from '@/modules/emploi/candidat/components/profil/LignePiece'
import { BadgePieces, EtapesVerification } from '@/modules/emploi/candidat/components/profil/BlocsProfil'
import { CarteCompte, EnTeteCompte } from '@/shared/blocs/CadreCompte'
import { EntreeFichier } from '@/shared/blocs/EntreeFichier'
import { Carte } from '@/shared/blocs/Fiche'
import { Encadre, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import type { Compte, JustificatifPro, ProfilPro } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { joindreFichier, TAILLE_MAX_DOCUMENT } from '@/shared/utils/fichiers'
import { ROUTES } from '@/shared/utils/routes'


const empreinte = (pieces: { id: string; fichierId?: string }[]) => pieces.map((p) => `${p.id}:${p.fichierId ?? 'nouveau'}`).join('|')

/**
 * « Justificatifs et vérification du profil » (document du client, écran
 * 2.2, 2026-12-28), une fois le dossier envoyé : où en est la vérification
 * (les mêmes trois temps que « Dossier soumis ») et le nombre de pièces à
 * traiter ; puis la **pièce d'identité** (une seule, gérée ici : Voir, Remplacer,
 * Supprimer), les **documents du parcours** regroupés par formation, stage ou
 * contrat, projet, comme les cartes de « Parcours et langues », où ils
 * s'ajoutent et se remplacent (ici, on les voit ; 2026-12-30), et les **autres
 * documents** (anciens, rattachés à rien), en lecture. « Envoyer les pièces à vérifier »
 * renvoie le dossier à YIBOLO et ouvre « Dossier soumis » ; il reste gris tant
 * que rien n'a changé ou que la pièce d'identité ou une formation justifiée manque. `creation` : la
 * même page sert d'étape 2 du dossier (« Ajouter mes justificatifs », comme lors
 * de la modification) : les étapes en haut, « Retour au profil » et « Enregistrer
 * et continuer » (vers la vérification) en bas.
 */
export function JustificatifsProfil({ compte, profil, creation = false }: { compte: Compte; profil?: ProfilPro; creation?: boolean }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.justificatifs' })
  const { t: td } = useTranslation('candidat', { keyPrefix: 'dossier' })
  const { t: tp } = useTranslation('candidat', { keyPrefix: 'profilPro.edition.parcours' })
  const { t: tc } = useTranslation()
  const navigate = useNavigate()
  const profils = useProfilsPro()
  const enregistrees: Piece[] = profil?.justificatifs ?? []
  const [pieces, setPieces] = useState<Piece[]>(enregistrees)
  const [enCours, setEnCours] = useState<'plusTard' | 'envoyer' | null>(null)
  // Ce qui manque après un envoi refusé (la pièce d'identité, le parcours) : en rouge, avec son message dessous.
  const [manque, setManque] = useState<('identite' | 'parcours')[]>([])
  const modifie = empreinte(pieces) !== empreinte(enregistrees)
  const statut = profil?.statut
  // En vérification : la page se lit seulement ; rien ne s'ajoute, ne se remplace ni ne se retire avant la décision de YIBOLO.
  const lecture = !creation && enVerification(profil)
  // Les documents du parcours, lus dans le profil (ils se gèrent dans « Parcours et langues ») : par formation, stage ou contrat, projet.
  const sauvees = profil?.justificatifs ?? []
  const formations = (profil?.diplomes ?? []).map((d) => ({ id: d.id, titre: [d.intitule, d.etablissement].filter(Boolean).join(' · '), pieces: piecesDuParcours(sauvees, d.id, categorieFormation(d)) }))
  const experiences = (profil?.experiences ?? []).map((x) => ({ id: x.id, titre: [x.poste, x.entreprise].filter(Boolean).join(' · '), pieces: piecesDuParcours(sauvees, x.id) })).filter((x) => x.pieces.length)
  const projets = (profil?.projets ?? []).map((x) => ({ id: x.id, titre: x.titre, pieces: piecesDuParcours(sauvees, x.id) })).filter((x) => x.pieces.length)
  const montres = new Set([...formations, ...experiences, ...projets].flatMap((x) => x.pieces.map((j) => j.id)))
  const autres = sauvees.filter((j) => j.categorie !== 'identite' && !montres.has(j.id))
  const identite = pieces.filter((p) => p.categorie === 'identite')
  const etatIdentite = etatPieces('identite', identite, statut)
  // L'état de tous les documents du parcours (formations, stages et contrats, projets).
  const etatParcours = parcoursJustifie(profil) ? etatPieces('diplome', [...formations, ...experiences, ...projets].flatMap((x) => x.pieces), statut) : 'aFournir'
  const aTraiter = [etatIdentite, etatParcours].filter((e) => e === 'aFournir' || e === 'actionRequise').length
  const versParcours = creation ? ROUTES.profilPro() : `${ROUTES.profilPro('modifier')}?onglet=parcours`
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
  const ajouter = (f?: File) => {
    if (!f || !accepte(f)) return
    setPieces((p) => [...p, { id: newId('just'), categorie: 'identite', nom: f.name, taille: f.size, fichier: f }])
    setManque((m) => m.filter((c) => c !== 'identite'))
  }

  /**
   * Un document vérifié, ou envoyé et en cours de vérification, ne se retire ni
   * ne se remplace (demande du 2026-12-28) ; seul un refus de l'admin le retire du dossier.
   */
  const verrouDe = (p: Piece) => (p.verifie ? 'verifie' : lecture || (statut === 'En attente' && !p.fichier && enregistrees.some((x) => x.id === p.id)) ? 'envoye' : undefined)
  /** Un document du parcours ou un ancien : vérifié, envoyé, ou rien (Voir seulement ici). */
  const etatLu = (j: JustificatifPro) => (j.verifie ? 'verifie' : statut === 'En attente' ? 'envoye' : undefined)

  /**
   * Les pièces obligatoires sont-elles là ? Sinon, comme un champ de formulaire
   * (pas de message éphémère) : chaque pièce manquante en rouge avec son message,
   * la page descend jusqu'à la première et son bouton reçoit le focus.
   */
  const piecesPretes = () => {
    const vides = [...(identite.length ? [] : ['identite' as const]), ...(parcoursJustifie(profil) ? [] : ['parcours' as const])]
    setManque(vides)
    if (!vides.length) return true
    const carte = document.getElementById(`piece-${vides[0]}`)
    carte?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    carte?.querySelector<HTMLElement>('input[type=file], a')?.focus({ preventScroll: true })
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
        // Le lien à la formation, l'expérience ou le projet est gardé (perdu avant le 2026-12-30).
        if (fichierId) justificatifs.push({ id: p.id, categorie: p.categorie, fichierId, nom: p.nom, taille: p.taille, ...(p.verifie ? { verifie: true } : {}), ...(p.pour ? { pour: p.pour } : {}) })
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

      {/* La pièce d'identité : une seule, gérée ici. */}
      <Carte id="piece-identite" className={cn('gap-3', manque.includes('identite') && 'border-destructive sm:border-destructive')}>
        <EnTetePiece
          icone={IdCard}
          titre={t('categories.identite.titre')}
          texte={t('categories.identite.texte')}
          format={t('format')}
          etat={
            <>
              <BadgePieces etat={etatIdentite} />
              {manque.includes('identite') && <span className="text-xs font-semibold text-destructive">{t('erreurs.manque.identite')}</span>}
              {etatIdentite === 'actionRequise' && <span className="text-xs text-foreground-soft">{profil?.motifRefus || t('actionRequise')}</span>}
            </>
          }
          action={
            !lecture &&
            !identite.length && (
              <Button asChild variant="outline" size="md" className="cursor-pointer focus-within:outline-2 focus-within:outline-ring max-lg:size-10 max-lg:rounded-md max-lg:px-0">
                <label>
                  <Upload aria-hidden />
                  <span className="max-lg:sr-only">{t('ajouterDocument')}</span>
                  <EntreeFichier
                    accept={ACCEPTE}
                    className="sr-only"
                    aria-label={`${t('ajouterDocument')} : ${t('categories.identite.titre')}`}
                    onChange={(ev) => {
                      const f = ev.target.files?.[0]
                      ev.target.value = ''
                      ajouter(f)
                    }}
                  />
                </label>
              </Button>
            )
          }
        />
        {identite.length > 0 && (
          <div className="flex flex-col border-t border-border lg:ml-[62px]">
            {identite.map((p) => (
              <LignePiece key={p.id} piece={p} verrou={verrouDe(p)} onRemplacer={(f) => remplacer(p.id, f)} onSupprimer={() => setPieces((x) => x.filter((y) => y.id !== p.id))} />
            ))}
          </div>
        )}
      </Carte>

      {/* Les documents du parcours, comme les cartes de « Parcours et langues » ; ils s'y ajoutent et s'y remplacent. */}
      <Carte id="piece-parcours" className={cn('gap-3', manque.includes('parcours') && 'border-destructive sm:border-destructive')}>
        <EnTetePiece
          icone={GraduationCap}
          titre={t('parcours.titre')}
          texte={creation ? t('parcours.texteCreation') : t('parcours.texte')}
          etat={
            <>
              <BadgePieces etat={etatParcours} pluriel />
              {manque.includes('parcours') && <span className="text-xs font-semibold text-destructive">{t('parcours.manque')}</span>}
              {etatParcours === 'actionRequise' && <span className="text-xs text-foreground-soft">{profil?.motifRefus || t('actionRequise')}</span>}
            </>
          }
          action={
            !lecture && (
              <Button asChild variant="outline" size="md" className="max-lg:size-10 max-lg:rounded-md max-lg:px-0">
                <Lien to={versParcours}>
                  <Pencil aria-hidden />
                  <span className="max-lg:sr-only">{creation ? t('parcours.gererCreation') : t('parcours.gerer')}</span>
                </Lien>
              </Button>
            )
          }
        />
        <div className="flex flex-col gap-3 border-t border-border pt-3 lg:ml-[62px]">
          <GroupeParcours icone={GraduationCap} titre={tp('formations')} vide={t('parcours.aucuneFormation')} elements={formations} etatLu={etatLu} statut={statut} obligatoire />
          <GroupeParcours icone={Briefcase} titre={tp('experiences')} elements={experiences} etatLu={etatLu} statut={statut} />
          <GroupeParcours icone={Lightbulb} titre={tp('projetsTitre')} elements={projets} etatLu={etatLu} statut={statut} />
        </div>
      </Carte>

      {/* Les anciens documents rattachés à rien : en lecture. */}
      {autres.length > 0 && (
        <Carte className="gap-3">
          <EnTetePiece icone={Folder} titre={t('autres.titre')} texte={t('autres.texte')} />
          <div className="flex flex-col border-t border-border lg:ml-[62px]">
            {autres.map((j) => (
              <LignePiece key={j.id} piece={j} verrou={etatLu(j)} lecture />
            ))}
          </div>
        </Carte>
      )}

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

/** Le haut d'une carte de pièces : l'icône, le titre, le texte et le format ; l'état ; l'action à droite. */
function EnTetePiece({ icone: Icone, titre, texte, format, etat, action }: { icone: LucideIcon; titre: string; texte: string; format?: string; etat?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start gap-3.5 lg:items-center lg:gap-5">
      <span className="grid size-12 shrink-0 place-items-center rounded-md bg-primary-wash text-primary">
        <Icone className="size-6" aria-hidden />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2 lg:flex-row lg:items-center lg:gap-5">
        <div className="flex min-w-0 flex-col gap-0.5 lg:flex-1">
          <h2 className="text-base font-extrabold text-foreground lg:text-lg">{titre}</h2>
          <p className="text-sm text-foreground-soft">{texte}</p>
          {format && <p className="text-xs text-muted-foreground">{format}</p>}
        </div>
        {etat && <div className="flex min-w-0 flex-col items-start gap-1 lg:w-60">{etat}</div>}
      </div>
      {action && <div className="flex shrink-0 justify-end lg:min-w-52">{action}</div>}
    </div>
  )
}

/**
 * Un groupe du parcours (formations, stages et contrats, projets) : chaque élément, son état et ses documents, en
 * lecture (Voir), chacun avec son état. Une formation sans document est « À fournir » ; un groupe vide ne s'affiche pas, sauf les
 * formations (obligatoires), avec une phrase.
 */
function GroupeParcours({ icone: Icone, titre, vide, elements, etatLu, statut, obligatoire = false }: { icone: LucideIcon; titre: string; vide?: string; elements: { id: string; titre: string; pieces: JustificatifPro[] }[]; etatLu: (j: JustificatifPro) => 'verifie' | 'envoye' | undefined; statut?: ProfilPro['statut']; obligatoire?: boolean }) {
  if (!elements.length && !vide) return null
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
        <Icone className="size-4 shrink-0 text-primary" aria-hidden />
        {titre}
      </h3>
      {!elements.length && <p className="text-sm text-muted-foreground">{vide}</p>}
      {elements.map((x) => (
        <div key={x.id} className="flex flex-col rounded-md border border-border px-3 py-2">
          <span className="flex flex-wrap items-center justify-between gap-2">
            <b className="min-w-0 text-sm [overflow-wrap:anywhere] text-foreground">{x.titre}</b>
            {/* L'état est sur chaque document ; sans document, celui de l'élément (« À fournir » pour une formation). */}
            {!x.pieces.length && <BadgePieces etat={etatPieces(obligatoire ? 'diplome' : 'experience', x.pieces, statut)} />}
          </span>
          {x.pieces.map((j) => (
            <LignePiece key={j.id} piece={j} verrou={etatLu(j)} lecture />
          ))}
        </div>
      ))}
    </section>
  )
}
