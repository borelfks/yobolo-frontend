import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bell,
  CalendarDays,
  CircleCheck,
  ClipboardList,
  Coins,
  Download,
  FileText,
  GraduationCap,
  IdCard,
  Info,
  MapPin,
  Pencil,
  Save,
  Search,
  Send,
  Paperclip,
  Upload,
  X,
} from 'lucide-react'
import { data, useCollection } from '@/data'
import type { OffreResumee } from '@/data/hooks'
import { Ariane } from '@/modules/ecole/etablissements/components/Bases'
import { envoyerCandidature, lieuOffre, nomCourt } from '@/modules/emploi/candidat/candidatCandidature'
import { BoutonCvYibolo } from '@/shared/blocs/CvYibolo'
import { EntreeFichier } from '@/shared/blocs/EntreeFichier'
import { Carte, LogoEcole } from '@/shared/blocs/Fiche'
import { LigneDossier } from '@/modules/emploi/candidat/components/candidature/BlocsCandidature'
import { BarreEtapes, CaseACocher, Encadre, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { useLibellesEmploi } from '@/shared/hooks/useLibellesEmploi'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { Textarea } from '@/shared/shadcn/textarea'
import type { BrouillonCandidature, Candidature, Compte, ProfilPro } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate, jourISO } from '@/shared/utils/dates'
import { postesRecherches } from '@/shared/utils/emploi'
import { TAILLE_MAX_DOCUMENT } from '@/shared/utils/fichiers'
import { ROUTES } from '@/shared/utils/routes'

const LETTRE_MAX = 3000
const PIECES_MAX = 5

/** L'identifiant du brouillon d'une personne pour une offre. */
const idBrouillon = (compteId: string, offreId: string) => `${compteId}:${offreId}`

/**
 * L'offre en tête des écrans d'un contrat d'apprentissage (images du client,
 * 2026-12-29) : le logo, le poste, l'entreprise et sa coche, le lieu, « Contrat
 * payant » (ou « Contrat d’apprentissage ») ; `modalites` : « Voir les modalités
 * de paiement » ; `fin` : à droite (« Brouillon — non envoyé ») ; sans photo
 * de couverture (retirée à la demande, 2026-12-29).
 */
function CarteOffreApprentissage({ offre: o, modalites = false, fin, children }: { offre: OffreResumee; modalites?: boolean; fin?: ReactNode; children?: ReactNode }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'apprentissage' })
  const payant = o.financement === 'payant'
  return (
    <Carte className="gap-3 p-4">
      <div className="flex min-w-0 gap-3 sm:gap-4">
        <LogoEcole src={o.entreprise.logo} nom={o.entreprise.nom} genre="entreprise" className="size-16 shrink-0 rounded-md border border-border text-sm sm:size-20" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <b className="text-lg leading-snug font-extrabold [overflow-wrap:anywhere] text-foreground">{o.titre}</b>
          <span className="text-sm text-foreground">
            {o.entreprise.nom}
            {o.entreprise.statut === 'Validée' && <BadgeCheck className="ml-1.5 inline-block size-4 align-text-bottom text-primary" aria-label={t('verifiee')} />}
          </span>
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-foreground-soft">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-4 shrink-0" aria-hidden />
              {lieuOffre(o)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileText className="size-4 shrink-0" aria-hidden />
              {payant ? t('contratPayant') : t('contrat')}
            </span>
            {modalites && payant && (
              <Lien to={ROUTES.offre(o.id, 'modalites')} className="text-sm font-bold text-primary underline">
                {t('voirModalites')}
              </Lien>
            )}
          </span>
          {fin && <div className="pt-1 sm:hidden">{fin}</div>}
        </div>
        {fin && <div className="shrink-0 max-sm:hidden">{fin}</div>}
      </div>
      {children}
    </Carte>
  )
}

