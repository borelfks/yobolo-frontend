import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { statutConsultant } from '@/shared/utils/consultation'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { BadgeCheck, FileText, Info, UserRound } from 'lucide-react'
import { data, useCollection } from '@/data'
import type { OffreResumee } from '@/data/hooks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Champ, Encadre } from '@/shared/blocs/Formulaire'
import { Pastille, Rangee } from '@/shared/blocs/Rangees'
import { BoutonJoindre } from '@/modules/emploi/candidat/components/BoutonJoindre'
import { Button } from '@/shared/shadcn/button'
import { Textarea } from '@/shared/shadcn/textarea'
import type { Expert, ProfilPro } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate, horodatage } from '@/shared/utils/dates'
import { cvFacultatif, piecesDemandees, postesRecherches, profilVerifie, type PieceDemandee } from '@/shared/utils/emploi'
import { joindreFichier, tailleFichier, TAILLE_MAX_DOCUMENT } from '@/shared/utils/fichiers'
import { notifier } from '@/shared/utils/notifications'
import { ROUTES } from '@/shared/utils/routes'

/** La petite mention sous le formulaire : une candidature envoyée ne se modifie plus (demande du 2026-12-03). */
function MentionDefinitive() {
  const { t } = useTranslation('candidat')
  return (
    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <Info className="size-4 shrink-0" aria-hidden />
      {t('postuler.definitive')}
    </p>
  )
}

/**
 * « Postuler » (canevas : Postuler, profil requis, postuler sans profil) :
 * sans profil professionnel vérifié, une fenêtre d'abord, qui propose de le
 * compléter ou de continuer. La candidature demande les pièces choisies par
 * l'entreprise, à joindre à chaque candidature, CV compris (jamais repris du
 * profil, demande du 2026-12-04) ; avec un profil vérifié, la candidature porte
 * la mention « Profil vérifié ». L'entreprise est prévenue.
 */
