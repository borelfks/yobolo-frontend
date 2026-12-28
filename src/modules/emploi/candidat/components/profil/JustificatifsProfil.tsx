import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { Award, BriefcaseBusiness, CircleHelp, Folder, GraduationCap, IdCard, Info, Upload, type LucideIcon } from 'lucide-react'
import { newId } from '@/data'
import { useProfilsPro } from '@/data/hooks'
import { ACCEPTE, CATEGORIES_JUSTIFICATIF, enregistrerProfil, estObligatoire, etatPieces, nouvelleReference, profilDossierComplet, TYPES_ACCEPTES } from '@/modules/emploi/candidat/candidatProfil'
import { LignePiece, type Piece } from '@/modules/emploi/candidat/components/dossier/JustificatifsDossier'
import { BadgePieces } from '@/modules/emploi/candidat/components/profil/BlocsProfil'
import { CarteCompte, EnTeteCompte } from '@/shared/blocs/CadreCompte'
import { EntreeFichier } from '@/shared/blocs/EntreeFichier'
import { Carte } from '@/shared/blocs/Fiche'
import { BarreEtapes, Encadre, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import type { CategorieJustificatif, Compte, JustificatifPro, ProfilPro } from '@/shared/types'
import { joindreFichier, TAILLE_MAX_DOCUMENT } from '@/shared/utils/fichiers'
import { ROUTES } from '@/shared/utils/routes'

const ICONES: Record<CategorieJustificatif, LucideIcon> = { identite: IdCard, diplome: GraduationCap, experience: BriefcaseBusiness, certificat: Award }
const empreinte = (pieces: { id: string; fichierId?: string }[]) => pieces.map((p) => `${p.id}:${p.fichierId ?? 'nouveau'}`).join('|')

/**
 * « Justificatifs et vérification du profil » (document du client, écran
 * 2.2, 2026-12-28) : où en est le dossier (Documents déposés, Vérification
 * YIBOLO, Résultat ; le nombre de pièces à traiter), puis une ligne par
 * pièce (pièce d'identité, diplôme ou attestation, preuve d'expérience,
 * certifications facultatives) avec son état et son action, et ses documents
 * dessous. Rien n'est enregistré avant « Enregistrer pour plus tard » ou
 * « Envoyer les pièces à vérifier » ; l'envoi reste gris tant que les pièces
 * obligatoires et le projet professionnel ne sont pas prêts.
 */
export function JustificatifsProfil({ compte, profil }: { compte: Compte; profil?: ProfilPro }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'monProfil.justificatifs' })
  const { t: td } = useTranslation('candidat', { keyPrefix: 'dossier.justificatifs' })
  const { t: tc } = useTranslation()
  const navigate = useNavigate()
  const profils = useProfilsPro()
  const enregistrees: Piece[] = profil?.justificatifs ?? []
  const [pieces, setPieces] = useState<Piece[]>(enregistrees)
  const [enCours, setEnCours] = useState<'plusTard' | 'envoyer' | null>(null)
  const modifie = empreinte(pieces) !== empreinte(enregistrees)
  const statut = profil?.statut
  const etats = CATEGORIES_JUSTIFICATIF.map((c) => ({ c, etat: etatPieces(c, pieces.filter((p) => p.categorie === c), statut) }))
  const aTraiter = etats.filter((x) => x.etat === 'aFournir' || x.etat === 'actionRequise').length
  const pretes = CATEGORIES_JUSTIFICATIF.every((c) => !estObligatoire(c) || pieces.some((p) => p.categorie === c))
  const projetPret = profilDossierComplet(profil)
  // Envoyer : les pièces sont prêtes et il y a du nouveau (un dossier jamais envoyé ou non validé, ou des pièces changées).
  const peutEnvoyer = pretes && projetPret && (modifie || !statut || statut === 'Refusé')
  // Où en est le dossier : les documents, la vérification par YIBOLO, le résultat.
  const etape = !pretes ? 0 : statut === 'En attente' && !modifie ? 1 : (statut === 'Validé' || statut === 'Refusé') && !modifie ? 3 : 1

  const accepte = (f: File) => {
    if (!TYPES_ACCEPTES.includes(f.type)) return void toast.error(td('erreurs.format'))
    if (f.size > TAILLE_MAX_DOCUMENT) return void toast.error(td('erreurs.taille'))
    return true
  }
  const ajouter = (categorie: CategorieJustificatif, f?: File) => {
    if (!f || !accepte(f)) return
    setPieces((p) => [...p, { id: newId('just'), categorie, nom: f.name, taille: f.size, fichier: f }])
  }
  const remplacer = (id: string, f?: File) => {
    if (!f || !accepte(f)) return
    setPieces((p) => p.map((x) => (x.id === id ? { ...x, nom: f.name, taille: f.size, fichier: f, fichierId: undefined } : x)))
  }

  const enregistrer = async (envoyer: boolean) => {
    setEnCours(envoyer ? 'envoyer' : 'plusTard')
    try {
      const justificatifs: JustificatifPro[] = []
      for (const p of pieces) {
        const fichierId = p.fichier ? (await joindreFichier(p.fichier)).id : p.fichierId
        if (fichierId) justificatifs.push({ id: p.id, categorie: p.categorie, fichierId, nom: p.nom, taille: p.taille })
      }
      const { revalide } = await enregistrerProfil(compte.id, profil, { justificatifs, ...(envoyer ? { reference: profil?.reference ?? nouvelleReference(profils) } : {}) }, { envoyer })
      if (envoyer) {
        toast.success(t('envoyees'))
        void navigate({ href: ROUTES.profilPro('soumis'), ignoreBlocker: true })
      } else {
        setPieces(justificatifs)
        toast.success(t('enregistrees'), revalide ? { description: t('revalider') } : undefined)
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
      <CarteCompte className="gap-5">
        <EnTeteCompte titre={t('titre')} texte={t('texte')} />
        <div className="flex flex-col gap-4 rounded-lg bg-primary-wash p-4 lg:flex-row lg:items-center lg:gap-6 lg:p-5">
          <div className="flex items-center gap-3 lg:flex-1">
            <span className="grid size-12 shrink-0 place-items-center rounded-md bg-card text-primary">
              <Folder className="size-6" aria-hidden />
            </span>
            <b className="text-base text-foreground lg:text-lg">
              {t('dossier')} — <span className="text-primary">{aTraiter ? t('aTraiter', { count: aTraiter }) : statut === 'Validé' && !modifie ? t('verifie') : t('aJour')}</span>
            </b>
          </div>
          <div className="lg:w-[380px]">
            <BarreEtapes cercles nombre={3} courante={etape} noms={[t('etapes.deposes'), t('etapes.verification'), t('etapes.resultat')]} />
          </div>
        </div>
        {statut === 'Refusé' && profil?.motifRefus && (
          <Encadre ton="attention">
            <b className="block">{t('refuse')}</b>
            {t('motif', { motif: profil.motifRefus })}
          </Encadre>
        )}
        {!projetPret && (modifie || statut !== 'En attente') && (
          <Encadre ton="attention">
            {t('projet')}{' '}
            <Lien to={ROUTES.monProfil('modifier')} className="font-bold">
              {t('projetLien')}
            </Lien>
          </Encadre>
        )}
      </CarteCompte>

      {etats.map(({ c, etat }) => {
        const Icone = ICONES[c]
        const siennes = pieces.filter((p) => p.categorie === c)
        return (
          <Carte key={c} id={`piece-${c}`} className="gap-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-5">
              <div className="flex min-w-0 flex-1 items-start gap-3.5">
                <span className="grid size-12 shrink-0 place-items-center rounded-md bg-primary-wash text-primary">
                  <Icone className="size-6" aria-hidden />
                </span>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <h2 className="text-base font-extrabold text-foreground lg:text-lg">
                    {t(`categories.${c}.titre`)} {!estObligatoire(c) && <i className="text-sm font-normal text-muted-foreground">{t('facultatif')}</i>}
                  </h2>
                  <p className="text-sm text-foreground-soft">{t(`categories.${c}.texte`)}</p>
                  <p className="text-xs text-muted-foreground">{t('format')}</p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 pl-[62px] lg:w-[420px] lg:pl-0">
                <div className="flex min-w-0 flex-col gap-1">
                  <BadgePieces etat={etat} />
                  {etat === 'actionRequise' && <span className="text-xs text-foreground-soft">{t('actionRequise')}</span>}
                </div>
                <Button asChild variant="outline" size="md" className="shrink-0 cursor-pointer focus-within:outline-2 focus-within:outline-ring">
                  <label>
                    <Upload aria-hidden />
                    <span className="max-sm:sr-only">{siennes.length ? t('ajouterAutre') : estObligatoire(c) ? t('ajouterDocument') : t('ajouter')}</span>
                    <EntreeFichier
                      accept={ACCEPTE}
                      className="sr-only"
                      aria-label={t('ajouterAria', { nom: t(`categories.${c}.titre`) })}
                      onChange={(ev) => {
                        const f = ev.target.files?.[0]
                        ev.target.value = ''
                        ajouter(c, f)
                      }}
                    />
                  </label>
                </Button>
              </div>
            </div>
            {siennes.length > 0 && (
              <div className="flex flex-col border-t border-border lg:ml-[62px]">
                {siennes.map((p) => (
                  <LignePiece key={p.id} piece={p} onRemplacer={(f) => remplacer(p.id, f)} onSupprimer={() => setPieces((x) => x.filter((y) => y.id !== p.id))} />
                ))}
              </div>
            )}
          </Carte>
        )
      })}

      <Encadre ton="info" icone={Info} className="mx-4 lg:mx-0">
        {t('prive')}
      </Encadre>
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
          {t('plusTard')}
        </Button>
        <Button type="button" disabled={!peutEnvoyer || !!enCours} loading={enCours === 'envoyer'} onClick={() => void enregistrer(true)}>
          {t('envoyer')}
        </Button>
      </PiedFormulaire>
    </div>
  )
}
