import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Award, Briefcase, BriefcaseBusiness, Check, Eye, FileText, GraduationCap, IdCard, Languages, Lock, Mail, MapPin, Pencil, Phone, SlidersHorizontal, UserRound } from 'lucide-react'
import { useVillesDuDecoupage } from '@/data/hooks'
import { CATEGORIES_JUSTIFICATIF, completionProfil, enregistrerProfil, enVerification, etatPieces, piecesDe, piecesDuParcours, sansJustificatifDe } from '@/modules/emploi/candidat/candidatProfil'
import { BadgePieces, ElementParcours, InfoProfil, LigneParcours, RubriqueProfil, StatutProfil } from '@/modules/emploi/candidat/components/profil/BlocsProfil'
import { FenetreExperience } from '@/modules/emploi/candidat/components/profil/FenetreExperience'
import { FenetreFormation } from '@/modules/emploi/candidat/components/profil/FenetreFormation'
import { CarteCompte, EnTeteCompte } from '@/shared/blocs/CadreCompte'
import { Carte } from '@/shared/blocs/Fiche'
import { Encadre } from '@/shared/blocs/Formulaire'
import { ImageParDefaut } from '@/shared/blocs/ImageParDefaut'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Progress } from '@/shared/shadcn/progress'
import { Switch } from '@/shared/shadcn/switch'
import { Lien } from '@/shared/ui/Lien'
import type { CategorieJustificatif, Compte, DiplomePro, ExperiencePro, ProfilPro } from '@/shared/types'
import { CONTRATS } from '@/shared/utils/emploi'
import { ROUTES } from '@/shared/utils/routes'
import { formaterNumero } from '@/shared/utils/telephone'

/** L'icône de chaque pièce, comme sur « Justificatifs et vérification ». */
const ICONES_PIECES: Record<CategorieJustificatif, typeof IdCard> = { identite: IdCard, diplome: GraduationCap, experience: BriefcaseBusiness, certificat: Award }

/**
 * « Mon profil » (document du client, écran 2, 2026-12-28) : Mon profil et le
 * profil professionnel réunis. En haut, la photo, le nom, le métier, le lieu,
 * l'état du profil, sa complétude et « Modifier » ; à gauche, les informations
 * personnelles, le parcours (formations, expériences : on les ajoute ici) et
 * les préférences professionnelles ; à droite, le dossier (pièces et CV
 * YIBOLO, « Gérer mes justificatifs ») et la visibilité du profil.
 */
