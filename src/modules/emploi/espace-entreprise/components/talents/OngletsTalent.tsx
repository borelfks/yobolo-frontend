import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { differenceInYears } from 'date-fns'
import { BadgeCheck, BriefcaseBusiness, FileText, GraduationCap, Phone, HandHeart, Lightbulb } from 'lucide-react'
import { LogoMarque } from '@/shared/blocs/LogoMarque'
import { useCollection } from '@/data'
import { useAvisTalent, useRepartitionTalent, type Talent } from '@/data/hooks'
import { ActionsAvis, FenetreSignalement } from '@/modules/ecole/avis/components/ActionsAvis'
import { ArticleAvis, AucunAvis, EnteteListeAvis, ResumeAvis } from '@/modules/ecole/avis/components/BlocsAvis'
import { ModaleAvis } from '@/modules/ecole/avis/components/ModaleAvis'
import { quandAvis } from '@/modules/ecole/avis/avisDates'
import { CartePro } from '@/shared/blocs/BlocsPro'
import { Pastille, Rangee } from '@/shared/blocs/Rangees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { ExperiencePro } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { tailleFichier } from '@/shared/utils/fichiers'
import { useLibellesEmploi } from '@/shared/hooks/useLibellesEmploi'
import { lienTelephone, lienWhatsApp } from '@/shared/utils/liens'
import { ROUTES } from '@/shared/utils/routes'
import { postesRecherches, projetsDe } from '@/shared/utils/emploi'
import { BoutonVoirFichier } from '@/shared/blocs/ApercuFichier'

/** Une ligne « intitulé : valeur » d'une carte de la fiche. */
function Ligne({ cle, children }: { cle: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 border-t border-border py-2.5 first:border-t-0 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-3">
      <dt className="text-meta font-semibold text-muted-foreground">{cle}</dt>
      <dd className="min-w-0 text-sm text-foreground">{children}</dd>
    </div>
  )
}

/** Les étiquettes grises (compétences, langues). */
function Etiquettes({ elements }: { elements: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {elements.map((m) => (
        <Badge key={m} variant="gray" className="h-auto min-h-[30px] rounded-sm px-3 py-1 text-meta whitespace-normal">
          {m}
        </Badge>
      ))}
    </div>
  )
}

/** La période d'une expérience : « janv. 2023 – aujourd’hui ». */
function usePeriode() {
  const { t } = useTranslation('entreprise', { keyPrefix: 'talents.fiche' })
  return (x: ExperiencePro) => t('periode', { debut: formaterDate(`${x.debut}-01`, 'moisAnnee'), fin: x.fin ? formaterDate(`${x.fin}-01`, 'moisAnnee') : t('aujourdhui') })
}

/**
 * Onglet « Aperçu » de la fiche d'un talent : présentation, informations clés,
 * ce qu'il recherche (le salaire seulement s'il le montre), informations
 * personnelles (âge et nationalité seulement s'il les montre), compétences et
 * langues, CV.
 */