/** Un état en pastille : vert (vérifié, à jour) ou bleu (à relire). */
function Etat({ ton, children }: { ton: 'vert' | 'bleu'; children: ReactNode }) {
  return (
    <Badge variant={ton === 'vert' ? 'green' : 'blue'} className="gap-1">
      {ton === 'vert' ? <CircleCheck className="size-3.5" aria-hidden /> : <Pencil className="size-3.5" aria-hidden />}
      {children}
    </Badge>
  )
}

/**
 * « Postuler au contrat d’apprentissage » (image du client, 2026-12-29), sur
 * une seule page : l'offre, « Dossier vérifié et validé — vous pouvez
 * postuler », les pièces vérifiées, le CV YIBOLO à jour (Aperçu, Modifier), la
 * lettre de motivation à relire, la confirmation, puis « Envoyer ma
 * candidature » ou « Enregistrer et terminer plus tard » (le brouillon) ; envoyer
 * ne vaut pas acceptation du contrat et ne déclenche aucun paiement.
 */
export function PostulerApprentissage({ offre: o, compte, profil }: { offre: OffreResumee; compte: Compte; profil: ProfilPro }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'apprentissage' })
  const { t: tp } = useTranslation('candidat', { keyPrefix: 'postulerPage' })
  const { t: tc } = useTranslation()
  const navigate = useNavigate()
  const brouillon = useCollection('brouillonsCandidature').find((b) => b.id === idBrouillon(compte.id, o.id))
  const lettreDepart = brouillon?.lettre ?? tp('lettreModele', { poste: o.titre, entreprise: o.entreprise.nom, metier: profil.metiers[0] ?? o.titre, nom: compte.name })
  const [lettre, setLettre] = useState(lettreDepart)
  // Des pièces pertinentes, facultatives, comme pour une offre d'emploi (5 au plus).
  const [pieces, setPieces] = useState<File[]>([])
  const [certifie, setCertifie] = useState(false)
  const [erreurs, setErreurs] = useState<{ lettre?: string; certifie?: string }>({})
  const [envoi, setEnvoi] = useState<'' | 'envoyer' | 'brouillon'>('')
  const modifie = lettre !== lettreDepart || certifie || pieces.length > 0
  const justificatifs = profil.justificatifs ?? []
  const verifiees = [
    { cle: 'identite', icone: IdCard, titre: t('pieces.identite'), etat: t('pieces.verifiee') },
    { cle: 'diplome', icone: GraduationCap, titre: t('pieces.diplomes'), etat: t('pieces.verifies') },
  ].filter((p) => justificatifs.some((j) => j.categorie === p.cle))
  const choisirPiece = (f?: File) => {
    if (!f) return
    if (f.size > TAILLE_MAX_DOCUMENT) return void toast.error(tp('erreurs.piece'))
    if (pieces.length >= PIECES_MAX) return void toast.error(tp('erreurs.pieces', { max: PIECES_MAX }))
    setPieces((x) => [...x, f])
  }

  const envoyer = async () => {
    const e = { lettre: lettre.trim().length < 30 ? tp('erreurs.lettre') : undefined, certifie: certifie ? undefined : tp('erreurs.certifie') }
    setErreurs(e)
    if (e.lettre || e.certifie) return void document.getElementById(e.lettre ? 'apprenti-lettre' : 'apprenti-certifie')?.scrollIntoView({ block: 'center' })
    setEnvoi('envoyer')
    try {
      await envoyerCandidature({
        offre: o,
        compte,
        resume: [postesRecherches(profil), profil.niveau && tc(`emploi.niveaux.${profil.niveau}`)].filter(Boolean).join(' · '),
        lettre,
        pieces,
        libelles: { cv: tp('cvNom', { nom: nomCourt(compte.name) }), lettre: tp('lettreTitre'), notifTitre: tp('notifEntreprise.titre'), notifTexte: tp('notifEntreprise.texte', { nom: compte.name, offre: o.titre }) },
      })
      if (brouillon) await data.remove('brouillonsCandidature', brouillon.id)
      void navigate({ href: ROUTES.postuler(o.id, 'envoyee'), ignoreBlocker: true })
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
      setEnvoi('')
    }
  }
  const enregistrer = async () => {
    setEnvoi('brouillon')
    try {
      await data.put('brouillonsCandidature', { id: idBrouillon(compte.id, o.id), compteId: compte.id, offreId: o.id, lettre, le: new Date().toISOString(), rappel: brouillon?.rappel })
      toast.success(t('brouillon.toast'), { description: t('brouillon.toastTexte') })
      void navigate({ href: ROUTES.postuler(o.id, 'brouillon'), ignoreBlocker: true })
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
      setEnvoi('')
    }
  }

  return (
    <>
      <Ariane
        items={[
          { label: t('ariane.candidatures'), to: ROUTES.candidatures },
          { label: t('ariane.detail'), to: ROUTES.offre(o.id) },
          { label: t('ariane.postuler') },
        ]}
      />
      <div className="flex flex-col gap-1 px-4 sm:px-0">
        <h1 className="text-titre-sm font-extrabold tracking-[-0.02em] sm:text-titre-lg">{t('postuler.titre')}</h1>
        <p className="text-sm text-foreground-soft">{t('postuler.texte')}</p>
      </div>
      <CarteOffreApprentissage offre={o} modalites />
      <p className="flex items-center gap-2.5 border-y border-success-line bg-success-wash px-4 py-3 text-sm font-bold text-foreground sm:rounded-lg sm:border">
        <CircleCheck className="size-6 shrink-0 fill-success text-white" aria-hidden />
        {t('postuler.dossierValide')}
      </p>
      {verifiees.length > 0 && (
        <Carte className="grid gap-0 p-0 sm:grid-cols-2">
          {verifiees.map(({ cle, icone: Icone, titre, etat }) => (
            <div key={cle} className="flex items-center gap-3 border-border px-4 py-3 not-first:max-sm:border-t sm:not-first:border-l">
              <Icone className="size-6 shrink-0 text-primary" aria-hidden />
              <b className="min-w-0 flex-1 text-sm text-foreground">{titre}</b>
              <Etat ton="vert">{etat}</Etat>
            </div>
          ))}
        </Carte>
      )}
      {/* Le CV et la lettre comme « Votre candidature » d'une offre d'emploi (demande du 2026-12-29). */}
      <Carte className="gap-1">
        <b className="flex items-center gap-2 text-lg font-extrabold text-foreground">
          <FileText className="size-5 text-primary" aria-hidden />
          {tp('votre.titre')}
        </b>
        <span className="text-sm text-muted-foreground">{tp('votre.texte')}</span>
        <LigneDossier
          icone={FileText}
          titre={tp('cvTitre')}
          detail={tp('cvAide')}
          fin={
            <>
              <span className="rounded-md border border-border px-3 py-2 text-sm text-foreground">{tp('cvNom', { nom: nomCourt(compte.name) })}</span>
              <BoutonCvYibolo compte={compte} profil={profil} libelle={tp('apercu')} />
            </>
          }
        />
        <LigneDossier
          icone={FileText}
          titre={tp('lettreTitre')}
          detail={tp('lettreAide')}
          fin={
            <div className="flex w-full flex-col gap-1">
              <Textarea id="apprenti-lettre" aria-label={tp('lettreTitre')} rows={8} maxLength={LETTRE_MAX} value={lettre} onChange={(ev) => setLettre(ev.target.value)} aria-invalid={!!erreurs.lettre || undefined} />
              <span className="flex justify-between gap-2 text-xs">
                <span className="font-semibold text-destructive">{erreurs.lettre}</span>
                <span className="text-muted-foreground">{tp('compte', { n: lettre.length, max: LETTRE_MAX })}</span>
              </span>
            </div>
          }
        />
        <LigneDossier
          icone={Paperclip}
          titre={tp('pieceTitre')}
          detail={tp('pieceAide')}
          fin={
            <div className="flex w-full flex-col gap-2">
              {pieces.map((f, i) => (
                <span key={`${f.name}-${i}`} className="flex min-w-0 items-center gap-2 rounded-md border border-border py-1 pr-1 pl-3 text-sm text-foreground">
                  <Paperclip className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="min-w-0 flex-1 truncate" title={f.name}>
                    {f.name}
                  </span>
                  <Button type="button" variant="ghost" size="icon-sm" onClick={() => setPieces((x) => x.filter((_, k) => k !== i))} aria-label={tp('retirerPieceNom', { nom: f.name })}>
                    <X aria-hidden />
                  </Button>
                </span>
              ))}
              {pieces.length === 0 && <span className="text-sm text-muted-foreground">{tp('pieceAucune')}</span>}
              {pieces.length < PIECES_MAX && (
                <Button asChild variant="outline" size="md" className="cursor-pointer self-start focus-within:outline-2 focus-within:outline-ring">
                  <label>
                    <Upload aria-hidden />
                    {pieces.length ? tp('joindreAutre') : tp('joindre')}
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
      </Carte>
      <div id="apprenti-certifie" className="border-y border-success-line bg-success-wash px-4 py-3 sm:rounded-lg sm:border">
        <CaseACocher
          label={t('postuler.certifie')}
          checked={certifie}
          erreur={erreurs.certifie}
          onCheckedChange={(v) => {
            setCertifie(v === true)
            if (v === true) setErreurs((x) => ({ ...x, certifie: undefined }))
          }}
        />
      </div>
      <Encadre ton="info" icone={Info} className="max-sm:mx-4">
        {t('postuler.information')}
      </Encadre>
      <PiedFormulaire modifie={modifie && !envoi} garderSur={ROUTES.postuler(o.id)} className="lg:flex-row-reverse lg:justify-start">
        <Button type="button" variant="outline" className="bg-card" loading={envoi === 'brouillon'} disabled={!!envoi} onClick={() => void enregistrer()}>
          <Save aria-hidden />
          {t('postuler.plusTard')}
        </Button>
        <Button type="button" loading={envoi === 'envoyer'} disabled={!!envoi} onClick={() => void envoyer()}>
          <Send aria-hidden />
          {t('postuler.envoyer')}
        </Button>
      </PiedFormulaire>
    </>
  )
}

/**
 * « Candidature enregistrée en brouillon » (image du client, 2026-12-29) : la
 * progression est gardée ; l'offre « Brouillon — non envoyé », les trois temps
 * (dossier validé, préparation en cours, envoi), ce qui reste à reprendre, rien
 * n'est transmis ni payé ; « Me rappeler de reprendre » (une date facultative,
 * montrée dans « Mes candidatures ») ; « Reprendre ma candidature ».
 */
export function BrouillonApprentissage({ offre: o, brouillon: b }: { offre: OffreResumee; brouillon: BrouillonCandidature }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'apprentissage' })
  const { t: tp } = useTranslation('candidat', { keyPrefix: 'postulerPage' })
  const { t: tc } = useTranslation()
  const [aujourdhui] = useState(() => jourISO(new Date()))
  const changerRappel = async (rappel: string) => {
    try {
      await data.update('brouillonsCandidature', b.id, { rappel: rappel || undefined })
      toast.success(rappel ? t('brouillon.rappelOk', { date: formaterDate(rappel, 'longue') }) : t('brouillon.rappelRetire'))
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }
  return (
    <>
      <div className="flex flex-col gap-2 px-4 pt-2 sm:px-0">
        <span className="grid size-14 place-items-center rounded-lg bg-primary-tint text-primary">
          <Save className="size-7" aria-hidden />
        </span>
        <h1 className="text-titre-sm font-extrabold tracking-[-0.02em] sm:text-titre-lg">{t('brouillon.titre')}</h1>
        <p className="text-sm text-foreground-soft">{t('brouillon.texte')}</p>
      </div>
      <CarteOffreApprentissage
        offre={o}
        fin={
          <Badge variant="green" className="gap-1">
            <FileText className="size-3.5" aria-hidden />
            {t('brouillon.badge')}
          </Badge>
        }
      />
      <div className="px-2 py-2 sm:px-0">
        <BarreEtapes cercles nombre={3} courante={1} noms={[t('brouillon.etapes.dossier'), t('brouillon.etapes.preparation'), t('brouillon.etapes.envoi')]} etats={[t('brouillon.etapes.termine'), t('brouillon.etapes.actuelle'), t('brouillon.etapes.aVenir')]} />
      </div>
      <div className="grid gap-2 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Carte className="gap-2">
          <b className="flex items-center gap-2 text-base font-extrabold text-foreground">
            <ClipboardList className="size-5 text-primary" aria-hidden />
            {t('brouillon.aReprendre')}
          </b>
          <ul className="flex flex-col">
            <li className="flex items-center gap-3 border-b border-border py-2.5 text-sm text-foreground">
              <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="flex-1">{t('cv.titre')}</span>
              <Etat ton="vert">{t('cv.aJour')}</Etat>
            </li>
            <li className="flex items-center gap-3 py-2.5 text-sm text-foreground">
              <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="flex-1">{tp('lettreTitre')}</span>
              <Etat ton="bleu">{t('lettre.aRelire')}</Etat>
            </li>
          </ul>
        </Carte>
        <Encadre ton="info" icone={Info} className="self-start max-sm:mx-4">
          {t('brouillon.rienTransmis')}
        </Encadre>
      </div>
      <Carte className="gap-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="flex items-start gap-3">
          <Bell className="mt-0.5 size-5 shrink-0 text-foreground-soft" aria-hidden />
          <span className="flex flex-col gap-0.5">
            <b className="text-sm text-foreground">{t('brouillon.rappel')}</b>
            <span className="text-meta text-muted-foreground">{t('brouillon.rappelTexte')}</span>
          </span>
        </span>
        <Input type="date" min={aujourdhui} aria-label={t('brouillon.rappelDate')} value={b.rappel ?? ''} onChange={(ev) => void changerRappel(ev.target.value)} className="sm:w-56" />
      </Carte>
      <div className="flex flex-col gap-2 px-4 sm:flex-row sm:items-center sm:justify-end sm:gap-3 sm:px-0">
        <Button asChild size="lg">
          <Lien to={ROUTES.postuler(o.id)}>
            <ArrowRight aria-hidden />
            {t('brouillon.reprendre')}
          </Lien>
        </Button>
        <Button asChild size="lg" variant="outline" className="bg-card">
          <Lien to={ROUTES.candidatures}>{t('brouillon.mesCandidatures')}</Lien>
        </Button>
        <Lien to={ROUTES.emploi} className="self-center text-sm font-bold text-primary underline sm:ml-2">
          {t('brouillon.offres')}
        </Lien>
      </div>
    </>
  )
}

/**
 * « Candidature envoyée » d'un contrat d'apprentissage (image du client,
 * 2026-12-29) : la transmission, l'offre, la référence et l'état, les trois
 * temps (envoyée, étude par l'entreprise, suite communiquée), ce qui se passe
 * maintenant (le contrat n'est pas accepté, rien n'est payé), les documents
 * transmis ; « Suivre ma candidature », « Revenir aux offres ».
 */
export function EnvoyeeApprentissage({ c, offre: o }: { c: Candidature; offre: OffreResumee }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'apprentissage' })
  const { t: tp } = useTranslation('candidat', { keyPrefix: 'postulerPage' })
  const suites = ['etude', 'demande', 'contrat'] as const
  return (
    <>
      <div role="status" className="flex items-center gap-3 border-y border-success-line bg-success-wash px-4 py-4 sm:rounded-lg sm:border">
        <CircleCheck className="size-10 shrink-0 fill-success text-white" aria-hidden />
        <span className="flex flex-col">
          <h1 className="text-titre-sm font-extrabold tracking-[-0.02em] text-foreground">{t('envoyee.titre')}</h1>
          <span className="text-sm text-foreground-soft">{t('envoyee.texte')}</span>
        </span>
      </div>
      <CarteOffreApprentissage offre={o}>
        <div className="flex flex-col gap-2 border-t border-border pt-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          {c.reference && <span className="text-foreground">{t('envoyee.reference', { reference: c.reference })}</span>}
          <Badge variant="blue">{t('envoyee.statut')}</Badge>
        </div>
      </CarteOffreApprentissage>
      <div className="px-2 py-2 sm:px-0">
        <BarreEtapes cercles nombre={3} courante={1} noms={[t('envoyee.etapes.envoyee'), t('envoyee.etapes.etude'), t('envoyee.etapes.suite')]} />
      </div>
      <div className="grid gap-2 sm:gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Carte className="gap-3">
          <h2 className="text-lg font-extrabold text-foreground">{t('envoyee.maintenant')}</h2>
          <ol className="flex flex-col gap-3">
            {suites.map((s, i) => (
              <li key={s} className="flex items-start gap-3 text-sm text-foreground">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary-tint text-xs font-extrabold text-primary">{i + 1}</span>
                <span className="min-w-0">
                  {t(`envoyee.suites.${s}`)}
                  {s === 'demande' && (
                    <>
                      {' '}
                      <Lien to={ROUTES.candidatures} className="font-bold text-primary underline">
                        {t('envoyee.mesCandidatures')}
                      </Lien>
                      .
                    </>
                  )}
                </span>
              </li>
            ))}
          </ol>
          <Encadre ton="info" icone={Info}>
            <b>{t('envoyee.important')}</b> {t('envoyee.importantTexte')}
          </Encadre>
        </Carte>
        <Carte className="gap-3 self-start">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-foreground">
            <FileText className="size-5 text-primary" aria-hidden />
            {t('envoyee.documents')}
          </h2>
          <ul className="flex flex-col gap-2">
            {[t('cv.titre'), tp('lettreTitre'), ...c.pieces.filter((x) => x.fichierId).map((x) => x.nom)].map((nom) => (
              <li key={nom} className="flex min-w-0 items-center gap-3 rounded-md border border-border px-3 py-2.5 text-sm [overflow-wrap:anywhere] text-foreground">
                <CircleCheck className="size-5 shrink-0 fill-success text-white" aria-hidden />
                <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                {nom}
              </li>
            ))}
          </ul>
        </Carte>
      </div>
      <div className="flex flex-col gap-2 px-4 sm:flex-row sm:gap-3 sm:px-0">
        <Button asChild size="lg" className="sm:flex-1">
          <Lien to={ROUTES.candidature(c.id)}>
            <Send aria-hidden />
            {t('envoyee.suivre')}
          </Lien>
        </Button>
        <Button asChild size="lg" variant="outline" className="bg-card sm:flex-1">
          <Lien to={ROUTES.emploi}>
            <Search aria-hidden />
            {t('envoyee.offres')}
          </Lien>
        </Button>
      </div>
    </>
  )
}

