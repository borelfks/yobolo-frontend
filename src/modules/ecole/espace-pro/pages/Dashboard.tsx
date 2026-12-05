import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { startOfDay } from 'date-fns'
import { CalendarDays, Image, MessageCircle, Tags } from 'lucide-react'
import { useMonEcole } from '@/modules/compte/auth/hooks/useSession'
import { ecoleUrl } from '@/modules/ecole/etablissements/schoolLinks'
import { parDate, permisDe } from '@/modules/ecole/auto-ecoles/autoEcoleFiche'
import { useAccords, useAvisRecus, useDocuments, useFaq, useMedias, useSessions } from '@/data/hooks'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate, lireDateFrancaise } from '@/shared/utils/dates'
import { num } from '@/shared/utils/format'
import { ROUTES } from '@/shared/utils/routes'
import { BandeauChiffres, CartePro, SquelettePro, type Chiffre } from '@/shared/blocs/BlocsPro'
import { ApercuPagePublique, CarteInfos } from '@/modules/ecole/espace-pro/components/tableau/BlocsTableau'
import { ActionsRapides, CarteAFaire, CarteCompletude, type Tache } from '@/shared/blocs/BlocsTableau'
import { useFormationsEcole } from '@/modules/ecole/espace-pro/hooks/useFormationsEcole'
import { etatAutoEcole, etatDuProfil, ICONES_RAPIDES, type ActionRapide, type EtapeProfil, type InfoAGerer } from '@/modules/ecole/espace-pro/proStats'
import { usePrincipalesFilieres } from '@/modules/ecole/etablissements/hooks/usePrincipalesFilieres'

/** Où compléter chaque étape du profil et chaque information à gérer (établissement et auto-école). */
const VERS_ETAPE: Record<EtapeProfil, string> = {
  profile: ROUTES.pro.profile(),
  trainings: ROUTES.pro.newTraining,
  info: ROUTES.pro.contents('faq'),
  permis: ROUTES.pro.permis,
  planning: ROUTES.pro.planning,
  gallery: ROUTES.pro.profile('medias'),
  optimisation: ROUTES.pro.profile('medias'),
}
const VERS_INFO: Record<InfoAGerer, string> = {
  presentation: ROUTES.pro.profile(),
  description: ROUTES.pro.profile(),
  admission: ROUTES.pro.contents('faq'),
  calendar: ROUTES.pro.contents('documents'),
  careers: ROUTES.pro.trainings,
  tarifs: ROUTES.pro.permis,
  planning: ROUTES.pro.planning,
  agrement: ROUTES.pro.profile('agrement'),
  contact: ROUTES.pro.profile('coordonnees'),
}
const NOUVELLE_SESSION = `${ROUTES.pro.planning}?nouvelle=1`

/**
 * Tableau de bord de l'espace pro (canevas « Tableau de bord ») : la colonne
 * principale et, à droite, l'aperçu et les actions rapides. Une auto-école y
 * voit ses permis et ses sessions à la place des formations et des contenus.
 */
export function Dashboard() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={4} colonne />}>
      <Tableau />
    </ChargementDonnees>
  )
}

