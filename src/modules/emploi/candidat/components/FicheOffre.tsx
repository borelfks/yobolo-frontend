import { useTranslation } from 'react-i18next'
import { Banknote, BriefcaseBusiness, CircleCheck, GraduationCap, Hourglass, UsersRound } from 'lucide-react'
import type { OffreResumee } from '@/data/hooks'
import { Carte, TitreCarte } from '@/modules/ecole/etablissements/components/Bases'
import { Fait } from '@/modules/ecole/etablissements/components/formation/Formation'
import { useLibellesEmploi } from '@/shared/hooks/useLibellesEmploi'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { ProfilPro } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { formaterDate } from '@/shared/utils/dates'
import { correspondance, cvFacultatif, estApprentissage, piecesDemandees, type PieceDemandee } from '@/shared/utils/emploi'
import { num } from '@/shared/utils/format'
import { ROUTES } from '@/shared/utils/routes'

/** Une liste à coches vertes (missions, avantages, diplômes souhaités), comme les objectifs d'une formation. */
function ListeCoches({ elements }: { elements: string[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {elements.map((o, i) => (
        <li key={i} className="flex min-w-0 gap-2.5 text-sm [overflow-wrap:anywhere] text-foreground-soft">
          <CircleCheck className="mt-0.5 size-[18px] shrink-0 fill-success text-card" aria-hidden />
          <span className="min-w-0">{o}</span>
        </li>
      ))}
    </ul>
  )
}

/** Des étiquettes grises (pièces, compétences, permis), comme les débouchés d'une formation. */
function Etiquettes({ elements }: { elements: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {elements.map((m, i) => (
        <Badge key={i} variant="gray" className="h-auto min-h-[30px] max-w-full rounded-sm px-3 py-1 text-meta whitespace-normal [overflow-wrap:anywhere]">
          {m}
        </Badge>
      ))}
    </div>
  )
}

/**
 * Les faits de l'en-tête d'une offre : Contrat, Niveau requis, Expérience
 * (places, pour un apprentissage), Salaire s'il est saisi ; pour un
 * apprentissage, son coût (ou « Gratuit »).
 */
export function FaitsOffre({ offre: o }: { offre: OffreResumee }) {
  const { t } = useTranslation('candidat')
  const { t: tc } = useTranslation()
  const { contrat, argent } = useLibellesEmploi()
  const apprenti = estApprentissage(o)
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2">
      <Fait icone={<BriefcaseBusiness />} libelle={t('offre.faits.contrat')} valeur={contrat(o)} />
      <Fait icone={<GraduationCap />} libelle={t('offre.faits.niveau')} valeur={tc(`emploi.niveaux.${o.niveau}`)} />
      {apprenti ? <Fait icone={<UsersRound />} libelle={t('offre.faits.places')} valeur={num(o.postes)} /> : <Fait icone={<Hourglass />} libelle={t('offre.faits.experience')} valeur={tc(`emploi.experiences.${o.experience}`)} />}
      {argent(o).map((m) => (
        <Fait key={m.genre} icone={<Banknote />} libelle={m.genre === 'salaire' ? t('offre.faits.salaire') : t('offre.faits.cout')} valeur={m.libelle} />
      ))}
    </div>
  )
}

/**
 * Les détails : lieu, mode, postes ; description ; missions ; avantages (ceux
 * de l'entreprise) ; pièces demandées. Un apprentissage : lieu, places et
 * début ; ce qu'on apprend, ce qu'on obtient à la fin, le matériel à apporter.
 */