export function ApercuProfil({ compte, profil }: { compte: Compte; profil?: ProfilPro }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro' })
  const { t: tc } = useTranslation()
  // Le lieu du candidat : la ville de son profil, sa région (découpage géographique) et son pays.
  const villes = useVillesDuDecoupage()
  const [formation, setFormation] = useState<{ diplome?: DiplomePro } | null>(null)
  const [experience, setExperience] = useState<{ experience?: ExperiencePro } | null>(null)
  const photo = profil?.photo || compte.avatar
  const metier = profil?.metiers.join(' · ')
  const pays = profil?.pays
  const lieu = [profil?.ville, villes.find((v) => v.value === profil?.ville)?.groupe, pays].filter(Boolean).join(', ')
  const email = compte.identifiant.includes('@') ? compte.identifiant : ''
  const complet = completionProfil(compte, profil)
  const statut = profil?.statut
  const verrouille = enVerification(profil)
  const visible = profil?.visibilite.profil ?? true

  /** Enregistre un changement du parcours ou de la visibilité ; prévient si un profil validé repart en vérification. */
  const enregistrer = async (changements: Partial<ProfilPro>) => {
    const { revalide } = await enregistrerProfil(compte.id, profil, changements)
    if (revalide) toast.info(t('revalider'))
  }
  const changerVisibilite = async (v: boolean) => {
    try {
      await enregistrer({ visibilite: { ...(profil?.visibilite ?? { profil: true, salaire: false, ageNationalite: false, whatsapp: true }), profil: v } })
      toast.success(v ? t('visibiliteCarte.affiche') : t('visibiliteCarte.masque'))
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }

  const dossierTitre = statut === 'Validé' ? 'verifie' : statut === 'En attente' ? 'attente' : statut === 'Refusé' ? 'refuse' : 'aCompleter'
  return (
    <div className="flex flex-col gap-2 lg:gap-4">
      <CarteCompte className="gap-5">
        <EnTeteCompte
          titre={t('titre')}
          texte={t('texte')}
          action={
            // Un vrai bouton : ce que voient les entreprises, bien visible en haut de la page.
            <Button asChild variant="outline" size="md" className="max-sm:w-full">
              <Lien to={ROUTES.profilPro('public')}>
                <Eye aria-hidden />
                {t('apercu')}
              </Lien>
            </Button>
          }
        />
        {/* L'identité et l'état du profil à gauche ; à droite, sa complétude et « Modifier », sur un fond léger. */}
        <div className="grid gap-5 border-t border-border pt-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-center lg:gap-8">
          <div className="flex min-w-0 items-center gap-4 sm:gap-5">
            <span className="block size-24 shrink-0 overflow-hidden rounded-xl ring-4 ring-primary-wash sm:size-28">
              {photo ? <img src={photo} alt={t('photoAlt', { nom: compte.name })} className="size-full object-cover" /> : <ImageParDefaut civilite={compte.civilite} />}
            </span>
            <div className="flex min-w-0 flex-col gap-1.5">
              {/* L'état du profil à côté du nom, comme une mention de vérification. */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <h2 className="text-titre-sm font-extrabold [overflow-wrap:anywhere] text-foreground">{compte.name}</h2>
                <StatutProfil statut={statut} />
              </div>
              {metier && (
                <span className="flex items-start gap-2 text-sm font-semibold text-foreground">
                  <BriefcaseBusiness className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  <span className="[overflow-wrap:anywhere]">{metier}</span>
                </span>
              )}
              {lieu && (
                <span className="flex items-start gap-2 text-sm text-foreground-soft">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  {lieu}
                </span>
              )}
              {/* La référence du dossier, et son suivi (« Dossier soumis à vérification »). */}
              {profil?.reference && (
                <span className="text-meta text-muted-foreground">
                  {t('reference', { reference: profil.reference })} ·{' '}
                  <Lien to={ROUTES.profilPro('soumis')} className="font-bold">
                    {t('suivre')}
                  </Lien>
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-3 rounded-lg bg-muted p-4">
            <div className="flex flex-col gap-1.5">
              <span className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-semibold text-foreground-soft">{t('completeLibelle')}</span>
                <b className="text-foreground">{t('pourcentage', { pct: complet })}</b>
              </span>
              <Progress value={complet} aria-label={t('complete', { pct: complet })} className="h-2" />
            </div>
            {/* En vérification : rien ne se modifie avant la décision de YIBOLO. */}
            {verrouille ? (
              <p className="flex items-start gap-2 rounded-md bg-warning-soft px-3 py-2.5 text-sm font-semibold text-warning-strong">
                <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
                {t('verrouille')}
              </p>
            ) : (
              <Button asChild>
                <Lien to={ROUTES.profilPro('modifier')}>
                  <Pencil aria-hidden />
                  {t('boutonModifier')}
                </Lien>
              </Button>
            )}
          </div>
        </div>
        {statut === 'Refusé' && (
          <Encadre ton="erreur">
            <b className="block">{t('refuse')}</b>
            {profil?.motifRefus && t('motif', { motif: profil.motifRefus })}{' '}
            <Lien to={ROUTES.profilPro('pieces')} className="font-bold">
              {t('corriger')}
            </Lien>
          </Encadre>
        )}
      </CarteCompte>

      <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-4">
        <div className="flex min-w-0 flex-col gap-2 lg:gap-4">
          <RubriqueProfil icone={UserRound} titre={t('personnelles')}>
            <div className="grid gap-4 sm:grid-cols-2">
              <InfoProfil icone={Mail} libelle={t('email')}>
                {email}
              </InfoProfil>
              <InfoProfil icone={Phone} libelle={t('telephone')}>
                {formaterNumero(compte.telephone)}
              </InfoProfil>
              <InfoProfil icone={Languages} libelle={t('langues')}>
                {profil?.langues.map((l) => l.langue).join(', ')}
              </InfoProfil>
              <InfoProfil icone={MapPin} libelle={t('localisation')}>
                {lieu}
              </InfoProfil>
            </div>
          </RubriqueProfil>

          <RubriqueProfil icone={GraduationCap} titre={t('parcours')}>
            <LigneParcours libelle={t('libelleFormation')} icone={GraduationCap} ajouter={t('ajouterFormation')} onAjouter={verrouille ? undefined : () => setFormation({})}>
              {profil?.diplomes.map((d) => (
                <ElementParcours key={d.id} titre={d.intitule} detail={[d.etablissement, d.annee].filter(Boolean).join(' · ')} onModifier={verrouille ? undefined : () => setFormation({ diplome: d })} libelle={t('modifierElement', { nom: d.intitule })} />
              ))}
            </LigneParcours>
            <LigneParcours libelle={t('libelleExperience')} icone={Briefcase} ajouter={t('ajouterExperience')} onAjouter={verrouille ? undefined : () => setExperience({})}>
              {profil?.experiences.map((x) => (
                <ElementParcours key={x.id} titre={x.poste} detail={[x.entreprise, x.ville].filter(Boolean).join(' · ')} onModifier={verrouille ? undefined : () => setExperience({ experience: x })} libelle={t('modifierElement', { nom: x.poste })} />
              ))}
            </LigneParcours>
          </RubriqueProfil>

          <RubriqueProfil icone={BriefcaseBusiness} titre={t('preferences')}>
            <dl className="flex flex-col text-sm">
              <LignePreference libelle={t('types')}>
                {profil?.contrats.length ? (
                  <span className="flex flex-wrap gap-1.5">
                    {CONTRATS.filter((c) => profil.contrats.includes(c)).map((c) => (
                      <Badge key={c} variant="green">
                        {tc(`emploi.contrats.${c}`)}
                        <Check aria-hidden />
                      </Badge>
                    ))}
                  </span>
                ) : undefined}
              </LignePreference>
              <LignePreference libelle={t('metier')}>{metier}</LignePreference>
              <LignePreference libelle={t('mobilite')}>{[profil?.mobiliteCemac ? t('cemac', { pays: pays ?? '' }) : pays, (profil?.villes ?? []).join(', ')].filter(Boolean).join(' · ')}</LignePreference>
            </dl>
          </RubriqueProfil>
        </div>

        <div className="flex min-w-0 flex-col gap-2 lg:sticky lg:top-24 lg:gap-4">
          <Carte className="gap-0 p-0">
            <div className={`flex items-center gap-2.5 rounded-t-lg px-5 py-4 ${statut === 'Validé' ? 'bg-success-soft' : 'bg-muted'}`}>
              <IdCard className={`size-6 ${statut === 'Validé' ? 'text-success' : 'text-primary'}`} aria-hidden />
              <h2 className="text-lg font-bold text-foreground">{t(`dossier.${dossierTitre}`)}</h2>
            </div>
            {/* Les quatre pièces du dossier (les mêmes que « Justificatifs et vérification »), puis le CV YIBOLO. */}
            <ul className="flex flex-col px-5">
              {CATEGORIES_JUSTIFICATIF.map((c) => (
                <LigneDossier key={c} icone={ICONES_PIECES[c]} libelle={t(`dossier.pieces.${c}`)} nombre={piecesDe(profil, c).length}>
                  <BadgePieces etat={etatPieces(c, piecesDe(profil, c), statut)} pluriel={c !== 'identite'} />
                </LigneDossier>
              ))}
              <LigneDossier icone={FileText} libelle={t('dossier.cv')}>
                <Badge variant={statut === 'Validé' ? 'green' : 'gray'} className="h-auto min-h-6 py-0.5 whitespace-normal">
                  {statut === 'Validé' && <Check aria-hidden />}
                  {statut === 'Validé' ? t('dossier.cvAJour') : t('dossier.cvApres')}
                </Badge>
              </LigneDossier>
            </ul>
            <Lien to={ROUTES.profilPro('pieces')} className="px-5 py-4 text-center text-sm font-bold">
              {verrouille ? t('dossier.voir') : t('dossier.gerer')}
            </Lien>
          </Carte>
          {/* La visibilité : le titre, la phrase, la bascule et son état, puis « Gérer la visibilité ». */}
          <Carte className="gap-2.5">
            <b id="profil-visible" className="flex items-center gap-2 text-base text-foreground">
              <Eye className="size-5 shrink-0 text-primary" aria-hidden />
              {t('visibiliteCarte.titre')}
            </b>
            <span className="text-sm text-foreground-soft">{visible ? t('visibiliteCarte.texte') : t('visibiliteCarte.texteMasque')}</span>
            <span className="flex items-center justify-between gap-3 border-t border-border pt-3">
              <span className={`text-sm font-bold ${visible ? 'text-success' : 'text-muted-foreground'}`}>{visible ? t('visibiliteCarte.visible') : t('visibiliteCarte.masqueCourt')}</span>
              <Switch checked={visible} onCheckedChange={(v) => void changerVisibilite(v)} aria-labelledby="profil-visible" />
            </span>
            <Button asChild variant="outline" className="w-full">
              <Lien to={ROUTES.profilPro('confidentialite')}>
                <SlidersHorizontal aria-hidden />
                {t('visibiliteCarte.gerer')}
              </Lien>
            </Button>
          </Carte>
        </div>
      </div>

      {formation && (
        <FenetreFormation
          ouverte
          diplome={formation.diplome}
          justificatifs={formation.diplome ? piecesDuParcours(profil?.justificatifs, formation.diplome.id, formation.diplome.type === 'certification' ? 'certificat' : 'diplome') : []}
          onFermer={() => setFormation(null)}
          onEnregistrer={(d, nouveaux) => enregistrer({ diplomes: formation.diplome ? (profil?.diplomes ?? []).map((x) => (x.id === d.id ? d : x)) : [...(profil?.diplomes ?? []), d], ...(nouveaux.length ? { justificatifs: [...(profil?.justificatifs ?? []), ...nouveaux] } : {}) })}
          onRetirer={(id) => enregistrer({ diplomes: (profil?.diplomes ?? []).filter((x) => x.id !== id), justificatifs: sansJustificatifDe(profil?.justificatifs, id) })}
        />
      )}
      {experience && (
        <FenetreExperience
          ouverte
          experience={experience.experience}
          piecesJointes={experience.experience ? piecesDuParcours(profil?.justificatifs, experience.experience.id) : []}
          onFermer={() => setExperience(null)}
          onEnregistrer={(x, nouvelles) => enregistrer({ experiences: experience.experience ? (profil?.experiences ?? []).map((y) => (y.id === x.id ? x : y)) : [x, ...(profil?.experiences ?? [])], ...(nouvelles.length ? { justificatifs: [...(profil?.justificatifs ?? []), ...nouvelles] } : {}) })}
          onRetirer={(id) => enregistrer({ experiences: (profil?.experiences ?? []).filter((y) => y.id !== id), justificatifs: sansJustificatifDe(profil?.justificatifs, id) })}
        />
      )}
    </div>
  )
}

/** Une préférence : son libellé à gauche, sa valeur à droite (« Non précisé » sans valeur). */
function LignePreference({ libelle, children }: { libelle: string; children?: React.ReactNode }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro' })
  return (
    <div className="flex flex-col gap-1 border-t border-border py-2.5 sm:flex-row sm:items-center sm:gap-4">
      <dt className="w-44 shrink-0 font-bold text-foreground">{libelle}</dt>
      <dd className="min-w-0 [overflow-wrap:anywhere] text-foreground-soft sm:border-l sm:border-border sm:pl-4">{children || t('nonPrecise')}</dd>
    </div>
  )
}

/** Une pièce du dossier : son icône, son nom, son nombre de documents, son état. */
function LigneDossier({ icone: Icone, libelle, nombre, children }: { icone: typeof IdCard; libelle: string; nombre?: number; children: React.ReactNode }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.dossier' })
  // Le nom (et le nombre de documents) puis l'état dessous : rien ne déborde dans la colonne étroite.
  return (
    <li className="flex items-start gap-3 border-b border-border py-3">
      <Icone className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
        <span className="text-sm font-semibold text-foreground">
          {libelle}
          {!!nombre && <span className="font-normal text-muted-foreground"> · {t('documents', { count: nombre })}</span>}
        </span>
        {children}
      </div>
    </li>
  )
}
