import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Briefcase, BriefcaseBusiness, Check, Eye, FileText, GraduationCap, IdCard, Languages, Mail, MapPin, Pencil, Phone, Plus, UserRound } from 'lucide-react'
import { useNomenclature, useNomsDomaines, useRegions } from '@/data/hooks'
import { completionProfil, enregistrerProfil, etatPieces, piecesDe } from '@/modules/emploi/candidat/candidatProfil'
import { BadgePieces, InfoProfil, StatutProfil } from '@/modules/emploi/candidat/components/profil/BlocsProfil'
import { FenetreExperience } from '@/modules/emploi/candidat/components/profil/FenetreExperience'
import { FenetreFormation } from '@/modules/emploi/candidat/components/profil/FenetreFormation'
import { CarteCompte, EnTeteCompte } from '@/shared/blocs/CadreCompte'
import { Carte, TitreCarte } from '@/shared/blocs/Fiche'
import { Encadre } from '@/shared/blocs/Formulaire'
import { ImageParDefaut } from '@/shared/blocs/ImageParDefaut'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Progress } from '@/shared/shadcn/progress'
import { Switch } from '@/shared/shadcn/switch'
import { Lien } from '@/shared/ui/Lien'
import type { Compte, DiplomePro, ExperiencePro, ProfilPro } from '@/shared/types'
import { CONTRATS } from '@/shared/utils/emploi'
import { ROUTES } from '@/shared/utils/routes'
import { formaterNumero } from '@/shared/utils/telephone'

/**
 * « Mon profil » (document du client, écran 2, 2026-12-28) : Mon profil et le
 * profil professionnel réunis. En haut, la photo, le nom, le métier, le lieu,
 * l'état du profil, sa complétude et « Modifier » ; à gauche, les informations
 * personnelles, le parcours (formations, expériences : on les ajoute ici) et
 * les préférences professionnelles ; à droite, le dossier (pièces et CV
 * YIBOLO, « Gérer mes justificatifs ») et la visibilité du profil.
 */
