import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate, useParams } from '@tanstack/react-router'
import { toast } from 'sonner'
import { ArrowLeft, Briefcase, ClipboardCheck, FileText, Lightbulb, Paperclip, Pencil, Send, ShieldCheck, Sparkles, TriangleAlert, Upload, X } from 'lucide-react'
import { useCandidaturesCompte, useOffresResumees, useProfilPro, type OffreResumee } from '@/data/hooks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { Ariane } from '@/modules/ecole/etablissements/components/Bases'
import { GrilleFiche, SqueletteFiche } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { envoyerCandidature, nomCourt, lieuOffre } from '@/modules/emploi/candidat/candidatCandidature'
import { CarteCandidat, CarteOffreMini, CarteTitre, LigneDossier } from '@/modules/emploi/candidat/components/candidature/BlocsCandidature'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { BoutonCvYibolo } from '@/shared/blocs/CvYibolo'
import { EntreeFichier } from '@/shared/blocs/EntreeFichier'
import { MessagePage } from '@/shared/blocs/Etats'
import { Carte, LogoEcole } from '@/shared/blocs/Fiche'
import { BarreEtapes, CaseACocher, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { CarteVerte } from '@/shared/blocs/RubriquesPliables'
import { useLibellesEmploi } from '@/shared/hooks/useLibellesEmploi'
import { Button } from '@/shared/shadcn/button'
import { Textarea } from '@/shared/shadcn/textarea'
import type { Compte, ProfilPro } from '@/shared/types'
import { correspondance, postesRecherches, profilVerifie } from '@/shared/utils/emploi'
import { TAILLE_MAX_DOCUMENT } from '@/shared/utils/fichiers'
import { ROUTES } from '@/shared/utils/routes'
import { CandidatureEnvoyee } from '@/modules/emploi/candidat/components/candidature/CandidatureEnvoyee'
import { BrouillonApprentissage, EnvoyeeApprentissage, PostulerApprentissage } from '@/modules/emploi/candidat/components/candidature/Apprentissage'
import { useCollection } from '@/data'

const LETTRE_MAX = 3000
const PIECES_MAX = 5

/**
 * « Postuler à cette offre » (document du client, pages 6 et 7, 2026-12-28),
 * en trois étapes : 1. Dossier (le candidat, le CV YIBOLO tiré de son profil
 * vérifié, la lettre de motivation préremplie et modifiable, une pièce
 * facultative, la confirmation d'exactitude), 2. Vérification (le
 * récapitulatif, le contrôle avant envoi, le résumé de l'offre), 3. la
 * confirmation : « Candidature envoyée ». Seulement avec un profil vérifié ;
 * l'étape est dans l'adresse, la saisie est gardée d'une étape à l'autre.
 * Un contrat d'apprentissage a ses propres écrans (images du client,
 * 2026-12-29) : une seule page, le brouillon, sa « Candidature envoyée ».
 */
export function Postuler() {
  const { id = '', tab = '' } = useParams({ strict: false })
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-2 pb-4 sm:gap-3 sm:px-4 sm:pt-4 sm:pb-10">
      <ChargementDonnees fallback={<SqueletteFiche />}>
        <Contenu id={id} etape={tab} />
      </ChargementDonnees>
    </div>
  )
}