export function DetailsOffre({ offre: o }: { offre: OffreResumee }) {
  const { t } = useTranslation('candidat')
  const { t: tc } = useTranslation()
  const { lieu } = useLibellesEmploi()
  const apprenti = estApprentissage(o)
  // Les avantages de l'offre ; une offre qui n'en a pas reprend ceux de l'entreprise.
  const avantages = o.avantages ?? o.entreprise.avantages ?? []
  const materiel = o.materiel ?? []
  const nomPiece = (p: PieceDemandee) => (p === 'cv' && cvFacultatif(o) ? t('offre.cvFacultatif') : t(`offre.piecesNoms.${p}`))
  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Fait libelle={apprenti ? t('offre.faits.lieuApprentissage') : t('offre.faits.lieu')} valeur={lieu(o)} />
        <Fait libelle={t('offre.faits.mode')} valeur={tc(`emploi.modes.${o.mode}`)} />
        {/* Les places d'un apprentissage sont déjà dans l'en-tête. */}
        {!apprenti && <Fait libelle={t('offre.faits.postes')} valeur={num(o.postes)} />}
        {o.dateDebut && <Fait libelle={t('offre.faits.debut')} valeur={formaterDate(o.dateDebut, 'longue')} />}
      </div>
      <TitreCarte>{apprenti ? t('offre.descriptionApprentissage') : t('offre.description')}</TitreCarte>
      <p className="text-ui leading-[1.7] [overflow-wrap:anywhere] whitespace-pre-line text-foreground-soft">{o.description}</p>
      {o.missions.length > 0 && (
        <>
          <TitreCarte niveau={3}>{apprenti ? t('offre.apprendre') : t('offre.missions')}</TitreCarte>
          <ListeCoches elements={o.missions} />
        </>
      )}
      {o.certification && (
        <>
          <TitreCarte niveau={3}>{t('offre.certification')}</TitreCarte>
          <ListeCoches elements={[o.certification]} />
        </>
      )}
      {materiel.length > 0 && (
        <>
          <TitreCarte niveau={3}>{t('offre.materiel')}</TitreCarte>
          <ListeCoches elements={materiel} />
        </>
      )}
      {avantages.length > 0 && (
        <>
          <TitreCarte niveau={3}>{t('offre.avantages')}</TitreCarte>
          <ListeCoches elements={avantages} />
        </>
      )}
      <TitreCarte niveau={3}>{t('offre.pieces')}</TitreCarte>
      <Etiquettes elements={piecesDemandees(o).map(nomPiece)} />
    </>
  )
}

/** Le profil recherché : niveau, expérience (âge minimum pour un apprentissage), langues ; compétences ; diplômes / certifications souhaités ; permis. */
export function ProfilOffre({ offre: o }: { offre: OffreResumee }) {
  const { t } = useTranslation('candidat')
  const { t: tc } = useTranslation()
  const langues = o.langues ?? []
  const diplomes = o.diplomesSouhaites ?? []
  const permis = o.permis ?? []
  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Fait libelle={t('offre.faits.niveauEtudes')} valeur={tc(`emploi.niveaux.${o.niveau}`)} />
        {estApprentissage(o) ? o.ageMin && <Fait libelle={t('offre.faits.ageMin')} valeur={t('offre.ans', { count: o.ageMin })} /> : <Fait libelle={t('offre.faits.experience')} valeur={tc(`emploi.experiences.${o.experience}`)} />}
        <Fait libelle={t('offre.faits.langues')} valeur={langues.length ? langues.join(', ') : t('offre.aucuneLangue')} />
      </div>
      <TitreCarte>{t('offre.competences')}</TitreCarte>
      {o.competences.length ? <Etiquettes elements={o.competences} /> : <p className="text-sm text-muted-foreground">{t('offre.aucuneCompetence')}</p>}
      {diplomes.length > 0 && (
        <>
          <TitreCarte niveau={3}>{t('offre.diplomes')}</TitreCarte>
          <ListeCoches elements={diplomes} />
        </>
      )}
      <TitreCarte niveau={3}>{t('offre.permis')}</TitreCarte>
      <Etiquettes elements={permis.length ? permis.map((c) => t('offre.permisCode', { code: c })) : [t('offre.nonDemande')]} />
    </>
  )
}

/** Une ligne « clé : valeur » de la colonne de droite ; `ok` : la valeur en vert avec une coche, `ok === false` : en ambre. */
function LigneAside({ cle, valeur, ok }: { cle: string; valeur: string; ok?: boolean }) {
  return (
    <div className="flex justify-between gap-3 text-sm text-muted-foreground">
      {cle} <b className={cn('text-right', ok === undefined ? 'text-foreground' : ok ? 'text-success' : 'text-warning-strong')}>{ok ? `✓ ${valeur}` : valeur}</b>
    </div>
  )
}

