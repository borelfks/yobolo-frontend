import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Award, BadgeCheck, Layers, Banknote, BriefcaseBusiness, Building2, CalendarClock, CalendarDays, CircleCheck, Clock, FileText, ListChecks, MapPin, Package, Paperclip, Target, UserRound, UsersRound } from 'lucide-react'
import type { OffreResumee } from '@/data/hooks'
import { LogoEcole } from '@/shared/blocs/Fiche'
import { RubriquesPliables, type Rubrique } from '@/shared/blocs/RubriquesPliables'
import { useLibellesEmploi } from '@/shared/hooks/useLibellesEmploi'
import { Badge } from '@/shared/shadcn/badge'
import { formaterDate } from '@/shared/utils/dates'
import { cvFacultatif, estApprentissage, joursRestants, piecesDemandees, type PieceDemandee } from '@/shared/utils/emploi'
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

/** Une liste à coches vertes (missions, matériel), comme les objectifs d'une formation. */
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

/** Une ligne du profil recherché : « Niveau d’études : Licence (Bac + 3) », avec une coche verte. */
function LigneProfil({ libelle, children }: { libelle: string; children: ReactNode }) {
  return (
    <li className="flex min-w-0 gap-2.5 text-sm [overflow-wrap:anywhere] text-foreground-soft">
      <CircleCheck className="mt-0.5 size-[18px] shrink-0 fill-success text-card" aria-hidden />
      <span className="min-w-0">
        <b className="font-semibold text-foreground">{libelle} :</b> {children}
      </span>
    </li>
  )
}

/** Un fait des conditions de l'offre, sur une ligne : l'icône, le libellé en gras, la valeur. */
function Condition({ icone, libelle, children }: { icone: ReactNode; libelle: string; children: ReactNode }) {
  return (
    <li className="flex min-w-0 items-center gap-1.5 text-sm text-foreground-soft [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground">
      {icone}
      <span className="min-w-0 [overflow-wrap:anywhere]">
        <b className="font-semibold text-foreground">{libelle} :</b> {children}
      </span>
    </li>
  )
}

/**
 * L'en-tête d'une offre, comme l'image du client (2026-12-24) : le poste en
 * titre ; dessous, le logo de l'entreprise dans un carré et un trait, son nom
 * avec sa coche (validée par YIBOLO), le lieu, le type d'offre, le mode de
 * travail, les postes (places) et la date de publication, les domaines du
 * poste en étiquettes ; `children` : ce qui suit selon qui lit (encadrés).
 */