function Contenu({ id, etape }: { id: string; etape: string }) {
  const { account } = useSession()
  // Toutes les offres, fermées comprises : une offre fermée ramène à sa page (pas « introuvable »).
  const o = useOffresResumees({ fermees: true }).find((x) => x.id === id)
  const profil = useProfilPro(account?.id)
  const envoi = useCandidaturesCompte(account?.id).find((c) => c.offreId === id && c.statut !== 'retiree')
  const brouillon = useCollection('brouillonsCandidature').find((b) => b.compteId === account?.id && b.offreId === id)
  if (!o) return <MessagePage type="404" />
  const apprentissage = o.contrat === 'Apprentissage'
  // La fin du parcours : « Candidature envoyée ! », ici dans l'Emploi (le suivi, lui, est dans « Mon compte »).
  if (etape === 'envoyee') return envoi ? apprentissage ? <EnvoyeeApprentissage c={envoi} offre={o} /> : <CandidatureEnvoyee c={envoi} offre={o} /> : <Navigate to={ROUTES.postuler(id)} replace />
  // « Candidature enregistrée en brouillon » (un apprentissage, 2026-12-29) ; envoyée entre-temps : son suivi.
  if (etape === 'brouillon') return envoi ? <Navigate to={ROUTES.candidature(envoi.id)} replace /> : brouillon ? <BrouillonApprentissage offre={o} brouillon={brouillon} /> : <Navigate to={ROUTES.postuler(id)} replace />
  // Un contrat d'apprentissage se prépare sur une seule page (image du client, 2026-12-29).
  if (apprentissage && etape) return <Navigate to={ROUTES.postuler(id)} replace />
  if (etape && etape !== 'verification') return <Navigate to={ROUTES.postuler(id)} replace />
  // Juste envoyée depuis la vérification : la confirmation (la base peut se relire avant la navigation).
  if (envoi && etape === 'verification') return <Navigate to={ROUTES.postuler(id, 'envoyee')} replace />
  // Déjà envoyée : son suivi. Une personne seulement, une offre en ligne, un profil vérifié (sinon l'offre et sa fenêtre « profil requis »).
  if (envoi) return <Navigate to={ROUTES.candidature(envoi.id)} replace />
  if (!account || account.role !== 'utilisateur' || o.etat === 'fermee' || !profil || !profilVerifie(profil)) return <Navigate to={ROUTES.offre(id)} replace />
  if (apprentissage) return <PostulerApprentissage offre={o} compte={account} profil={profil} />
  return <Formulaire offre={o} compte={account} profil={profil} verification={etape === 'verification'} />
}

