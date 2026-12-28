import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { ArrowLeft, CircleAlert, CircleCheck, FileText, Info, Lock, Pencil, UserRound, type LucideIcon } from 'lucide-react'
import { useCollection } from '@/data'
import { useNomenclature, useProfilsPro } from '@/data/hooks'
import { CATEGORIES_JUSTIFICATIF, piecesObligatoiresJointes, enregistrerProfil, nouvelleReference, piecesDe, profilDossierComplet } from '@/modules/emploi/candidat/candidatProfil'
import { EnTeteDossier } from '@/modules/emploi/candidat/components/dossier/EnTeteDossier'
import { Carte, TitreCarte } from '@/shared/blocs/Fiche'
import { CaseACocher, Encadre, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { Compte, ProfilPro } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { ROUTES } from '@/shared/utils/routes'

/**
 * Une carte du récapitulatif : son titre avec son icône, son état en badge
 * (prêt en vert, à compléter en rouge), et « Modifier » qui ramène à l'étape.
 */
function CarteRecap({ icone, titre, vers, etat, children }: { icone: LucideIcon; titre: string; vers: string; etat: { pret: boolean; texte: string }; children: ReactNode }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'dossier' })
  return (
    <Carte className="gap-2">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
          <TitreCarte icone={icone}>{titre}</TitreCarte>
          <Badge variant={etat.pret ? 'green' : 'red'} className="gap-1">
            {etat.pret ? <CircleCheck className="size-3.5" aria-hidden /> : <CircleAlert className="size-3.5" aria-hidden />}
            {etat.texte}
          </Badge>
        </span>
        <Lien to={vers} className="inline-flex items-center gap-1.5 text-sm font-bold text-primary underline" aria-label={t('verification.modifierAria', { titre })}>
          <Pencil className="size-4" aria-hidden />
          {t('verification.modifier')}
        </Lien>
      </div>
      <dl>{children}</dl>
    </Carte>
  )
}

/** Une ligne « intitulé : valeur » du récapitulatif. */
function Ligne({ cle, children }: { cle: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 border-t border-border py-2.5 first:border-t-0 sm:grid-cols-[220px_minmax(0,1fr)] sm:gap-3">
      <dt className="text-sm text-muted-foreground">{cle}</dt>
      <dd className="min-w-0 text-sm text-foreground [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

/**
 * « Vérifier et soumettre mon dossier », étape 3 (image du client,
 * 2026-12-28) : le profil et les justificatifs à relire, chacun avec son état
 * en badge (« Modifier » ramène à leur étape), la confirmation d'exactitude, puis
 * « Soumettre mon dossier à vérification » : le profil part à YIBOLO
 * (« En attente »), avec sa référence, et la page de suivi s'ouvre.
 */
export function VerificationDossier({ compte, profil }: { compte: Compte; profil: ProfilPro }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'dossier' })
  const { t: tc } = useTranslation()
  const navigate = useNavigate()
  const profils = useProfilsPro()
  const domaines = useCollection('domainesExpertise')
  const nomenclature = useNomenclature()
  const [certifie, setCertifie] = useState(false)
  const [erreur, setErreur] = useState('')
  const [enCours, setEnCours] = useState(false)
  const complet = profilDossierComplet(profil)
  const joint = piecesObligatoiresJointes(profil)

  const soumettre = async () => {
    if (!complet || !joint) return void toast.error(t('verification.erreurs.incomplet'))
    if (!certifie) {
      setErreur(t('verification.erreurs.certifier'))
      document.getElementById('dossier-certifier')?.scrollIntoView({ block: 'center' })
      return
    }
    setEnCours(true)
    try {
      await enregistrerProfil(compte.id, profil, { reference: profil.reference ?? nouvelleReference(profils) }, { envoyer: true })
      void navigate({ href: ROUTES.profilPro('soumis') })
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    } finally {
      setEnCours(false)
    }
  }

  return (
    <div className="flex flex-col gap-2 lg:gap-4">
      <EnTeteDossier etape={2} titre={t('verification.titre')} texte={t('verification.texte')} />
      <CarteRecap icone={UserRound} titre={t('verification.profil')} vers={ROUTES.profilPro()} etat={{ pret: complet, texte: complet ? t('verification.infosOk') : t('verification.infosKo') }}>
        <Ligne cle={t('verification.nom')}>{compte.name}</Ligne>
        <Ligne cle={t('verification.localisation')}>{[profil.ville, profil.pays].filter(Boolean).join(', ')}</Ligne>
        <Ligne cle={t('verification.metier')}>{profil.metiers.join(', ')}</Ligne>
        <Ligne cle={t('verification.filiere')}>{(profil.filieres ?? []).map((id) => nomenclature.find((e) => e.id === id)?.nom ?? id).join(', ')}</Ligne>
        <Ligne cle={t('verification.domaine')}>{profil.domaines.map((id) => domaines.find((d) => d.id === id)?.nom ?? id).join(', ')}</Ligne>
      </CarteRecap>
      <CarteRecap icone={FileText} titre={t('verification.justificatifs')} vers={ROUTES.profilPro('justificatifs')} etat={{ pret: joint, texte: joint ? t('verification.documentOk') : t('verification.documentKo') }}>
        {CATEGORIES_JUSTIFICATIF.map((c) => {
          const pieces = piecesDe(profil, c)
          return (
            <Ligne key={c} cle={t(`verification.categories.${c}`)}>
              {pieces.length ? (
                <span className="flex flex-col gap-1.5">
                  {pieces.map((p) => (
                    <span key={p.id} className="flex flex-wrap items-center gap-2">
                      <CircleCheck className="size-4 shrink-0 fill-success text-white" aria-hidden />
                      <span className="min-w-0 [overflow-wrap:anywhere]">{p.nom}</span>
                      <Badge variant="green">{t('verification.ajoute')}</Badge>
                    </span>
                  ))}
                </span>
              ) : (
                <span className="flex flex-wrap items-center gap-2">
                  <span aria-hidden>—</span>
                  <Badge variant="gray">{t('verification.aucun')}</Badge>
                </span>
              )}
            </Ligne>
          )
        })}
      </CarteRecap>
      <Encadre ton="info" icone={Info}>
        <b>{t('verification.equipe')}</b>
      </Encadre>
      <div id="dossier-certifier" className="px-4 lg:px-0">
        <CaseACocher
          label={t('verification.certifier')}
          checked={certifie}
          erreur={erreur}
          onCheckedChange={(v) => {
            setCertifie(v === true)
            if (v === true) setErreur('')
          }}
        />
      </div>
      <PiedFormulaire
        debut={
          <Button type="button" variant="outline" className="w-full lg:w-auto" onClick={() => void navigate({ href: ROUTES.profilPro('justificatifs') })}>
            <ArrowLeft aria-hidden />
            {t('verification.retour')}
          </Button>
        }
      >
        <Button type="button" loading={enCours} onClick={() => void soumettre()}>
          {t('verification.soumettre')}
        </Button>
      </PiedFormulaire>
      <p className="mx-4 flex items-start gap-3 rounded-md bg-muted px-4 py-3 text-sm text-foreground-soft lg:mx-0">
        <Lock className="mt-0.5 size-5 shrink-0" aria-hidden />
        <span>
          <b className="text-foreground">{t('verification.confidentialite')}</b> {t('verification.confidentialiteTexte')}
        </span>
      </p>
    </div>
  )
}
