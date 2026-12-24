import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Banknote, BriefcaseBusiness, CircleCheck, GraduationCap, Hourglass, UsersRound } from 'lucide-react'
import type { OffreResumee } from '@/data/hooks'
import { Carte, EtablissementDeFormation, Fait, TitreCarte } from '@/shared/blocs/Fiche'
import { useLibellesEmploi } from '@/shared/hooks/useLibellesEmploi'
import { Badge } from '@/shared/shadcn/badge'
import { formaterDate } from '@/shared/utils/dates'
import { cvFacultatif, estApprentissage, joursRestants, piecesDemandees, TON_ETAT_OFFRE, type PieceDemandee } from '@/shared/utils/emploi'
import { num } from '@/shared/utils/format'
import { Lien } from '@/shared/ui/Lien'

/*
 * L'affichage d'une offre d'emploi, commun au site (page de l'offre) et à
 * l'administration (« Voir l'offre ») : un seul code, pour que l'équipe
 * YIBOLO la lise exactement comme les candidats. Textes : `candidat`.
 */

/**
 * La date limite d'une offre, dite clairement : « Date limite : 16 déc. 2026 » ;
 * quand elle approche, les jours qui restent (« … · plus que 3 jours »,
 * « Date limite : aujourd’hui ») ; « Fermée ».
 */
export function LimiteOffre({ offre: o }: { offre: OffreResumee }) {
  const { t } = useTranslation('candidat')
  const [aujourdhui] = useState(() => new Date())
  const date = formaterDate(o.dateLimite, 'moyenne')
  if (o.etat === 'fermee') return <>{t('vignette.fermee')}</>
  if (o.etat !== 'bientot') return <>{t('vignette.limite', { date })}</>
  const jours = joursRestants(o, aujourdhui)
  return <>{jours <= 0 ? t('vignette.aujourdhui') : t('vignette.bientot', { date, count: jours })}</>
}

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
 * Les détails : lieu, mode, postes ; description ; missions ; avantages ; pièces demandées. Un apprentissage : lieu, places et
 * début ; ce qu'on apprend, ce qu'on obtient à la fin, le matériel à apporter.
 */
export function DetailsOffre({ offre: o }: { offre: OffreResumee }) {
  const { t } = useTranslation('candidat')
  const { t: tc } = useTranslation()
  const { lieu } = useLibellesEmploi()
  const apprenti = estApprentissage(o)
  // Les avantages se saisissent dans l'offre seulement (plus dans le profil de l'entreprise, 2026-12-15).
  const avantages = o.avantages ?? []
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

/** Le profil recherché : niveau, expérience (âge minimum pour un apprentissage), langues ; filières ; compétences ; diplômes / certifications souhaités ; permis. */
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
      {o.filieresNoms.length > 0 && (
        <>
          <TitreCarte niveau={3}>{t('offre.filieres')}</TitreCarte>
          <Etiquettes elements={o.filieresNoms} />
        </>
      )}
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

/**
 * L'en-tête d'une offre : la bannière de l'entreprise, son logo et son nom,
 * le poste, le contrat, le mode, la date limite et les faits ; `children` :
 * ce qui suit selon qui lit (encadrés, « Postuler maintenant »…).
 */
export function EnTeteOffre({ offre: o, lienEntreprise, children }: { offre: OffreResumee; /** Sur le site : la page de l'entreprise, ouverte par son logo et son nom. */ lienEntreprise?: string; children?: ReactNode }) {
  const { t: tc } = useTranslation()
  const { lieu } = useLibellesEmploi()
  const infos = [o.domainesNoms.join(', '), lieu(o.entreprise)].filter(Boolean).join(' · ')
  return (
    <section className="flex flex-col gap-3 overflow-hidden border-y border-border bg-card px-5 pt-[18px] pb-5 sm:rounded-lg sm:border">
      {o.entreprise.banniere && <img src={o.entreprise.banniere} alt="" className="-mx-5 -mt-[18px] mb-1 block h-28 w-[calc(100%+2.5rem)] max-w-none object-cover sm:h-40" />}
      {lienEntreprise ? (
        <Lien to={lienEntreprise} className="self-start no-underline hover:[&_b]:text-primary hover:[&_b]:underline">
          <EtablissementDeFormation e={o.entreprise} infos={infos} entreprise />
        </Lien>
      ) : (
        <EtablissementDeFormation e={o.entreprise} infos={infos} entreprise />
      )}
      <h1 className="text-2xl leading-[1.2] font-extrabold tracking-[-0.01em] text-foreground sm:text-titre">{o.titre}</h1>
      <div className="flex flex-wrap gap-1.5">
        <Badge variant="blue">{tc(`emploi.contrats.${o.contrat}`)}</Badge>
        <Badge variant="gray">{tc(`emploi.modes.${o.mode}`)}</Badge>
        <Badge variant={TON_ETAT_OFFRE[o.etat]}>
          <LimiteOffre offre={o} />
        </Badge>
      </div>
      <FaitsOffre offre={o} />
      {children}
    </section>
  )
}

/** Le corps d'une offre : les détails, puis « Profil recherché ». */
export function CorpsOffre({ offre: o }: { offre: OffreResumee }) {
  const { t } = useTranslation('candidat')
  return (
    <Carte className="gap-3.5 p-5">
      <DetailsOffre offre={o} />
      <h2 className="border-t border-border pt-4 text-lg font-extrabold text-foreground">{t('offre.profilRecherche')}</h2>
      <ProfilOffre offre={o} />
    </Carte>
  )
}