export function ApercuProfil({ compte, profil }: { compte: Compte; profil?: ProfilPro }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'monProfil' })
  const { t: tc } = useTranslation()
  const nomsDomaines = useNomsDomaines()
  const nomenclature = useNomenclature()
  const regions = useRegions()
  const [formation, setFormation] = useState<{ diplome?: DiplomePro } | null>(null)
  const [experience, setExperience] = useState<{ experience?: ExperiencePro } | null>(null)
  const photo = profil?.photo || compte.avatar
  const metier = profil?.metiers.join(' · ')
  const region = regions.find((r) => r.nom === compte.region || r.id === compte.region)
  const pays = profil?.pays ?? region?.pays
  const lieu = [profil?.ville ?? compte.ville, region?.nom, pays].filter(Boolean).join(', ')
  const email = compte.identifiant.includes('@') ? compte.identifiant : ''
  const complet = completionProfil(compte, profil)
  const statut = profil?.statut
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
            <Lien to={ROUTES.monProfil('public')} className="inline-flex items-center gap-2 text-sm font-bold">
              <Eye className="size-5" aria-hidden />
              {t('apercu')}
            </Lien>
          }
        />
        <div className="flex flex-col gap-4 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:gap-6">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <span className="block size-24 shrink-0 overflow-hidden rounded-lg sm:size-28">{photo ? <img src={photo} alt={t('photoAlt', { nom: compte.name })} className="size-full object-cover" /> : <ImageParDefaut civilite={compte.civilite} />}</span>
            <div className="flex min-w-0 flex-col gap-1.5">
              <h2 className="text-titre-sm font-extrabold [overflow-wrap:anywhere] text-foreground">{compte.name}</h2>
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
            </div>
          </div>
          <div className="flex flex-col gap-2.5 sm:w-72">
            <StatutProfil statut={statut} grand />
            <span className="text-sm font-bold text-foreground">{t('complete', { pct: complet })}</span>
            <Progress value={complet} aria-label={t('complete', { pct: complet })} className="h-2.5 [&>*]:bg-success" />
            <Button asChild className="mt-1">
              <Lien to={ROUTES.monProfil('modifier')}>
                <Pencil aria-hidden />
                {t('boutonModifier')}
              </Lien>
            </Button>
          </div>
        </div>
        {statut === 'Refusé' && (
          <Encadre ton="erreur">
            <b className="block">{t('refuse')}</b>
            {profil?.motifRefus && t('motif', { motif: profil.motifRefus })}
          </Encadre>
        )}
        {!profil?.metiers.length && (
          <Encadre ton="info">
            <b className="block">{t('commencer.titre')}</b>
            {t('commencer.texte')}{' '}
            <Lien to={ROUTES.monProfil('modifier')} className="font-bold">
              {t('commencer.lien')}
            </Lien>
          </Encadre>
        )}
      </CarteCompte>

      <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-4">
        <div className="flex min-w-0 flex-col gap-2 lg:gap-4">
          <Carte className="gap-4">
            <TitreCarte icone={UserRound}>{t('personnelles')}</TitreCarte>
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
          </Carte>

          <Carte className="gap-3">
            <TitreCarte icone={GraduationCap}>{t('parcours')}</TitreCarte>
            <LigneParcours libelle={t('libelleFormation')} icone={GraduationCap} ajouter={t('ajouterFormation')} onAjouter={() => setFormation({})}>
              {profil?.diplomes.map((d) => (
                <ElementParcours key={d.id} titre={d.intitule} detail={[d.etablissement, d.annee].filter(Boolean).join(' · ')} onModifier={() => setFormation({ diplome: d })} libelle={t('modifierElement', { nom: d.intitule })} />
              ))}
            </LigneParcours>
            <LigneParcours libelle={t('libelleExperience')} icone={Briefcase} ajouter={t('ajouterExperience')} onAjouter={() => setExperience({})}>
              {profil?.experiences.map((x) => (
                <ElementParcours key={x.id} titre={x.poste} detail={[x.entreprise, x.ville].filter(Boolean).join(' · ')} onModifier={() => setExperience({ experience: x })} libelle={t('modifierElement', { nom: x.poste })} />
              ))}
            </LigneParcours>
          </Carte>

          <Carte className="gap-3">
            <TitreCarte icone={BriefcaseBusiness}>{t('preferences')}</TitreCarte>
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
              <LignePreference libelle={t('filiere')}>{(profil?.filieres ?? []).map((id) => nomenclature.find((e) => e.id === id)?.nom ?? id).join(', ')}</LignePreference>
              <LignePreference libelle={t('domaine')}>{nomsDomaines(profil?.domaines ?? []).join(', ')}</LignePreference>
              <LignePreference libelle={t('disponibilite')}>{profil && tc(`emploi.disponibilites.${profil.disponibilite}`)}</LignePreference>
              <LignePreference libelle={t('mobilite')}>{[profil?.mobiliteCemac ? t('cemac', { pays: pays ?? '' }) : pays, (profil?.villes ?? []).join(', ')].filter(Boolean).join(' · ')}</LignePreference>
            </dl>
          </Carte>
        </div>

        <div className="flex min-w-0 flex-col gap-2 lg:gap-4">
          <Carte className="gap-0 p-0">
            <div className={`flex items-center gap-2.5 rounded-t-lg px-5 py-4 ${statut === 'Validé' ? 'bg-success-soft' : 'bg-muted'}`}>
              <IdCard className={`size-6 ${statut === 'Validé' ? 'text-success' : 'text-primary'}`} aria-hidden />
              <h2 className="text-lg font-bold text-foreground">{t(`dossier.${dossierTitre}`)}</h2>
            </div>
            <ul className="flex flex-col px-5">
              <LigneDossier icone={IdCard} libelle={t('dossier.identite')}>
                <BadgePieces etat={etatPieces('identite', piecesDe(profil, 'identite'), statut)} />
              </LigneDossier>
              <LigneDossier icone={GraduationCap} libelle={t('dossier.diplomes')}>
                <BadgePieces etat={etatPieces('diplome', piecesDe(profil, 'diplome'), statut)} pluriel />
              </LigneDossier>
              <LigneDossier icone={FileText} libelle={t('dossier.cv')}>
                <Badge variant={statut === 'Validé' ? 'green' : 'gray'}>
                  {statut === 'Validé' && <Check aria-hidden />}
                  {statut === 'Validé' ? t('dossier.cvAJour') : t('dossier.cvApres')}
                </Badge>
              </LigneDossier>
            </ul>
            <Lien to={ROUTES.monProfil('justificatifs')} className="px-5 py-4 text-center text-sm font-bold">
              {t('dossier.gerer')}
            </Lien>
          </Carte>
          <Carte className="gap-2">
            <div className="flex items-start gap-3">
              <Eye className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <b id="profil-visible" className="text-sm text-foreground">
                  {t('visibiliteCarte.titre')}
                </b>
                <span className="text-sm text-foreground-soft">{visible ? t('visibiliteCarte.texte') : t('visibiliteCarte.texteMasque')}</span>
              </div>
              <Switch checked={visible} onCheckedChange={(v) => void changerVisibilite(v)} aria-labelledby="profil-visible" />
            </div>
            <Lien to={ROUTES.monProfil('confidentialite')} className="self-start pl-8 text-sm font-bold">
              {t('visibiliteCarte.gerer')}
            </Lien>
          </Carte>
        </div>
      </div>

      {formation && (
        <FenetreFormation
          ouverte
          diplome={formation.diplome}
          onFermer={() => setFormation(null)}
          onEnregistrer={(d) => enregistrer({ diplomes: formation.diplome ? (profil?.diplomes ?? []).map((x) => (x.id === d.id ? d : x)) : [...(profil?.diplomes ?? []), d] })}
          onRetirer={(id) => enregistrer({ diplomes: (profil?.diplomes ?? []).filter((x) => x.id !== id) })}
        />
      )}
      {experience && (
        <FenetreExperience
          ouverte
          experience={experience.experience}
          onFermer={() => setExperience(null)}
          onEnregistrer={(x) => enregistrer({ experiences: experience.experience ? (profil?.experiences ?? []).map((y) => (y.id === x.id ? x : y)) : [x, ...(profil?.experiences ?? [])] })}
          onRetirer={(id) => enregistrer({ experiences: (profil?.experiences ?? []).filter((y) => y.id !== id) })}
        />
      )}
    </div>
  )
}

