import { useTranslation } from 'react-i18next'
import { Briefcase, Building2, ClockAlert, Plus, UserCheck, Users } from 'lucide-react'
import { BandeauChiffres, CartePro, SquelettePro, type Chiffre } from '@/shared/blocs/BlocsPro'
import { ActionsRapides, CarteAFaire, CarteCompletude, type Tache } from '@/shared/blocs/BlocsTableau'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { Portrait, Rangee } from '@/shared/blocs/Rangees'
import { useComptes, usePhotoPro } from '@/data/hooks'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { dateRelative, formaterDate } from '@/shared/utils/dates'
import { etatOffre, joursRestants } from '@/shared/utils/emploi'
import { num } from '@/shared/utils/format'
import { ROUTES } from '@/shared/utils/routes'
import { parseISO, subDays } from 'date-fns'
import { BarreRepartition, CourbeVisites } from '@/modules/ecole/espace-pro/components/statistiques/BlocsStatistiques'
import { serieCandidatures } from '@/modules/emploi/espace-entreprise/entrepriseStatistiques'
import { BadgeCandidature, BadgeEntretien } from '@/shared/blocs/BadgesEmploi'
import { useCollection } from '@/data'
import { ApercuEntreprise } from '@/modules/emploi/espace-entreprise/components/BlocsEntreprise'
import { BandeauValidation } from '@/modules/emploi/espace-entreprise/components/BandeauValidation'
import { useMonEntreprise } from '@/modules/emploi/espace-entreprise/hooks/useMonEntreprise'
import { useEtatCandidature } from '@/shared/hooks/useEtatCandidature'

/**
 * Tableau de bord de l'espace entreprise (canevas « Entreprise › Tableau de
 * bord ») : statut de validation, chiffres, « À faire », dernières
 * candidatures, complétude ; à droite, l'entreprise et les actions rapides.
 */
export function TableauEntreprise() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={4} colonne />}>
      <Tableau />
    </ChargementDonnees>
  )
}