/**
 * « Modalités de paiement du contrat d’apprentissage » (image du client,
 * 2026-12-29) : le paiement est à la charge de l'apprenti, après acceptation de
 * sa candidature et validation du contrat ; comment YIBOLO le collecte et le
 * reverse ; un exemple de paiement par tranches (à confirmer dans le contrat) ;
 * rien n'est demandé au dépôt de la candidature. `candidature` : « Retour à ma
 * candidature » mène à son suivi.
 */
export function ModalitesApprentissage({ offre: o, candidature }: { offre: OffreResumee; candidature?: Candidature }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'apprentissage.modalites' })
  const { t: tl } = useTranslation('candidat', { keyPrefix: 'liste' })
  const { t: tc } = useTranslation()
  const { argent } = useLibellesEmploi()
  const router = useRouter()
  const montant = argent(o).find((a) => a.genre === 'cout')?.libelle
  const tranches = ['premiere', 'deuxieme', 'derniere'] as const
  return (
    <>
      <Ariane
        className="print:hidden"
        items={[
          { label: tl('ariane'), to: ROUTES.emploi },
          { label: tc('emploi.contratsPluriel.Apprentissage'), to: `${ROUTES.emploi}?contrat=Apprentissage` },
          { label: o.titre, to: ROUTES.offre(o.id) },
          { label: t('fil') },
        ]}
      />
      <h1 className="px-4 text-titre-sm font-extrabold tracking-[-0.02em] sm:px-0 sm:text-titre-lg">{t('titre')}</h1>
      <CarteOffreApprentissage offre={o} />
      <div className="flex items-start gap-3 border-y border-success-line bg-success-wash px-4 py-4 sm:rounded-lg sm:border">
        <CircleCheck className="size-7 shrink-0 fill-success text-white" aria-hidden />
        <span className="flex flex-col gap-0.5">
          <b className="text-base text-success">{t('charge')}</b>
          <span className="text-sm text-foreground-soft">{t('chargeTexte')}</span>
          {montant && <span className="text-sm text-foreground">{t('montant', { montant })}</span>}
        </span>
      </div>
      <Carte className="flex-row items-start gap-3">
        <Coins className="size-7 shrink-0 text-warning-strong" aria-hidden />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <b className="text-base text-foreground">{t('comment')}</b>
          <span className="text-sm text-foreground-soft">{t('commentTexte')}</span>
        </span>
        <Info className="size-5 shrink-0 text-primary" aria-hidden />
      </Carte>
      <Carte className="gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-foreground">
            <CalendarDays className="size-5 text-primary" aria-hidden />
            {t('tranches')}
          </h2>
          <Badge variant="blue">{t('exemple')}</Badge>
        </div>
        <p className="text-sm text-foreground-soft">{t('tranchesTexte')}</p>
        <ul className="flex flex-col gap-2">
          {tranches.map((x) => (
            <li key={x} className="flex flex-col gap-2 rounded-md border border-border px-3 py-2.5 text-sm sm:flex-row sm:items-center">
              <span className="flex min-w-0 flex-1 items-start gap-2.5">
                <CircleCheck className="size-5 shrink-0 fill-success text-white" aria-hidden />
                <span className="min-w-0 text-foreground-soft">
                  <b className="text-foreground">{t(`tranche.${x}.nom`)}</b> {t(`tranche.${x}.quand`)}
                </span>
              </span>
              <Badge variant="blue" className="self-start sm:self-auto">
                {t('fixe')}
              </Badge>
            </li>
          ))}
        </ul>
        <Encadre ton="info" icone={Info}>
          {t('precision')}
        </Encadre>
      </Carte>
      <p className="flex items-center gap-2.5 border-y border-border bg-card px-4 py-3 text-sm font-bold text-foreground sm:rounded-lg sm:border">
        <CircleCheck className="size-5 shrink-0 fill-success text-white" aria-hidden />
        {t('aucunPaiement')}
      </p>
      <div className="flex flex-col gap-2 px-4 sm:flex-row sm:justify-end sm:gap-3 sm:px-0 print:hidden">
        {candidature ? (
          <Button asChild size="lg">
            <Lien to={ROUTES.candidature(candidature.id)}>
              <ArrowLeft aria-hidden />
              {t('retourCandidature')}
            </Lien>
          </Button>
        ) : (
          <Button size="lg" onClick={() => router.history.back()}>
            <ArrowLeft aria-hidden />
            {t('retour')}
          </Button>
        )}
        <Button size="lg" variant="outline" className="bg-card" onClick={() => window.print()}>
          <Download aria-hidden />
          {t('telecharger')}
        </Button>
      </div>
    </>
  )
}