/** La carte « Votre profil et cette offre » : calculée avec le profil professionnel de la personne. */
function Correspondance({ offre: o, profil }: { offre: OffreResumee; profil?: ProfilPro }) {
  const { t } = useTranslation('candidat')
  const { t: tc } = useTranslation()
  if (!profil?.niveau || !profil.experience)
    return (
      <Carte className="p-4">
        <TitreCarte className="text-base">{t('offre.correspondance.titre')}</TitreCarte>
        <p className="text-sm text-muted-foreground">{t('offre.correspondance.sansProfil')}</p>
        <Button asChild variant="secondary" size="md">
          <Lien to={ROUTES.profilPro()}>{t('offre.correspondance.remplir')}</Lien>
        </Button>
      </Carte>
    )
  const c = correspondance(o, profil)
  const villes = o.mode === 'teletravail' ? t('offre.correspondance.teletravail') : o.ville
  return (
    <Carte className="p-4">
      <TitreCarte className="text-base">{t('offre.correspondance.titre')}</TitreCarte>
      <LigneAside cle={t('offre.correspondance.poste')} valeur={c.poste ?? t('offre.correspondance.autrePoste')} ok={!!c.poste} />
      <LigneAside cle={t('offre.correspondance.domaine')} valeur={o.domainesNoms.join(', ')} ok={c.domaine} />
      <LigneAside cle={t('offre.correspondance.niveau')} valeur={tc(`emploi.niveaux.${profil.niveau}`)} ok={c.niveau} />
      {!estApprentissage(o) && <LigneAside cle={t('offre.correspondance.experience')} valeur={tc(`emploi.experiences.${profil.experience}`)} ok={c.experience} />}
      <LigneAside cle={t('offre.correspondance.ville')} valeur={villes} ok={c.ville} />
      <LigneAside cle={t('offre.correspondance.diplomes')} valeur={profil.diplomes.length ? t('offre.correspondance.dansProfil', { count: profil.diplomes.length }) : t('offre.correspondance.aucun')} ok={profil.diplomes.length > 0} />
      {c.competences.total > 0 && <LigneAside cle={t('offre.correspondance.competences')} valeur={t('offre.correspondance.sur', { n: c.competences.trouvees, total: c.competences.total })} ok={c.competences.manquantes.length === 0} />}
      <p className="text-xs text-muted-foreground">{c.competences.manquantes.length ? t('offre.correspondance.manque', { liste: c.competences.manquantes.join(', ') }) : t('offre.correspondance.calcule')}</p>
    </Carte>
  )
}

/**
 * La colonne de droite d'une offre : dates et « Postuler maintenant » (ou
 * « Candidature envoyée ✓ »), la correspondance avec le profil professionnel,
 * l'entreprise, ses autres offres.
 */
export function AsideOffre({ offre: o, profil, autres, envoyee, ouverte, candidat, correspondance, onPostuler }: { offre: OffreResumee; profil?: ProfilPro; autres: OffreResumee[]; envoyee: boolean; ouverte: boolean; candidat: boolean; correspondance: boolean; onPostuler: () => void }) {
  const { t } = useTranslation('candidat')
  const { t: tc } = useTranslation()
  return (
    <>
      <Carte className="p-4">
        <LigneAside cle={t('offre.publiee')} valeur={formaterDate(o.le, 'moyenne')} />
        <LigneAside cle={t('offre.limite')} valeur={formaterDate(o.dateLimite, 'moyenne')} />
        {envoyee ? (
          <Button variant="outline" size="md" disabled>
            {t('offre.envoyee.bouton')}
          </Button>
        ) : (
          candidat &&
          ouverte && (
            <Button size="md" className="max-lg:hidden" onClick={onPostuler}>
              {t('offre.postuler')}
            </Button>
          )
        )}
      </Carte>
      {correspondance && <Correspondance offre={o} profil={profil} />}
      <Carte className="p-4">
        <TitreCarte className="text-base">{t('offre.entreprise.titre')}</TitreCarte>
        <span className="flex flex-col gap-0.5">
          <b className="text-sm leading-[1.3] text-foreground">{o.entreprise.nom}</b>
          <span className="text-xs text-muted-foreground">{t('offre.entreprise.infos', { domaine: o.domainesEntreprise.join(', '), taille: tc(`emploi.tailles.${o.entreprise.taille}`), ville: o.entreprise.ville })}</span>
        </span>
        {o.entreprise.presentation && <p className="text-sm text-muted-foreground">{o.entreprise.presentation}</p>}
      </Carte>
      {autres.length > 0 && (
        <Carte className="gap-0 p-4">
          <TitreCarte className="pb-1.5 text-base">{t('offre.autres')}</TitreCarte>
          {autres.map((a) => (
            <Lien key={a.id} to={ROUTES.offre(a.id)} className="group flex items-center gap-3 border-t border-border py-2.5 text-foreground no-underline first-of-type:border-t">
              <Badge variant="blue">{tc(`emploi.contrats.${a.contrat}`)}</Badge>
              <b className="flex-1 text-sm group-hover:text-primary group-hover:underline">{a.titre}</b>
            </Lien>
          ))}
        </Carte>
      )}
    </>
  )
}