function Tableau() {
  const { t } = useTranslation('pro', { keyPrefix: 'tableau' })
  const { ecole } = useMonEcole()
  const autoEcole = ecole.type === 'Auto-école'
  // Un centre linguistique : des cours et des langues, à la place des formations et des filières.
  const centre = ecole.type === 'Centre linguistique'
  const { lignes } = useFormationsEcole()
  const medias = useMedias(ecole.id).length
  const avis = useAvisRecus(ecole.id)
  const documents = useDocuments(ecole.id).length
  const faq = useFaq(ecole.id).length
  const filieres = usePrincipalesFilieres(ecole.id)
  const agreee = useAccords(ecole.id).length > 0
  // Les sessions qui n'ont pas encore commencé, de la plus proche à la plus lointaine.
  const [aujourdhui] = useState(() => startOfDay(new Date()))
  const sessions = parDate(useSessions(ecole.id)).filter((s) => (lireDateFrancaise(s.debut)?.getTime() ?? 0) >= aujourdhui.getTime())
  const prochaineSession = (sessions[0] && lireDateFrancaise(sessions[0].debut)) || undefined
  const permis = permisDe({ permis: ecole.permis ?? [] })
  const sansPrix = permis.filter((c) => !(ecole.tarifs?.[c] ?? 0))
  const etat = autoEcole ? etatAutoEcole({ ecole, medias, sessionsAVenir: sessions.length, agreee }) : etatDuProfil({ ecole, medias, documents, faq, centre })
  const sansReponse = avis.filter((a) => !a.reponse)
  const pagePublique = ecoleUrl(ecole)
  const pageAvis = ecoleUrl(ecole, 'avis')

  // Ce qui attend l'établissement, calculé à partir de la base.
  const taches: Tache[] = []
  if (sansReponse.length > 0) {
    const noms = sansReponse.slice(0, 3).map((a) => a.nom)
    const texte = autoEcole ? t('aFaire.avis.texteAutoEcole', { count: noms.length, noms: noms.join(', ') }) : t('aFaire.avis.texte', { count: noms.length, noms: noms.join(', ') })
    taches.push({ id: 'avis', icone: MessageCircle, ton: 'violet', titre: t('aFaire.avis.titre', { count: sansReponse.length }), texte, action: t('aFaire.avis.action'), to: pageAvis, principale: true })
  }
  if (autoEcole && sansPrix.length > 0) {
    taches.push({ id: 'tarifs', icone: Tags, ton: 'bleu', titre: t('aFaire.tarifs.titre'), texte: t('aFaire.tarifs.texte'), action: t('aFaire.tarifs.action'), to: ROUTES.pro.permis })
  }
  if (autoEcole && permis.length > 0 && sessions.length === 0) {
    taches.push({ id: 'planning', icone: CalendarDays, ton: 'bleu', titre: t('aFaire.planning.titre'), texte: t('aFaire.planning.texte'), action: t('aFaire.planning.action'), to: NOUVELLE_SESSION })
  }
  if (medias === 0) {
    taches.push({ id: 'galerie', icone: Image, ton: 'bleu', titre: t('aFaire.galerie.titre'), texte: t('aFaire.galerie.texte'), action: t('aFaire.galerie.action'), to: ROUTES.pro.profile('medias') })
  }

  const chiffreAvis: Chiffre = { nom: t('chiffres.avis'), valeur: num(avis.length), detail: avis.length ? t('chiffres.avisDetail', { note: num(ecole.note), count: sansReponse.length }) : t('chiffres.sansAvis'), to: pageAvis }
  const chiffreMedias: Chiffre = { nom: t('chiffres.medias'), valeur: num(medias), detail: t('chiffres.mediasDetail'), to: ROUTES.pro.profile('medias') }
  const chiffres: Chiffre[] = autoEcole
    ? [
        { nom: t('chiffres.permis'), valeur: num(permis.length), detail: permis.length ? permis.join(', ') : undefined, to: ROUTES.pro.permis },
        { nom: t('chiffres.sessions'), valeur: num(sessions.length), detail: prochaineSession ? t('chiffres.prochaine', { date: formaterDate(prochaineSession, 'jourMois') }) : t('chiffres.sansSession'), to: ROUTES.pro.planning },
        chiffreMedias,
        chiffreAvis,
      ]
    : [
        { nom: centre ? t('chiffres.cours') : t('chiffres.formations'), valeur: num(lignes.length), detail: t('chiffres.publiees', { count: lignes.length }), to: ROUTES.pro.trainings },
        { nom: centre ? t('chiffres.langues') : t('chiffres.filieres'), valeur: num(filieres.length), detail: filieres.length ? `${filieres.slice(0, 2).join(', ')}${filieres.length > 2 ? '…' : ''}` : undefined, to: ROUTES.pro.trainings },
        chiffreMedias,
        chiffreAvis,
      ]
  const rapides: { id: ActionRapide; to: string }[] = autoEcole
    ? [
        { id: 'session', to: NOUVELLE_SESSION },
        { id: 'tarifs', to: ROUTES.pro.permis },
        { id: 'medias', to: ROUTES.pro.profile('medias') },
        { id: 'avis', to: pageAvis },
        { id: 'infos', to: ROUTES.pro.profile() },
        { id: 'stats', to: ROUTES.pro.statistics },
      ]
    : [
        { id: centre ? 'creerCours' : 'creer', to: ROUTES.pro.newTraining },
        { id: 'medias', to: ROUTES.pro.profile('medias') },
        { id: 'avis', to: pageAvis },
        { id: 'infos', to: ROUTES.pro.profile() },
        { id: 'actu', to: `${ROUTES.pro.contents()}?nouvelle=1` },
        { id: 'stats', to: ROUTES.pro.statistics },
      ]

  return (
    <div className="flex flex-col gap-2 lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-6">
      <div className="flex min-w-0 flex-col gap-2">
        <CartePro>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-1">
              <h1 className="text-titre-sm font-extrabold tracking-[-0.01em] text-foreground lg:text-2xl">{t('titre')}</h1>
              <p className="text-sm text-muted-foreground">{autoEcole ? t('sousTitreAutoEcole') : centre ? t('sousTitreCentre') : t('sousTitre')}</p>
            </div>
            <Button asChild className="max-lg:w-full">
              <Lien to={autoEcole ? NOUVELLE_SESSION : ROUTES.pro.newTraining}>{autoEcole ? t('ajouterSession') : centre ? t('creerCours') : t('creer')}</Lien>
            </Button>
          </div>
          <BandeauChiffres colonnes={4} colonnesMobile={2} chiffres={chiffres} />
        </CartePro>
        <CarteAFaire taches={taches} />
        <CarteCompletude
          texte={t('completude.texte')}
          completude={etat.completude}
          etapes={etat.ordreEtapes.map((e) => ({ id: e, nom: centre && e === 'trainings' ? t('completude.cours') : t(`completude.etapes.${e}`), faite: !!etat.etapes[e] }))}
          prochaine={etat.prochaine ? (centre && etat.prochaine === 'trainings' ? t('completude.cours') : t(`completude.etapes.${etat.prochaine}`)) : undefined}
          restantes={etat.restantes}
          versProchaine={etat.prochaine ? VERS_ETAPE[etat.prochaine] : undefined}
        />
        <CarteInfos ordre={etat.ordreInfos} infos={etat.infos} liens={VERS_INFO} />
      </div>
      <aside className="flex min-w-0 flex-col gap-2 lg:sticky lg:top-[84px]">
        <ApercuPagePublique ecole={ecole} pagePublique={pagePublique} autoEcole={autoEcole ? { agreee, prochaineSession } : undefined} />
        <ActionsRapides items={rapides.map(({ id, to }) => ({ id, to, icone: ICONES_RAPIDES[id], libelle: t(`rapides.${id}`, { count: sansReponse.length }) }))} />
      </aside>
    </div>
  )
}
