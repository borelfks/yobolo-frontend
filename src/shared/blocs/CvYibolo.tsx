import { Fragment, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye, FileText, Mail, MapPin, Phone } from 'lucide-react'
import { useNomenclature, useNomsDomaines, useRegions } from '@/data/hooks'
import { FenetrePleinePage } from '@/shared/blocs/FenetrePleinePage'
import { ImageParDefaut } from '@/shared/blocs/ImageParDefaut'
import { Button } from '@/shared/shadcn/button'
import type { Compte, ProfilPro } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'
import { formaterNumero } from '@/shared/utils/telephone'

/** Les catégories de justificatifs, dans l'ordre du dossier. */
const CATEGORIES = ['diplome', 'certificat', 'experience'] as const

/** Une rubrique du CV : un titre souligné, puis son contenu ; rien sans contenu. */
function Rubrique({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      <h3 className="border-b-2 border-primary pb-1 text-sm font-extrabold tracking-[0.04em] text-primary-strong uppercase">{titre}</h3>
      {children}
    </section>
  )
}

/** « 2023-01 » → « janv. 2023 ». */
const mois = (m: string) => formaterDate(new Date(`${m}-01T00:00:00`), 'moisAnnee')

/** Une ligne « libellé : valeur » du CV ; rien sans valeur. */
function Ligne({ libelle, children }: { libelle: string; children?: ReactNode }) {
  if (!children) return null
  return (
    <>
      <dt className="text-muted-foreground">{libelle}</dt>
      <dd className="[overflow-wrap:anywhere] text-foreground">{children}</dd>
    </>
  )
}

/**
 * Le CV YIBOLO (document du client, 2026-12-28) : tiré du profil
 * professionnel, jamais saisi à part, le même pour le candidat (« Aperçu » de
 * Postuler) et pour l'entreprise. Tout ce que le profil recueille : l'identité
 * et les coordonnées, la présentation, le projet professionnel (métiers, types
 * d'opportunités, filière, domaine, expérience, disponibilité), la mobilité, le
 * parcours (formations, expériences), les compétences, les langues, puis les
 * justificatifs fournis (leurs noms ; jamais la pièce d'identité). Une rubrique vide ne s'affiche pas.
 */