export function EnTeteOffre({ offre: o, lienEntreprise, children }: { offre: OffreResumee; /** Sur le site : la page de l'entreprise, ouverte par son nom. */ lienEntreprise?: string; children?: ReactNode }) {
  const { t } = useTranslation('candidat')
  const { t: tc } = useTranslation()
  const { lieu } = useLibellesEmploi()
  const emploi = o.contrat === 'Emploi'
  return (
    <section className="flex flex-col gap-4 border-y border-border bg-card px-4 py-5 sm:rounded-lg sm:border sm:px-6">
      <h1 className="text-2xl leading-[1.2] font-extrabold tracking-[-0.01em] [overflow-wrap:anywhere] text-foreground sm:text-titre-xl">{o.titre}</h1>
      <div className="flex min-w-0 gap-4 sm:gap-5">
        <div className="flex shrink-0 items-start sm:items-center sm:border-r sm:border-border sm:pr-5">
          <LogoEcole src={o.entreprise.logo} nom={o.entreprise.nom} genre="entreprise" className="size-14 rounded-md border border-border text-sm sm:size-20 sm:text-base" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          {/* La coche suit le nom, même quand il passe à la ligne. */}
          <p className="min-w-0 text-base leading-[1.3] font-extrabold [overflow-wrap:anywhere] text-foreground sm:text-lg">
            {lienEntreprise ? (
              <Lien to={lienEntreprise} className="text-foreground no-underline hover:text-primary hover:underline">
                {o.entreprise.nom}
              </Lien>
            ) : (
              o.entreprise.nom
            )}
            {o.entreprise.statut === 'Validée' && (
              <>
                <BadgeCheck aria-hidden className="ml-1.5 inline-block size-5 align-[-4px] text-primary" />
                <span className="sr-only">{t('liste.entrepriseValidee')}</span>
              </>
            )}
          </p>
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-foreground-soft">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              {lieu(o)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BriefcaseBusiness className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              {tc(`emploi.contrats.${o.contrat}`)}
            </span>
            {!emploi && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                {o.dureeMois ? t('liste.dureeMois', { count: o.dureeMois }) : o.contrat === 'Stage' ? t('liste.dureeEntreprise') : t('liste.dureeContrat')}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              {tc(`emploi.modes.${o.mode}`)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <UsersRound className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              {estApprentissage(o) ? t('offre.nbPlaces', { count: o.postes, n: num(o.postes) }) : t('offre.nbPostes', { count: o.postes, n: num(o.postes) })}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              {t('offre.publieeLe', { date: formaterDate(o.le, 'moyenne') })}
            </span>
          </p>
          {o.domainesNoms.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {o.domainesNoms.map((d) => (
                <Badge key={d} variant="blue" className="h-auto min-h-6 max-w-full whitespace-normal">
                  {d}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>
      {children}
    </section>
  )
}

/**
 * Le corps d'une offre, comme l'image du client (2026-12-24) : une carte de
 * rubriques (La mission, Responsabilités, Profil recherché ; pour
 * un apprentissage : ce qu'on apprend, ce qu'on obtient à la fin, le matériel
 * à apporter), puis « Conditions de l'offre » (lieu, contrat, salaire ou
 * coût s'ils sont saisis, début, date limite, pièces demandées ; le mode, les
 * postes et la publication sont en haut, demande du 2026-12-24) ; sur téléphone, des rubriques pliables.
 */
export function CorpsOffre({ offre: o }: { offre: OffreResumee }) {
  const { t } = useTranslation('candidat')
  const { contrat, argent, lieu } = useLibellesEmploi()
  const apprenti = estApprentissage(o)
  const materiel = o.materiel ?? []
  const nomPiece = (p: PieceDemandee) => (p === 'cv' && cvFacultatif(o) ? t('offre.cvFacultatif') : t(`offre.piecesNoms.${p}`))
  const emploi = o.contrat === 'Emploi'
  // Les titres des rubriques selon le type d'offre (images du client : « Objectif du stage », « Missions confiées »…).
  const titre = (cle: 'mission' | 'responsabilites' | 'competences' | 'conditions') => t(`offre.parType.${o.contrat}.${cle}`)
  const rubriques: Rubrique[] = [
    { cle: 'mission', icone: Target, titre: titre('mission'), contenu: <p className="text-sm leading-[1.7] [overflow-wrap:anywhere] whitespace-pre-line text-foreground-soft">{o.description}</p> },
    ...(o.missions.length ? [{ cle: 'responsabilites', icone: ListChecks, titre: titre('responsabilites'), contenu: <ListeCoches elements={o.missions} /> }] : []),
    // Un stage, un apprentissage : les compétences en étiquettes, dans leur rubrique (images du client).
    ...(!emploi && o.competences.length
      ? [
          {
            cle: 'competences',
            icone: Layers,
            titre: titre('competences'),
            contenu: (
              <div className="flex flex-wrap gap-1.5">
                {o.competences.map((c) => (
                  <Badge key={c} variant="blue" className="h-auto min-h-6 max-w-full font-semibold whitespace-normal">
                    {c}
                  </Badge>
                ))}
              </div>
            ),
          },
        ]
      : []),
    ...(o.certification ? [{ cle: 'certification', icone: Award, titre: t('offre.certification'), contenu: <ListeCoches elements={[o.certification]} /> }] : []),
    ...(materiel.length ? [{ cle: 'materiel', icone: Package, titre: t('offre.materiel'), contenu: <ListeCoches elements={materiel} /> }] : []),
    // Un profil sans point, sans filière ni compétence ne s'affiche pas.
    ...(o.profil.length || o.filieresNoms.length || (emploi && o.competences.length) ? [{
      cle: 'profil',
      icone: UserRound,
      titre: t('offre.profilRecherche'),
      contenu: (
        <>
          {/* Les points écrits par l'entreprise (demande du 2026-12-24), puis les filières et les compétences, à part. */}
          {o.profil.length > 0 && <ListeCoches elements={o.profil} />}
          {(o.filieresNoms.length > 0 || (emploi && o.competences.length > 0)) && (
            <ul className="flex flex-col gap-2">
              {o.filieresNoms.length > 0 && <LigneProfil libelle={t('offre.filieres')}>{o.filieresNoms.join(', ')}</LigneProfil>}
              {emploi && o.competences.length > 0 && <LigneProfil libelle={t('offre.competences')}>{o.competences.join(', ')}</LigneProfil>}
            </ul>
          )}
        </>
      ),
    }] : []),
  ]
  const conditions: Rubrique = {
    cle: 'conditions',
    icone: FileText,
    titre: titre('conditions'),
    contenu: (
      // Un stage, un apprentissage : les lignes l'une sous l'autre (images du client).
      <ul className={emploi ? 'flex flex-wrap gap-x-6 gap-y-2' : 'flex flex-col gap-2'}>
        {!emploi && (
          <Condition icone={<CalendarDays />} libelle={t('offre.faits.duree')}>
            {o.dureeMois ? t('liste.dureeMois', { count: o.dureeMois }) : o.contrat === 'Stage' ? t('liste.dureeEntreprise') : t('liste.dureeContrat')}
          </Condition>
        )}
        <Condition icone={<MapPin />} libelle={apprenti ? t('offre.faits.lieuApprentissage') : t('offre.faits.lieu')}>
          {/* Un stage, un apprentissage : ville, région et pays (« Douala, Littoral, Cameroun »). */}
          {emploi ? lieu(o) : [o.ville, o.region, o.pays].filter(Boolean).join(', ')}
        </Condition>
        {/* Un stage, un apprentissage : leur type est en haut et leur durée juste au-dessus (pas de doublon). */}
        {emploi && (
          <Condition icone={<BriefcaseBusiness />} libelle={t('offre.faits.typeContrat')}>
            {contrat(o)}
          </Condition>
        )}
        {o.contrat !== 'Apprentissage' ? (
          // Un emploi, un stage : la rémunération (l'indemnité d'un stage), sinon « non précisée par l’entreprise » (image du client).
          <Condition icone={<Banknote />} libelle={o.contrat === 'Stage' ? t('offre.faits.indemnite') : t('offre.faits.remuneration')}>
            {argent(o)[0]?.libelle ?? t('offre.nonPrecisee')}
          </Condition>
        ) : (
          argent(o).map((m) => (
            <Condition key={m.genre} icone={<Banknote />} libelle={m.genre === 'salaire' ? t('offre.faits.remuneration') : t('offre.faits.cout')}>
              {m.libelle}
            </Condition>
          ))
        )}
        {o.dateDebut && (
          <Condition icone={<CalendarDays />} libelle={t('offre.faits.debut')}>
            {formaterDate(o.dateDebut, 'longue')}
          </Condition>
        )}
        <Condition icone={<CalendarClock />} libelle={t('offre.limite')}>
          {formaterDate(o.dateLimite, 'moyenne')}
        </Condition>
        <Condition icone={<Paperclip />} libelle={t('offre.pieces')}>
          {piecesDemandees(o).map(nomPiece).join(', ')}
        </Condition>
      </ul>
    ),
  }
  return (
    <>
      <RubriquesPliables rubriques={rubriques} disposition="liste" ouvertes={['mission']} />
      <RubriquesPliables rubriques={[conditions]} disposition="liste" />
    </>
  )
}