/** Une ligne du parcours : le libellé (Formation, Expérience), ses éléments, puis « Ajouter… ». */
function LigneParcours({ libelle, icone: Icone, ajouter, onAjouter, children }: { libelle: string; icone: typeof Briefcase; ajouter: string; onAjouter: () => void; children?: React.ReactNode[] }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'monProfil' })
  return (
    <div className="flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:gap-4">
      <span className="flex w-36 shrink-0 items-center gap-2 self-start text-sm font-bold text-foreground">
        <Icone className="size-5 text-primary" aria-hidden />
        {libelle}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:border-l sm:border-border sm:pl-4">
        {children?.length ? children : <span className="text-sm text-muted-foreground">{t('aucunElement')}</span>}
        <Button type="button" variant="link" className="h-auto self-start p-0 text-sm" onClick={onAjouter}>
          <Plus aria-hidden />
          {ajouter}
        </Button>
      </div>
    </div>
  )
}

/** Un élément du parcours : son titre, son détail, et le crayon qui le modifie. */
function ElementParcours({ titre, detail, onModifier, libelle }: { titre: string; detail: string; onModifier: () => void; libelle: string }) {
  return (
    <div className="flex items-start gap-2">
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm font-semibold [overflow-wrap:anywhere] text-foreground">{titre}</span>
        {detail && <span className="text-xs [overflow-wrap:anywhere] text-muted-foreground">{detail}</span>}
      </div>
      <Button type="button" variant="ghost" size="icon" className="size-10 shrink-0 text-muted-foreground lg:size-8" onClick={onModifier} aria-label={libelle}>
        <Pencil className="size-4" aria-hidden />
      </Button>
    </div>
  )
}

/** Une préférence : son libellé à gauche, sa valeur à droite (« Non précisé » sans valeur). */
function LignePreference({ libelle, children }: { libelle: string; children?: React.ReactNode }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'monProfil' })
  return (
    <div className="flex flex-col gap-1 border-t border-border py-2.5 sm:flex-row sm:items-center sm:gap-4">
      <dt className="w-44 shrink-0 font-bold text-foreground">{libelle}</dt>
      <dd className="min-w-0 [overflow-wrap:anywhere] text-foreground-soft sm:border-l sm:border-border sm:pl-4">{children || t('nonPrecise')}</dd>
    </div>
  )
}

/** Une pièce du dossier : son icône, son nom, son état. */
function LigneDossier({ icone: Icone, libelle, children }: { icone: typeof IdCard; libelle: string; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 border-b border-border py-3">
      <Icone className="size-5 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0 flex-1 text-sm font-semibold text-foreground">{libelle}</span>
      {children}
    </li>
  )
}
