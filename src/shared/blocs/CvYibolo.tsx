import { Fragment, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye, FileText, Mail, MapPin, Phone } from 'lucide-react'
import { useNomenclature, useNomsDomaines, useRegions } from '@/data/hooks'
import { FenetrePleinePage } from '@/shared/blocs/FenetrePleinePage'
import { ImageParDefaut } from '@/shared/blocs/ImageParDefaut'
import { Button } from '@/shared/shadcn/button'
import type { CategorieJustificatif, Compte, ProfilPro } from '@/shared/types'
import { formaterNumero } from '@/shared/utils/telephone'

/** Les catégories de justificatifs, dans l'ordre du dossier. */
const CATEGORIES: CategorieJustificatif[] = ['diplome', 'certificat', 'experience']

/** Une rubrique du CV : un titre souligné, puis son contenu ; rien sans contenu. */
function Rubrique({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      <h3 className="border-b-2 border-primary pb-1 text-sm font-extrabold tracking-[0.04em] text-primary-strong uppercase">{titre}</h3>
      {children}
    </section>
  )
}

/**
 * Le CV YIBOLO (document du client, 2026-12-28) : tiré du profil
 * professionnel vérifié, jamais saisi à part. Seulement ce que le dossier du
 * candidat recueille (« les infos qu'on a, pas celles d'avant ») : l'identité
 * et les coordonnées, le projet professionnel, les justificatifs fournis. Le
 * même pour le candidat et pour l'entreprise.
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
      <Rubrique titre={t('projet')}>
        <dl className="grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-[180px_minmax(0,1fr)]">
          {filieres.length > 0 && (
            <>
              <dt className="text-muted-foreground">{t('filiere')}</dt>
              <dd className="text-foreground">{filieres.join(', ')}</dd>
            </>
          )}
          {domaines.length > 0 && (
            <>
              <dt className="text-muted-foreground">{t('domaine')}</dt>
              <dd className="text-foreground">{domaines.join(', ')}</dd>
            </>
          )}
          {profil.experience && (
            <>
              <dt className="text-muted-foreground">{t('experience')}</dt>
              <dd className="text-foreground">{tc(`emploi.experiences.${profil.experience}`)}</dd>
            </>
          )}
          <dt className="text-muted-foreground">{t('disponibilite')}</dt>
          <dd className="text-foreground">{tc(`emploi.disponibilites.${profil.disponibilite}`)}</dd>
        </dl>
      </Rubrique>
      {/* Les justificatifs fournis au dossier, par catégorie (leurs noms : les documents ne sont vus que par YIBOLO). */}
      {(profil.justificatifs ?? []).length > 0 && (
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