export function ApercuTalent({ talent, domaines }: { talent: Talent; domaines: string[] }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'talents.fiche' })
  const { t: tc } = useTranslation()
  const { salaire } = useLibellesEmploi()
  const { profil: p, compte: c } = talent
  const cv = useCollection('fichiers').find((f) => f.id === p.cvFichierId)
  const dernier = [...p.experiences].sort((a, b) => b.debut.localeCompare(a.debut))[0]
  const prenom = c.prenom ?? c.name.split(' ')[0] ?? c.name
  // Le jour de référence de l'âge, lu une fois à l'ouverture.
  const [aujourdhui] = useState(() => new Date())
  return (
    <>
      {p.apropos && (
        <CartePro titre={t('presentation')}>
          <p className="text-ui leading-[1.7] whitespace-pre-line text-foreground-soft">{p.apropos}</p>
        </CartePro>
      )}
      <CartePro titre={t('cles')}>
        <dl>
          <Ligne cle={t('postes')}>{postesRecherches(p) || '—'}</Ligne>
          <Ligne cle={t('domaine')}>{domaines.join(', ') || '—'}</Ligne>
          {p.specialites.length > 0 && <Ligne cle={t('specialite')}>{p.specialites.join(', ')}</Ligne>}
          {p.niveau && <Ligne cle={t('niveau')}>{tc(`emploi.niveaux.${p.niveau}`)}</Ligne>}
          {dernier && <Ligne cle={t('dernierPoste')}>{dernier.poste}</Ligne>}
        </dl>
      </CartePro>
      <CartePro titre={t('recherche', { prenom })}>
        <dl>
          <Ligne cle={t('contrats')}>{p.contrats.map((x) => tc(`emploi.contrats.${x}`)).join(', ')}</Ligne>
          <Ligne cle={t('disponibilite')}>{tc(`emploi.disponibilites.${p.disponibilite}`)}</Ligne>
          <Ligne cle={t('villes')}>{p.villes.join(', ')}</Ligne>
          {p.modes.length > 0 && <Ligne cle={t('modes')}>{p.modes.map((m) => tc(`emploi.modes.${m}`)).join(', ')}</Ligne>}
          {p.visibilite.salaire && (p.salaireMin || p.salaireMax) && <Ligne cle={t('salaire')}>{salaire(p.salaireMin, p.salaireMax)}</Ligne>}
        </dl>
      </CartePro>
      <CartePro titre={t('perso')}>
        <dl>
          {p.visibilite.ageNationalite && c.naissance && <Ligne cle={t('age')}>{t('ans', { n: differenceInYears(aujourdhui, new Date(c.naissance)) })}</Ligne>}
          {p.visibilite.ageNationalite && c.nationalite && <Ligne cle={t('nationalite')}>{c.nationalite}</Ligne>}
          <Ligne cle={t('residence')}>{[c.ville, c.quartier].filter(Boolean).join(', ') || '—'}</Ligne>
          <Ligne cle={t('permis')}>{p.permis.length ? p.permis.join(', ') : t('aucun')}</Ligne>
          {c.inscritLe && <Ligne cle={t('depuis')}>{formaterDate(c.inscritLe, 'moisAnnee')}</Ligne>}
        </dl>
      </CartePro>
      <CartePro titre={t('competencesLangues')}>
        {p.competences.length > 0 && <Etiquettes elements={p.competences} />}
        {(p.outils?.length ?? 0) > 0 && (
          <>
            <b className="text-sm text-foreground">{t('outils')}</b>
            <Etiquettes elements={p.outils!} />
          </>
        )}
        {p.langues.length > 0 && <Etiquettes elements={p.langues.map((l) => `${l.langue} · ${tc(`emploi.niveauxLangue.${l.niveau}`)}`)} />}
      </CartePro>
      {cv && (
        <CartePro titre={t('cvTitre')}>
          <Rangee
            debut={<Pastille icone={FileText} ton="bleu" carree />}
            titre={cv.nom}
            detail={t('cvInfos', { taille: tailleFichier(cv.taille) })}
            fin={
              <BoutonVoirFichier fichier={cv} />
            }
          />
        </CartePro>
      )}
    </>
  )
}

/** Onglet « Parcours » : expériences, diplômes / certifications (le nom seulement, jamais le document), langues. */
export function ParcoursTalent({ talent }: { talent: Talent }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'talents.fiche' })
  const { t: tc } = useTranslation()
  const periode = usePeriode()
  const { profil: p } = talent
  const experiences = [...p.experiences].sort((a, b) => b.debut.localeCompare(a.debut))
  return (
    <>
      <CartePro titre={t('experiences')}>
        {experiences.length === 0 && <p className="text-sm text-muted-foreground">{t('aucuneExperience')}</p>}
        <div>
          {experiences.map((x) => (
            <Rangee
              key={x.id}
              className="items-start"
              debut={<Pastille icone={BriefcaseBusiness} ton="bleu" carree />}
              titre={x.poste}
              detail={
                <>
                  {[x.entreprise, periode(x)].join(' · ')}
                  {x.description && <span className="mt-1 block text-sm font-normal text-foreground">{x.description}</span>}
                </>
              }
            />
          ))}
        </div>
      </CartePro>
      {(['experience', 'projet'] as const).map(
        (genre) =>
          projetsDe(p, genre).length > 0 && (
            <CartePro key={genre} titre={t(genre === 'projet' ? 'projets' : 'experiencesPratiques')}>
              <div>
                {projetsDe(p, genre).map((x) => (
                  <Rangee key={x.id} className="items-start" debut={<Pastille icone={genre === 'projet' ? Lightbulb : HandHeart} ton="bleu" carree />} titre={x.titre} detail={x.description} />
                ))}
              </div>
            </CartePro>
          ),
      )}
      <CartePro titre={t('diplomes')} description={t('diplomesAide')}>
        {p.diplomes.length === 0 && <p className="text-sm text-muted-foreground">{t('aucunDiplome')}</p>}
        <div>
          {p.diplomes.map((d) => (
            <Rangee key={d.id} debut={<Pastille icone={d.type === 'diplome' ? GraduationCap : BadgeCheck} ton="bleu" carree />} titre={d.intitule} detail={`${d.etablissement} · ${d.annee}`} />
          ))}
        </div>
      </CartePro>
      {p.langues.length > 0 && (
        <CartePro titre={t('langues')}>
          <ul className="flex flex-col gap-1.5 text-sm">
            {p.langues.map((l) => (
              <li key={l.langue}>
                <b>{l.langue}</b> · {tc(`emploi.niveauxLangue.${l.niveau}`).toLowerCase()}
              </li>
            ))}
          </ul>
        </CartePro>
      )}
    </>
  )
}