function Formulaire({ offre: o, compte, profil, verification }: { offre: OffreResumee; compte: Compte; profil: ProfilPro; verification: boolean }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'postulerPage' })
  const { t: tc } = useTranslation()
  const navigate = useNavigate()
  const { contrat } = useLibellesEmploi()
  const lettreDepart = t('lettreModele', { poste: o.titre, entreprise: o.entreprise.nom, metier: profil.metiers[0] ?? o.titre, nom: compte.name })
  const [lettre, setLettre] = useState(lettreDepart)
  // Plusieurs pièces pertinentes, facultatives (demande du 2026-12-28), 5 au plus.
  const [pieces, setPieces] = useState<File[]>([])
  const [certifie, setCertifie] = useState(false)
  const [erreurs, setErreurs] = useState<{ lettre?: string; certifie?: string }>({})
  const [envoi, setEnvoi] = useState(false)
  const modifie = lettre !== lettreDepart || pieces.length > 0 || certifie
  // Le conseil de YIBOLO, calculé (pas d'IA) : une compétence de l'offre absente du profil, sinon la première demandée.
  const corr = correspondance(o, profil)
  const manquante = corr.competences.manquantes[0]
  const conseil = manquante ? t('aide.manque', { competence: manquante }) : o.competences[0] ? t('aide.decrire', { competence: o.competences[0] }) : t('aide.general')
  const pertinent = corr.competences.total === 0 || corr.competences.trouvees > 0
  const cv = t('cvNom', { nom: nomCourt(compte.name) })

  // On ne vérifie que ce qui a été préparé : l'étape 2 sans l'étape 1 ramène au dossier.
  if (verification && !certifie) return <Navigate to={ROUTES.postuler(o.id)} replace />

  const continuer = () => {
    const e = { lettre: lettre.trim().length < 30 ? t('erreurs.lettre') : undefined, certifie: certifie ? undefined : t('erreurs.certifie') }
    setErreurs(e)
    if (e.lettre || e.certifie) return void document.getElementById(e.lettre ? 'postuler-lettre' : 'postuler-certifie')?.scrollIntoView({ block: 'center' })
    void navigate({ href: ROUTES.postuler(o.id, 'verification') })
  }
  const choisirPiece = (f?: File) => {
    if (!f) return
    if (f.size > TAILLE_MAX_DOCUMENT) return void toast.error(t('erreurs.piece'))
    if (pieces.length >= PIECES_MAX) return void toast.error(t('erreurs.pieces', { max: PIECES_MAX }))
    setPieces((x) => [...x, f])
  }
  const envoyer = async () => {
    setEnvoi(true)
    try {
      await envoyerCandidature({
        offre: o,
        compte,
        resume: [postesRecherches(profil), profil.niveau && tc(`emploi.niveaux.${profil.niveau}`)].filter(Boolean).join(' · '),
        lettre,
        pieces,
        libelles: { cv, lettre: t('lettreTitre'), notifTitre: t('notifEntreprise.titre'), notifTexte: t('notifEntreprise.texte', { nom: compte.name, offre: o.titre }) },
      })
      void navigate({ href: ROUTES.postuler(o.id, 'envoyee'), ignoreBlocker: true })
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
      setEnvoi(false)
    }
  }

  // Le haut de la page, dans une carte : le titre et les trois étapes sur une ligne, puis l'offre sous un trait.
  const enTete = (
    <Carte className="gap-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
        <h1 className="text-titre-lg font-extrabold tracking-[-0.02em] sm:text-titre-xl">{verification ? t('titreVerification') : t('titre')}</h1>
        <div className="lg:w-[440px] lg:shrink-0">
          <BarreEtapes cercles nombre={3} courante={verification ? 1 : 0} noms={[verification ? t('etapes.dossierTermine') : t('etapes.dossier'), t('etapes.verification'), t('etapes.confirmation')]} />
        </div>
      </div>
      <CarteOffreMini offre={o} sansCadre className="border-t border-border pt-4" />
    </Carte>
  )

  const aside = verification ? (
    <>
      <CarteTitre icone={ShieldCheck} titre={t('controle.titre')}>
        <ul className="flex flex-col gap-2 text-sm">
          {[
            { ok: true, texte: t('controle.complet') },
            { ok: certifie, texte: t('controle.exactitude') },
            { ok: pertinent, texte: t('controle.competences') },
          ].map((x) => (
            <li key={x.texte} className="flex items-start gap-2.5">
              {x.ok ? <ClipboardCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> : <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning-strong" aria-hidden />}
              <span className="text-foreground">{x.texte}</span>
            </li>
          ))}
        </ul>
      </CarteTitre>
      <CarteVerte icone={Sparkles} titre={t('aide.recommandation')}>
        <p className="text-sm text-foreground">{conseil}</p>
      </CarteVerte>
      <CarteTitre icone={Send} titre={t('apres.titre')}>
        <p className="text-sm text-foreground-soft">{t('apres.texte', { entreprise: o.entreprise.nom })}</p>
      </CarteTitre>
    </>
  ) : (
    <>
      <CarteVerte icone={Sparkles} titre={t('aide.titre')}>
        <p className="text-sm text-foreground">{conseil}</p>
      </CarteVerte>
      <CarteTitre icone={Lightbulb} titre={t('retenir.titre')}>
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm text-foreground marker:text-success">
          <li>{t('retenir.envoi')}</li>
          <li>{t('retenir.verifier')}</li>
        </ul>
      </CarteTitre>
    </>
  )

  return (
    <>
      <Ariane
        items={[
          { label: t('ariane.emploi'), to: ROUTES.emploi },
          { label: t('ariane.offres'), to: ROUTES.emploi },
          { label: o.titre, to: ROUTES.offre(o.id) },
          { label: verification ? t('titreVerification') : t('titre') },
        ]}
      />
      {enTete}
      <GrilleFiche aside={aside}>
        <CarteCandidat compte={compte} profil={profil}>
          {verification && (
            <div className="flex flex-col border-t border-border pt-3">
              <b className="flex items-center gap-2 text-base text-foreground">
                <FileText className="size-5 text-primary" aria-hidden />
                {t('recap.titre')}
              </b>
              <span className="text-sm text-muted-foreground">{t('recap.texte')}</span>
              <LigneDossier icone={FileText} titre={t('cvTitre')} detail={t('cvAide')} fin={<><span className="rounded-md border border-border px-3 py-2 text-sm text-foreground">{cv}</span><BoutonCvYibolo compte={compte} profil={profil} libelle={t('voirCv')} /></>} />
              <LigneDossier
                icone={FileText}
                titre={t('lettreTitre')}
                detail={t('lettreAide')}
                fin={
                  <>
                    <p className="min-w-0 flex-1 rounded-md border border-border px-3 py-2 text-sm text-foreground">
                      <span className="line-clamp-3 whitespace-pre-line">{lettre}</span>
                    </p>
                    <Button variant="outline" size="md" onClick={() => void navigate({ href: ROUTES.postuler(o.id) })}>
                      <Pencil aria-hidden />
                      {t('modifier')}
                    </Button>
                  </>
                }
              />
              <LigneDossier icone={Paperclip} titre={t('pieceTitre')} detail={t('pieceAide')} fin={
                  pieces.length ? (
                    <span className="flex min-w-0 flex-col gap-1">
                      {pieces.map((f, i) => (
                        <span key={`${f.name}-${i}`} className="rounded-md border border-border px-3 py-2 text-sm [overflow-wrap:anywhere] text-foreground">
                          {f.name}
                        </span>
                      ))}
                    </span>
                  ) : (
                    <span className="rounded-md border border-border px-3 py-2 text-sm text-muted-foreground">{t('pieceAucune')}</span>
                  )
                } />
            </div>
          )}
        </CarteCandidat>
        {verification ? (
          <CarteTitre icone={Briefcase} titre={t('resume.titre')}>
            <div className="flex flex-col gap-4 sm:flex-row">
              <span className="flex items-center gap-3 sm:w-[40%]">
                <LogoEcole src={o.entreprise.logo} nom={o.entreprise.nom} genre="entreprise" className="size-14 shrink-0 rounded-md border border-border text-sm" />
                <b className="text-sm [overflow-wrap:anywhere] text-foreground">{o.entreprise.nom}</b>
              </span>
              <dl className="grid flex-1 gap-x-3 gap-y-1.5 border-border text-sm sm:grid-cols-[auto_minmax(0,1fr)] sm:border-l sm:pl-4">
                <dt className="font-bold text-foreground">{t('resume.poste')}</dt>
                <dd className="text-foreground-soft">{o.titre}</dd>
                <dt className="font-bold text-foreground">{t('resume.lieu')}</dt>
                <dd className="text-foreground-soft">{lieuOffre(o)}</dd>
                <dt className="font-bold text-foreground">{t('resume.type')}</dt>
                <dd className="text-foreground-soft">{contrat(o)}</dd>
                {o.competences.length > 0 && (
                  <>
                    <dt className="font-bold text-foreground">{t('resume.competences')}</dt>
                    <dd className="text-foreground-soft">{o.competences.join(', ')}</dd>
                  </>
                )}
              </dl>
            </div>
          </CarteTitre>
        ) : (
          <Carte className="gap-1">
            <b className="flex items-center gap-2 text-lg font-extrabold text-foreground">
              <FileText className="size-5 text-primary" aria-hidden />
              {t('votre.titre')}
            </b>
            <span className="text-sm text-muted-foreground">{t('votre.texte')}</span>
            <LigneDossier icone={FileText} titre={t('cvTitre')} detail={t('cvAide')} fin={<><span className="rounded-md border border-border px-3 py-2 text-sm text-foreground">{cv}</span><BoutonCvYibolo compte={compte} profil={profil} libelle={t('apercu')} /></>} />
            <LigneDossier
              icone={FileText}
              titre={t('lettreTitre')}
              detail={t('lettreAide')}
              fin={
                <div className="flex w-full flex-col gap-1">
                  <Textarea id="postuler-lettre" aria-label={t('lettreTitre')} rows={8} maxLength={LETTRE_MAX} value={lettre} onChange={(ev) => setLettre(ev.target.value)} aria-invalid={!!erreurs.lettre || undefined} />
                  <span className="flex justify-between gap-2 text-xs">
                    <span className="font-semibold text-destructive">{erreurs.lettre}</span>
                    <span className="text-muted-foreground">{t('compte', { n: lettre.length, max: LETTRE_MAX })}</span>
                  </span>
                </div>
              }
            />
            <LigneDossier
              icone={Paperclip}
              titre={t('pieceTitre')}
              detail={t('pieceAide')}
              fin={
                <div className="flex w-full flex-col gap-2">
                  {pieces.map((f, i) => (
                    <span key={`${f.name}-${i}`} className="flex min-w-0 items-center gap-2 rounded-md border border-border py-1 pr-1 pl-3 text-sm text-foreground">
                      <Paperclip className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                      <span className="min-w-0 flex-1 truncate" title={f.name}>
                        {f.name}
                      </span>
                      <Button type="button" variant="ghost" size="icon-sm" onClick={() => setPieces((x) => x.filter((_, k) => k !== i))} aria-label={t('retirerPieceNom', { nom: f.name })}>
                        <X aria-hidden />
                      </Button>
                    </span>
                  ))}
                  {pieces.length === 0 && <span className="text-sm text-muted-foreground">{t('pieceAucune')}</span>}
                  {pieces.length < PIECES_MAX && (
                    <Button asChild variant="outline" size="md" className="cursor-pointer self-start focus-within:outline-2 focus-within:outline-ring">
                      <label>
                        <Upload aria-hidden />
                        {pieces.length ? t('joindreAutre') : t('joindre')}
                        <EntreeFichier
                          accept=".pdf,.jpg,.jpeg,.png"
                          className="sr-only"
                          onChange={(ev) => {
                            choisirPiece(ev.target.files?.[0])
                            ev.target.value = ''
                          }}
                        />
                      </label>
                    </Button>
                  )}
                </div>
              }
            />
            <div id="postuler-certifie" className="border-t border-border pt-3.5">
              <CaseACocher
                label={t('certifie')}
                checked={certifie}
                erreur={erreurs.certifie}
                onCheckedChange={(v) => {
                  setCertifie(v === true)
                  if (v === true) setErreurs((x) => ({ ...x, certifie: undefined }))
                }}
              />
            </div>
          </Carte>
        )}
        {/* Les boutons sous la colonne principale seulement, pas sous la colonne de droite (demande du 2026-12-28). */}
        <PiedFormulaire
          modifie={modifie && !envoi}
          garderSur={ROUTES.postuler(o.id)}
          debut={
            <Button type="button" variant="outline" className="w-full lg:w-auto" onClick={() => void navigate({ href: verification ? ROUTES.postuler(o.id) : ROUTES.offre(o.id) })}>
              <ArrowLeft aria-hidden />
              {verification ? t('retourCandidature') : t('retour')}
            </Button>
          }
        >
          {verification ? (
            <Button type="button" loading={envoi} onClick={() => void envoyer()}>
              <ClipboardCheck aria-hidden />
              {t('confirmerEnvoyer')}
            </Button>
          ) : (
            <Button type="button" onClick={continuer}>
              <ClipboardCheck aria-hidden />
              {t('verifier')}
            </Button>
          )}
        </PiedFormulaire>
      </GrilleFiche>
    </>
  )
}