function Tableau() {
  const { t } = useTranslation('entreprise', { keyPrefix: 'tableau' })
  const { t: tc } = useTranslation()
  const { t: tp } = useTranslation('pro', { keyPrefix: 'statistiques' })
  const { entreprise, offres, candidatures, domaine, aujourdhui, peutPublier } = useMonEntreprise()
  // La photo d'un candidat (son compte) ; sans photo, sa silhouette selon sa civilité.
  const comptes = useComptes()
  const entretiens = useCollection('entretiens')
  const etat = useEtatCandidature()
  const candidat = (compteId?: string) => comptes.find((x) => x.id === compteId)
  const photoPro = usePhotoPro()
  if (!entreprise) return <MessagePage type="404" />

  const etats = offres.map((o) => ({ o, etat: etatOffre(o, aujourdhui) }))
  const enLigne = etats.filter((x) => x.etat !== 'fermee')
  const bientot = etats.filter((x) => x.etat === 'bientot')
  const nouvelles = candidatures.filter((c) => c.statut === 'nouvelle')
  const retenues = candidatures.filter((c) => c.statut === 'recrutee')
  const titreOffre = (id: string) => offres.find((o) => o.id === id)?.titre ?? '—'
  const prochains = entretiens.filter((e) => e.entrepriseId === entreprise.id && (e.statut === 'propose' || e.statut === 'confirme')).sort((a, b) => a.quand.localeCompare(b.quand)).slice(0, 3)
  // Les candidatures des 30 derniers jours, jour par jour, et l'entonnoir : reçues, examinées (une décision prise), retenues.
  const depuis = subDays(aujourdhui, 29)
  const recues30 = candidatures.filter((c) => new Date(c.le).getTime() >= depuis.getTime())
  const points = serieCandidatures(recues30, depuis, aujourdhui, false).points.map((p) => ({ date: formaterDate(p.le, 'jourMois'), vues: p.valeur }))
  const etapesEntonnoir = [
    { id: 'recues' as const, n: candidatures.length },
    // Un dossier accepté : accepté, en entretien ou recruté (et mis en attente ou refusé après un entretien).
    { id: 'acceptees' as const, n: candidatures.filter((c) => c.statut === 'acceptee' || c.statut === 'recrutee' || entretiens.some((e) => e.candidatureId === c.id && e.statut !== 'annule')).length },
    { id: 'entretiens' as const, n: candidatures.filter((c) => entretiens.some((e) => e.candidatureId === c.id && e.statut !== 'annule')).length },
    { id: 'retenues' as const, n: retenues.length },
  ]

  const chiffres: Chiffre[] = [
    { nom: t('chiffres.enLigne'), valeur: num(enLigne.length), detail: bientot.length ? t('chiffres.bientot', { count: bientot.length }) : t('chiffres.aucuneBientot'), to: ROUTES.entreprise.offres },
    { nom: t('chiffres.candidatures'), valeur: num(candidatures.length), detail: t('chiffres.nouvelles', { count: nouvelles.length }), to: ROUTES.entreprise.candidatures() },
    { nom: t('chiffres.aExaminer'), valeur: num(nouvelles.length), detail: t('chiffres.aExaminerDetail'), to: ROUTES.entreprise.candidatures() },
    { nom: t('chiffres.retenus'), valeur: num(retenues.length), detail: t('chiffres.retenusDetail', { count: new Set(retenues.map((c) => c.offreId)).size }), to: ROUTES.entreprise.candidatures() },
  ]

  // Ce qui attend l'entreprise, calculé à partir de la base.
  const profilComplet = !!entreprise.logo && !!entreprise.presentation
  const taches: Tache[] = []
  if (nouvelles.length > 0) {
    const titres = [...new Set(nouvelles.map((c) => titreOffre(c.offreId)))].map((x) => `« ${x} »`)
    taches.push({ id: 'candidatures', icone: Users, ton: 'violet', titre: t('aFaire.candidatures.titre', { count: nouvelles.length }), texte: t('aFaire.candidatures.texte', { offres: titres.join(', ') }), action: t('aFaire.candidatures.action'), to: ROUTES.entreprise.candidatures(), principale: true })
  }
  for (const { o } of bientot) {
    taches.push({ id: `bientot-${o.id}`, icone: ClockAlert, ton: 'ambre', titre: t('aFaire.bientot.titre', { offre: o.titre, count: joursRestants(o, aujourdhui) }), texte: t('aFaire.bientot.texte', { date: formaterDate(parseISO(o.dateLimite), 'abregee') }), action: t('aFaire.bientot.action'), to: ROUTES.entreprise.modifierOffre(o.id) })
  }
  if (peutPublier && offres.length === 0) {
    taches.push({ id: 'premiere', icone: Briefcase, ton: 'bleu', titre: t('aFaire.premiere.titre'), texte: t('aFaire.premiere.texte'), action: t('aFaire.premiere.action'), to: ROUTES.entreprise.nouvelleOffre, principale: true })
  }
  if (!profilComplet) {
    taches.push({ id: 'profil', icone: Building2, ton: 'bleu', titre: t('aFaire.profil.titre'), texte: t('aFaire.profil.texte'), action: t('aFaire.profil.action'), to: ROUTES.entreprise.profil() })
  }

  // La complétude du profil : chaque étape, dans l'ordre, et où la terminer.
  const etapes = [
    { id: 'profil', faite: entreprise.domaines.length > 0 && !!entreprise.taille, vers: ROUTES.entreprise.profil() },
    { id: 'logo', faite: !!entreprise.logo, vers: ROUTES.entreprise.profil() },
    { id: 'presentation', faite: !!entreprise.presentation, vers: ROUTES.entreprise.profil() },
    { id: 'coordonnees', faite: !!entreprise.adresse && !!entreprise.responsable, vers: ROUTES.entreprise.profil('coordonnees') },
    { id: 'offre', faite: offres.length > 0, vers: ROUTES.entreprise.nouvelleOffre },
  ] as const
  const restantes = etapes.filter((e) => !e.faite)
  const prochaine = restantes[0]

  return (
    <div className="flex flex-col gap-2 lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-6">
      <div className="flex min-w-0 flex-col gap-2">
        <BandeauValidation entreprise={entreprise} />
        <CartePro>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-1">
              <h1 className="text-titre-sm font-extrabold tracking-[-0.01em] text-foreground lg:text-2xl">{t('titre')}</h1>
              <p className="text-sm text-muted-foreground">{t('sousTitre')}</p>
            </div>
            {peutPublier && (
              <Button asChild className="max-lg:w-full">
                <Lien to={ROUTES.entreprise.nouvelleOffre}>{t('publier')}</Lien>
              </Button>
            )}
          </div>
          <BandeauChiffres colonnes={4} colonnesMobile={2} chiffres={chiffres} />
        </CartePro>
        <div className="grid gap-2 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <CartePro titre={t('courbe')}>
            {recues30.length === 0 ? <p className="rounded-md bg-muted px-3.5 py-3 text-sm text-muted-foreground">{t('courbeVide')}</p> : <CourbeVisites points={points} enteteDate={tp('courbe.jour')} libelle={t('courbeLibelle')} />}
          </CartePro>
          <CartePro titre={t('entonnoir.titre')} description={t('entonnoir.texte')}>
            {etapesEntonnoir.map((x) => (
              <BarreRepartition key={x.id} nom={t(`entonnoir.${x.id}`)} valeur={num(x.n)} part={x.id === 'recues' ? undefined : tp('pourcent', { n: candidatures.length ? Math.round((x.n / candidatures.length) * 100) : 0 })} relatif={candidatures.length ? (x.n / candidatures.length) * 100 : 0} />
            ))}
          </CartePro>
        </div>
        {/* Les prochains entretiens (image du client « Bonjour, Mboa Énergies ») : à confirmer ou confirmés, le plus proche d'abord. */}
        <CartePro
          titre={t('entretiens.titre')}
          action={
            <Button asChild variant="link">
              <Lien to={ROUTES.entreprise.entretiens()}>{t('entretiens.toutVoir')}</Lien>
            </Button>
          }
        >
          {prochains.length === 0 ? (
            <p className="border-t border-border pt-3.5 text-sm text-muted-foreground">{t('entretiens.vide')}</p>
          ) : (
            <ul>
              {prochains.map((e) => (
                <li key={e.id}>
                  <Rangee
                    debut={<Portrait src={photoPro(candidat(e.compteId))} civilite={candidat(e.compteId)?.civilite} taille="moyenne" />}
                    titre={e.candidatNom}
                    detail={`${formaterDate(e.quand, 'dateHeure')} · ${tc(`emploi.entretiens.formats.${e.format}`)}`}
                    fin={
                      <span className="flex flex-wrap items-center gap-2">
                        <BadgeEntretien e={e} />
                        <Button asChild variant="outline" size="sm">
                          <Lien to={ROUTES.entreprise.entretien(e.id)}>{t('entretiens.voir')}</Lien>
                        </Button>
                      </span>
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </CartePro>
        <CarteAFaire taches={taches} />
        <CartePro
          titre={t('dernieres.titre')}
          action={
            candidatures.length > 0 && (
              <Button asChild variant="link">
                <Lien to={ROUTES.entreprise.candidatures()}>{t('dernieres.toutVoir')}</Lien>
              </Button>
            )
          }
        >
          {candidatures.length === 0 ? (
            <p className="border-t border-border pt-3.5 text-sm text-muted-foreground">{t('dernieres.vide')}</p>
          ) : (
            <ul>
              {candidatures.slice(0, 3).map((c) => (
                <li key={c.id}>
                  <Rangee debut={<Portrait src={photoPro(candidat(c.compteId))} civilite={candidat(c.compteId)?.civilite} taille="moyenne" />} titre={c.nom} detail={t('ilYA', { offre: titreOffre(c.offreId), quand: dateRelative(c.le) })} fin={<BadgeCandidature etat={etat(c)} />} />
                </li>
              ))}
            </ul>
          )}
        </CartePro>
        <CarteCompletude
          texte={t('completude.texte')}
          completude={Math.round(((etapes.length - restantes.length) / etapes.length) * 100)}
          etapes={etapes.map((e) => ({ id: e.id, nom: t(`completude.etapes.${e.id}`), faite: e.faite }))}
          prochaine={prochaine ? t(`completude.etapes.${prochaine.id}`) : undefined}
          restantes={restantes.length}
          versProchaine={prochaine && (prochaine.id !== 'offre' || peutPublier) ? prochaine.vers : undefined}
        />
      </div>
      <aside className="flex min-w-0 flex-col gap-2 lg:sticky lg:top-[84px]">
        <ApercuEntreprise entreprise={entreprise} domaine={domaine} taille={tc(`emploi.tailles.${entreprise.taille}`)} enLigne={enLigne.length} />
        <ActionsRapides
          items={[
            ...(peutPublier ? [{ id: 'publier', icone: Plus, libelle: t('rapides.publier'), to: ROUTES.entreprise.nouvelleOffre }] : []),
            { id: 'candidatures', icone: UserCheck, libelle: t('rapides.candidatures', { count: nouvelles.length }), to: ROUTES.entreprise.candidatures() },
            { id: 'profil', icone: Building2, libelle: t('rapides.profil'), to: ROUTES.entreprise.profil() },
            { id: 'offres', icone: Briefcase, libelle: t('rapides.offres'), to: ROUTES.entreprise.offres },
          ]}
        />
      </aside>
    </div>
  )
}