export function CvYibolo({ compte, profil }: { compte: Compte; profil: ProfilPro }) {
  const { t } = useTranslation('common', { keyPrefix: 'cvYibolo' })
  const { t: tc } = useTranslation()
  const domaines = useNomsDomaines()(profil.domaines)
  const nomenclature = useNomenclature()
  const filieres = (profil.filieres ?? []).map((id) => nomenclature.find((e) => e.id === id)?.nom).filter(Boolean)
  const photo = profil.photo || compte.avatar
  const email = compte.identifiant.includes('@') ? compte.identifiant : ''
  // Le lieu avec son pays : celui du profil, sinon celui de la région du compte.
  const regions = useRegions()
  const pays = profil.pays ?? regions.find((r) => r.nom === compte.region || r.id === compte.region)?.pays
  const lieu = [profil.ville ?? compte.ville, pays].filter(Boolean).join(', ')
  const mobilite = [profil.mobiliteCemac ? t('cemac') : '', profil.villes.length ? t('villes', { villes: profil.villes.join(', ') }) : ''].filter(Boolean).join(' · ')
  const experiences = [...profil.experiences].sort((a, b) => b.debut.localeCompare(a.debut))
  const formations = [...profil.diplomes].sort((a, b) => b.annee.localeCompare(a.annee))
  return (
    <article className="mx-auto flex w-full max-w-[720px] flex-col gap-5 bg-card p-5 sm:rounded-lg sm:border sm:border-border sm:p-8">
      <header className="flex flex-wrap items-center gap-4">
        {photo ? <img src={photo} alt="" className="size-20 shrink-0 rounded-lg object-cover" /> : <span className="size-20 shrink-0 overflow-hidden rounded-lg">{<ImageParDefaut civilite={compte.civilite} />}</span>}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className="text-titre-sm font-extrabold [overflow-wrap:anywhere] text-foreground">{compte.name}</h2>
          <p className="text-base font-bold [overflow-wrap:anywhere] text-primary">{profil.metiers.join(' · ')}</p>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-foreground-soft">
            {lieu && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4" aria-hidden />
                {lieu}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Phone className="size-4" aria-hidden />
              {formaterNumero(compte.telephone)}
            </span>
            {email && (
              <span className="inline-flex items-center gap-1.5">
                <Mail className="size-4" aria-hidden />
                {email}
              </span>
            )}
          </p>
        </div>
      </header>
      {profil.apropos.trim() && (
        <Rubrique titre={t('presentation')}>
          <p className="text-sm leading-relaxed whitespace-pre-line text-foreground">{profil.apropos}</p>
        </Rubrique>
      )}
      <Rubrique titre={t('projet')}>
        <dl className="grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[180px_minmax(0,1fr)]">
          <Ligne libelle={t('types')}>{profil.contrats.map((c) => tc(`emploi.contrats.${c}`)).join(', ')}</Ligne>
          <Ligne libelle={t('filiere')}>{filieres.join(', ')}</Ligne>
          <Ligne libelle={t('domaine')}>{domaines.join(', ')}</Ligne>
          <Ligne libelle={t('disponibilite')}>{tc(`emploi.disponibilites.${profil.disponibilite}`)}</Ligne>
          <Ligne libelle={t('mobilite')}>{mobilite}</Ligne>
        </dl>
      </Rubrique>
      {experiences.length > 0 && (
        <Rubrique titre={t('experiences')}>
          <ul className="flex flex-col gap-3">
            {experiences.map((x) => (
              <li key={x.id} className="flex flex-col gap-0.5 text-sm">
                <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <b className="[overflow-wrap:anywhere] text-foreground">{x.poste}</b>
                  <span className="text-xs font-semibold text-muted-foreground">{`${mois(x.debut)} – ${x.fin ? mois(x.fin) : t('aujourdhui')}`}</span>
                </span>
                <span className="text-foreground-soft">{[x.entreprise, x.ville].filter(Boolean).join(', ')}</span>
                {x.description && <span className="[overflow-wrap:anywhere] text-foreground">{x.description}</span>}
              </li>
            ))}
          </ul>
        </Rubrique>
      )}
      {(profil.projets ?? []).length > 0 && (
        <Rubrique titre={t('projets')}>
          <ul className="flex flex-col gap-2.5">
            {(profil.projets ?? []).map((x) => (
              <li key={x.id} className="flex flex-col gap-0.5 text-sm">
                <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <b className="[overflow-wrap:anywhere] text-foreground">{x.titre}</b>
                  <span className="text-xs font-semibold text-muted-foreground">{tc(`emploi.typesProjet.${x.type}`)}</span>
                </span>
                {x.description && <span className="[overflow-wrap:anywhere] text-foreground">{x.description}</span>}
              </li>
            ))}
          </ul>
        </Rubrique>
      )}
      {formations.length > 0 && (
        <Rubrique titre={t('formations')}>
          <ul className="flex flex-col gap-2.5">
            {formations.map((d) => (
              <li key={d.id} className="flex flex-col gap-0.5 text-sm">
                <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <b className="[overflow-wrap:anywhere] text-foreground">{d.intitule}</b>
                  <span className="text-xs font-semibold text-muted-foreground">{d.annee}</span>
                </span>
                <span className="text-foreground-soft">{[d.etablissement, d.niveau && tc(`emploi.niveaux.${d.niveau}`)].filter(Boolean).join(' · ')}</span>
              </li>
            ))}
          </ul>
        </Rubrique>
      )}
      {(profil.competences.length > 0 || (profil.outils ?? []).length > 0) && (
        <Rubrique titre={t('competences')}>
          <span className="flex flex-wrap gap-1.5">
            {[...profil.competences, ...(profil.outils ?? []).filter((o) => !profil.competences.includes(o))].map((c) => (
              <span key={c} className="rounded-full bg-primary-tint px-2.5 py-0.5 text-xs font-bold text-primary-strong">
                {c}
              </span>
            ))}
          </span>
        </Rubrique>
      )}
      {profil.langues.length > 0 && (
        <Rubrique titre={t('langues')}>
          <p className="text-sm text-foreground">{profil.langues.map((l) => `${l.langue} (${tc(`emploi.niveauxLangue.${l.niveau}`)})`).join(' · ')}</p>
        </Rubrique>
      )}
      {/* Les justificatifs fournis au dossier, par catégorie (leurs noms : les documents ne sont vus que par YIBOLO). */}
      {(profil.justificatifs ?? []).some((j) => j.categorie !== 'identite') && (
        <Rubrique titre={t('justificatifs')}>
          <dl className="grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[180px_minmax(0,1fr)]">
            {CATEGORIES.map((c) => {
              const pieces = (profil.justificatifs ?? []).filter((j) => j.categorie === c)
              return (
                pieces.length > 0 && (
                  <Fragment key={c}>
                    <dt className="text-muted-foreground">{t(`categories.${c}`)}</dt>
                    <dd className="flex flex-col gap-0.5 text-foreground">
                      {pieces.map((j) => (
                        <span key={j.id} className="inline-flex items-center gap-1.5 [overflow-wrap:anywhere]">
                          <FileText className="size-4 shrink-0 text-primary" aria-hidden />
                          {j.nom}
                        </span>
                      ))}
                    </dd>
                  </Fragment>
                )
              )
            })}
          </dl>
        </Rubrique>
      )}
      <p className="border-t border-border pt-3 text-xs text-muted-foreground">{t('pied')}</p>
    </article>
  )
}

/** « Aperçu » (ou « Voir le CV ») : le CV YIBOLO en pleine page. */
export function BoutonCvYibolo({ compte, profil, libelle, taille = 'md' }: { compte: Compte; profil: ProfilPro; libelle: string; taille?: 'sm' | 'md' }) {
  const { t } = useTranslation('common', { keyPrefix: 'cvYibolo' })
  const [ouvert, setOuvert] = useState(false)
  return (
    <>
      <Button type="button" variant="outline" size={taille} onClick={() => setOuvert(true)}>
        <Eye aria-hidden />
        {libelle}
      </Button>
      <FenetrePleinePage ouverte={ouvert} onOpenChange={setOuvert} titre={t('titre', { nom: compte.name })} description={t('description')} largeur="publication">
        <CvYibolo compte={compte} profil={profil} />
      </FenetrePleinePage>
    </>
  )
}