/** Onglet « Avis » : note globale et répartition, « Donner mon avis », avis des entreprises (Utile, Partager, Signaler). */
export function AvisTalent({ talent, entrepriseId }: { talent: Talent; entrepriseId?: string }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'talents.fiche' })
  const avis = useAvisTalent(talent.compte.id)
  const repartition = useRepartitionTalent(talent.compte.id)
  const [donner, setDonner] = useState(false)
  const [aSignaler, setASignaler] = useState<string | null>(null)
  const [signales, setSignales] = useState<string[]>([])
  return (
    <CartePro>
      {avis.length ? (
        <>
          <ResumeAvis note={talent.note} nombre={t('avisNombre', { count: avis.length })} repartition={repartition} onDonner={entrepriseId ? () => setDonner(true) : undefined} />
          <EnteteListeAvis titre={t('avisTitre', { n: avis.length })} tri={null} />
          {avis.map((a) => (
            <ArticleAvis
              key={a.id}
              avatar={a.avatar}
              nom={a.nom}
              meta={quandAvis(a.le)}
              note={a.note}
              texte={a.texte}
              actions={<ActionsAvis avisId={a.id} table="avisTalents" utile={a.utile} signale={signales.includes(a.id)} onSignaler={() => setASignaler(a.id)} />}
            />
          ))}
        </>
      ) : (
        <AucunAvis texte={t('aucunAvis')} onDonner={entrepriseId ? () => setDonner(true) : undefined} />
      )}
      <ModaleAvis genre="talent" id={talent.compte.id} nom={talent.compte.name} entrepriseId={entrepriseId} open={donner} onClose={() => setDonner(false)} />
      <FenetreSignalement avisId={aSignaler} cible="talent" onClose={() => setASignaler(null)} onSignale={(id) => setSignales((s) => [...s, id])} />
    </CartePro>
  )
}

/**
 * La colonne de droite : « Contacter le talent » (téléphone, e-mail, résidence,
 * Appeler, WhatsApp s'il l'accepte), visible seulement par une entreprise
 * validée ; puis d'autres talents du même domaine.
 */
export function AsideTalent({ talent, domaine, autres, total, valide }: { talent: Talent; domaine: string; autres: Talent[]; total: number; valide: boolean }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'talents.fiche' })
  const { profil: p, compte: c } = talent
  const email = c.identifiant.includes('@') ? c.identifiant : ''
  return (
    <>
      <CartePro titre={t('contact')} serree>
        <div id="contact" className="flex scroll-mt-24 flex-col gap-1.5 text-sm">
          {valide && p.visibilite.coordonnees === false ? (
            // Le talent a masqué ses coordonnées (Profil professionnel › Visibilité, 2026-12-29).
            <span className="text-muted-foreground">{t('coordonneesMasquees')}</span>
          ) : valide ? (
            <>
              <span className="font-semibold">{c.telephone}</span>
              {email && <span className="[overflow-wrap:anywhere]">{email}</span>}
              {c.ville && <span className="text-muted-foreground">{[c.ville, c.quartier].filter(Boolean).join(', ')}</span>}
              <span className="mt-1.5 flex flex-wrap gap-2">
                <Button asChild size="md">
                  <a href={lienTelephone(c.telephone)}>
                    <Phone aria-hidden />
                    {t('appeler')}
                  </a>
                </Button>
                {p.visibilite.whatsapp && c.whatsapp && (
                  <Button asChild variant="outline" size="md">
                    <a href={lienWhatsApp(c.telephone)} target="_blank" rel="noreferrer">
                      <LogoMarque marque="whatsapp" />
                      {t('whatsapp')}
                    </a>
                  </Button>
                )}
              </span>
              <span className="text-xs text-muted-foreground">{t('contactAide')}</span>
            </>
          ) : (
            <span className="text-muted-foreground">{t('contactBloque')}</span>
          )}
        </div>
      </CartePro>
      {autres.length > 0 && (
        <CartePro titre={t('autres', { domaine: domaine.toLowerCase() })} serree className="gap-0">
          {autres.map((x) => (
            <Lien key={x.compte.id} to={ROUTES.entreprise.talent(x.compte.id)} className="group flex flex-col gap-0.5 border-t border-border py-2.5 text-foreground no-underline">
              <b className="text-sm group-hover:text-primary group-hover:underline">{x.compte.name}</b>
              <span className="text-meta text-muted-foreground">{[postesRecherches(x.profil), x.compte.ville].filter(Boolean).join(' · ')}</span>
            </Lien>
          ))}
          <Lien to={ROUTES.entreprise.talents} className="border-t border-border pt-2.5 text-sm font-bold">
            {t('tousLesTalents', { count: total })}
          </Lien>
        </CartePro>
      )}
    </>
  )
}