export function FenetrePostuler({ offre: o, profil, consultant, ouverte, onFermer }: { offre: OffreResumee; profil?: ProfilPro; consultant?: Expert; ouverte: boolean; onFermer: () => void }) {
  const { t } = useTranslation('candidat')
  const { t: tc } = useTranslation()
  const { account } = useSession()
  const navigate = useNavigate()
  const comptes = useCollection('comptes')
  const verifie = profilVerifie(profil)
  // Un consultant vérifié par YIBOLO : sa candidature porte aussi la mention « Profil vérifié »
  const consultantVerifie = !!consultant && statutConsultant(consultant) === 'Validé'
  const [suite, setSuite] = useState(false)
  const [fichiers, setFichiers] = useState<Partial<Record<PieceDemandee, File>>>({})
  const [message, setMessage] = useState('')
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)

  const fermer = () => {
    setSuite(false)
    setFichiers({})
    setMessage('')
    setErreur('')
    onFermer()
  }
  const allerAuProfil = () => {
    fermer()
    void navigate({ href: ROUTES.profilPro() })
  }

  const pieces = piecesDemandees(o)
  // « CV et lettre de motivation » : en minuscules dans la phrase, sauf le sigle « CV ».
  const nomsPieces = pieces.map((p) => (p === 'cv' ? t('offre.piecesNoms.cv') : t(`offre.piecesNoms.${p}`).toLowerCase()))
  const listePieces = [nomsPieces.slice(0, -1).join(', '), nomsPieces.at(-1)].filter(Boolean).join(t('postuler.et'))
  // La personne joint elle-même son CV à chaque candidature ; les diplômes d'un profil vérifié sont dans le profil (seul le nom est montré à l'entreprise).
  // Le CV d'une candidature à un apprentissage est facultatif.
  const aJoindre = pieces.filter((p) => !(p === 'diplomes' && verifie) && !(p === 'cv' && cvFacultatif(o)))

  const choisir = (p: PieceDemandee, f: File) => {
    if (f.size > TAILLE_MAX_DOCUMENT) return void toast.error(t('postuler.tropLourd'))
    setFichiers((x) => ({ ...x, [p]: f }))
    setErreur('')
  }

  const envoyer = async () => {
    if (!account) return
    const manque = aJoindre.find((p) => !fichiers[p])
    if (manque) return setErreur(t('postuler.manque', { piece: t(`offre.piecesNoms.${manque}`) }))
    setEnvoi(true)
    try {
      const jointes: { nom: string; fichierId?: string }[] = []
      for (const p of pieces) {
        const f = fichiers[p]
        if (f) jointes.push({ nom: t(`offre.piecesNoms.${p}`), fichierId: (await joindreFichier(f)).id })
        else if (p === 'diplomes' && verifie && profil) jointes.push({ nom: profil.diplomes.map((d) => d.intitule).join(', ') || t('offre.piecesNoms.diplomes') })
      }
      await data.create(
        'candidatures',
        {
          offreId: o.id,
          entrepriseId: o.entrepriseId,
          compteId: account.id,
          nom: account.name,
          ville: account.ville,
          // Un consultant : son titre professionnel, et « vérifié » s'il l'est par YIBOLO (pas de profil professionnel)
          profil: consultant ? consultant.titre : profil?.metiers.length ? [postesRecherches(profil), profil.niveau && tc(`emploi.niveaux.${profil.niveau}`)].filter(Boolean).join(' · ') : undefined,
          message: message.trim() || undefined,
          pieces: jointes,
          profilVerifie: (consultant ? consultantVerifie : verifie) || undefined,
          statut: 'nouvelle',
          le: new Date().toISOString(),
        },
        'cand',
      )
      const quand = horodatage()
      await notifier(account.id, { type: 'candidature', titre: t('postuler.notifCandidat.titre'), texte: t('postuler.notifCandidat.texte', { offre: o.titre, entreprise: o.entreprise.nom, ville: o.ville }), quand, vers: ROUTES.candidatures })
      // L'entreprise est prévenue sur chacun de ses comptes.
      for (const c of comptes.filter((x) => x.entrepriseId === o.entrepriseId))
        await notifier(c.id, { type: 'candidature', titre: t('postuler.notifEntreprise.titre'), texte: t('postuler.notifEntreprise.texte', { nom: account.name, offre: o.titre }), quand, vers: ROUTES.entreprise.candidatures(o.id) })
      toast.success(t('postuler.envoyeeToast'), { description: t('postuler.envoyeeTexte', { entreprise: o.entreprise.nom }) })
      fermer()
    } catch (e) {
      console.error(e)
      toast.error(t('echec'))
    } finally {
      setEnvoi(false)
    }
  }

  // 1. Sans profil vérifié : la fenêtre « profil requis » d'abord (pas pour un consultant, qui n'a pas de profil professionnel).
  if (!verifie && !suite && !consultant) {
    const cas = !profil?.metiers.length ? 'vide' : profil.statut === 'En attente' ? 'attente' : profil.statut === 'Refusé' ? 'refuse' : 'brouillon'
    const titre = cas === 'attente' ? t('postuler.requis.titreAttente') : cas === 'refuse' ? t('postuler.requis.titreRefuse') : t('postuler.requis.titreVide')
    const texte =
      cas === 'vide'
        ? t('postuler.requis.texteVide')
        : cas === 'attente'
          ? t('postuler.requis.texteAttente', { date: profil?.le ? formaterDate(profil.le, 'moyenne') : '' })
          : cas === 'refuse'
            ? t('postuler.requis.texteRefuse', { motif: profil?.motifRefus ?? '' })
            : t('postuler.requis.texteBrouillon')
    return (
      <Fenetre
        ouverte={ouverte}
        onFermer={fermer}
        titre={titre}
        sousTitre={t('postuler.requis.sous', { offre: o.titre })}
        pied={
          <>
            <Button variant="outline" onClick={() => setSuite(true)}>
              {t('postuler.requis.continuer')}
            </Button>
            <Button onClick={allerAuProfil}>{cas === 'attente' ? t('postuler.requis.voir') : t('postuler.requis.completer')}</Button>
          </>
        }
      >
        <Encadre ton="info" icone={BadgeCheck}>
          <b className="block">{t('postuler.requis.plusTitre')}</b>
          {t('postuler.requis.plusTexte')}
        </Encadre>
        <p className="text-sm text-foreground-soft">{texte}</p>
      </Fenetre>
    )
  }

  // 2. Le formulaire de candidature.
  const document = (p: PieceDemandee) => {
    const f = fichiers[p]
    const nom = t(`offre.piecesNoms.${p}`)
    return (
      <Rangee
        key={p}
        debut={<Pastille icone={FileText} ton="bleu" carree />}
        titre={f?.name ?? nom}
        detail={f ? t('postuler.cvChoisi', { taille: tailleFichier(f.size) }) : p === 'cv' && cvFacultatif(o) ? t('postuler.facultatif') : p === 'cv' ? t('postuler.demande') : t('postuler.demandee')}
        fin={<BoutonJoindre libelle={f ? t('profil.parcours.remplacer') : t('profil.parcours.joindre')} onFichier={(x) => choisir(p, x)} />}
      />
    )
  }
  return (
    <Fenetre
      ouverte={ouverte}
      onFermer={fermer}
      pleinEcranMobile
      titre={t('postuler.titre')}
      sousTitre={t('postuler.sous', { offre: o.titre, entreprise: o.entreprise.nom })}
      pied={
        <>
          <Button variant="outline" onClick={fermer}>
            {t('postuler.annuler')}
          </Button>
          <Button loading={envoi} onClick={() => void envoyer()}>
            {t('postuler.envoyer')}
          </Button>
        </>
      }
    >
      {(verifie || consultantVerifie) && (
        <Encadre ton="succes" icone={BadgeCheck}>
          <b className="block">{consultant ? t('postuler.consultantVerifieTitre') : t('postuler.verifieTitre')}</b>
          {t('postuler.verifieTexte')}
        </Encadre>
      )}
      <p className="text-sm text-foreground-soft">{t(consultant ? 'postuler.recoitConsultant' : verifie ? 'postuler.recoitProfil' : 'postuler.recoitCoordonnees', { pieces: listePieces })}</p>
      <div>
        {verifie && profil && (
          <Rangee
            debut={<Pastille icone={UserRound} ton="bleu" carree />}
            titre={`${account?.name ?? ''} · ${postesRecherches(profil)}`}
            detail={t('postuler.resumeProfil', { niveau: profil.niveau ? tc(`emploi.niveaux.${profil.niveau}`) : '', experience: profil.experience ? tc(`emploi.experiences.${profil.experience}`) : '', count: profil.diplomes.length })}
            fin={
              <Button asChild variant="outline" size="sm">
                <Lien to={ROUTES.profilPro()}>{t('postuler.voir')}</Lien>
              </Button>
            }
          />
        )}
        {pieces.filter((p) => !(p === 'diplomes' && verifie)).map(document)}
      </div>
      {erreur && (
        <p role="alert" className="text-xs font-semibold text-destructive">
          {erreur}
        </p>
      )}
      <Champ id="postuler-message" label={t('postuler.message')} facultatif>
        <Textarea id="postuler-message" rows={3} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t('postuler.messageExemple')} />
      </Champ>
      {!verifie && !consultant && (
        <p className="flex flex-wrap gap-1 text-xs text-muted-foreground">
          {t('postuler.sansMention')}{' '}
          <Button variant="link" className="h-auto p-0 text-xs font-bold" onClick={allerAuProfil}>
            {t('postuler.completer')}
          </Button>
        </p>
      )}
      <MentionDefinitive />
    </Fenetre>
  )
}
