import { Navigate, useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { useAutoEcoles, usePermisCatalogue } from '@/data/hooks'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import type { PermisCode } from '@/shared/types'
import { BookOpen, Building2, CalendarDays, ClipboardList, Clock, Coins, LayoutList, UserRound } from 'lucide-react'
import { Lien } from '@/shared/ui/Lien'
import { ROUTES } from '@/shared/utils/routes'
import { Ariane, BoutonFavori } from '@/modules/ecole/etablissements/components/Bases'
import { BandeauApercu, BoutonPartager, EnteteBandeau, GrilleFiche, SqueletteFiche } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { useMesureALaVue } from '@/shared/hooks/useMesureALaVue'
import { useVisibilite } from '@/modules/ecole/etablissements/hooks/useVisibilite'
import { ConditionsPermis, InfosPratiquesPermis, PlanningPermis, PresentationPermis, PrixPermis, ProgrammePermis, TarifPermis } from '@/modules/ecole/auto-ecoles/components/permis/BlocsPermis'
import { ONGLETS_PERMIS, prixDe, type OngletPermis } from '@/modules/ecole/auto-ecoles/autoEcoleFiche'

/**
 * Le détail d'un permis dans une auto-école (maquette, pages 37 et 38) :
 * l'en-tête en bande bleu nuit des fiches d'école (la photo du véhicule et le
 * logo de l'auto-école, le permis, l'auto-école, la durée et l'âge ; la
 * couverture de l'auto-école à droite ; sans boutons), 5 onglets avec leur
 * icône dans l'adresse (Aperçu, Programme, Conditions, Tarifs, Planning) ; à
 * droite le tarif (ce que comprend le tarif de l'auto-école), les
 * informations pratiques (avec le téléphone et le WhatsApp de l'auto-école,
 * comme la maquette), puis le favori et le partage du permis.
 */
export function PermisDetail() {
  const { id = '', code = '', tab = '' } = useParams({ strict: false })
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-2 pb-4 sm:gap-3 sm:px-4 sm:pt-4 sm:pb-10">
      <ChargementDonnees fallback={<SqueletteFiche />}>
        <FichePermis id={id} code={code.toUpperCase()} tab={tab} />
      </ChargementDonnees>
    </div>
  )
}

function FichePermis({ id, code, tab }: { id: string; code: string; tab: string }) {
  const { t } = useTranslation('driving-schools')
  const catalogue = usePermisCatalogue()
  const a = useAutoEcoles().find((x) => x.id === id)
  const { account } = useSession()
  const visible = useVisibilite(id)
  // Une vue du permis, pour les statistiques de l'auto-école (pas la sienne).
  useMesureALaVue(a && account?.ecoleId !== a.id ? { type: 'vueFormation', etablissementId: a.id, formationId: `${a.id}:${code}` } : null, `vue-${id}-${code}`)
  if (!a) return <MessagePage type="404" />
  // Lecture seule : l'école sur sa propre page, ou l'équipe YIBOLO depuis l'administration.
  const apercu = account?.ecoleId === a.id || account?.role === 'administrateur'
  // Un permis que l'auto-école ne propose pas : retour à sa fiche.
  if (!a.permis.includes(code as PermisCode)) return <Navigate to={ROUTES.drivingSchool(a.id, 'formations')} replace />
  const c = code as PermisCode
  if (!(ONGLETS_PERMIS as readonly string[]).includes(tab)) return <Navigate to={ROUTES.license(a.id, c)} replace />
  const onglet = tab as OngletPermis
  const lien = (o: OngletPermis) => ROUTES.license(a.id, c, o || undefined)
  const nom = t('common.licenceTitle', { code: c, name: t(`permis.${c}.name`) })
  return (
    <>
      {apercu && <BandeauApercu />}
      <Ariane
        items={[
          { label: t('common.crumbs.school'), to: apercu ? undefined : ROUTES.schools },
          { label: t('common.crumbs.drivingSchools'), to: apercu ? undefined : ROUTES.drivingSchools },
          { label: a.nom, to: ROUTES.drivingSchool(a.id) },
          { label: t('common.licence', { code: c }) },
        ]}
      />
      <EnteteBandeau
        // La photo du véhicule sur fond clair (`tarifImage`) : l'autre photo du permis est dans la présentation.
        photo={catalogue[c].tarifImage ?? catalogue[c].image}
        couverture={a.image}
        logo={a.logo}
        logoAlt={t('profile.fiche.logoAlt', { nom: a.nom })}
        nom={nom}
        infos={[
          { cle: 'ecole', icone: Building2, texte: <Lien to={ROUTES.drivingSchool(a.id)} className="text-footer-foreground no-underline hover:text-white hover:underline">{a.nom}</Lien> },
          { cle: 'duree', icone: Clock, texte: t(`permis.${c}.duration`) },
          { cle: 'age', icone: UserRound, texte: t('licence.ageMin', { age: catalogue[c].ageMin }) },
        ]}
        onglets={[
          { to: lien(''), label: t('licence.tabs.overview'), fin: true, icone: LayoutList },
          { to: lien('programme'), label: t('licence.tabs.programme'), icone: BookOpen },
          { to: lien('conditions'), label: t('licence.tabs.conditions'), icone: ClipboardList },
          { to: lien('tarifs'), label: t('licence.tabs.prices'), icone: Coins },
          { to: lien('planning'), label: t('licence.tabs.schedule'), icone: CalendarDays },
        ]}
      />
      <GrilleFiche
        aside={
          <>
            <PrixPermis code={c} prix={prixDe(a, c)} inclus={a.inclus} />
            <InfosPratiquesPermis code={c} a={a} ageMin={catalogue[c].ageMin} contacts={visible.contacts} />
            {/* Le favori et le partage du permis, en bas de la colonne (demande du 2026-12-22 ; plus de « Contact & accès » sur cette page). */}
            {!apercu && (
              <div className="grid gap-2">
                <BoutonFavori id={`${a.id}:${c}`} kind="permis" className="w-full" />
                <BoutonPartager titre={`${nom} · ${a.nom}`} className="w-full" />
              </div>
            )}
          </>
        }
      >
        {onglet === '' && (
          <>
            <PresentationPermis code={c} />
            <ProgrammePermis code={c} />
            <ConditionsPermis code={c} />
          </>
        )}
        {onglet === 'programme' && <ProgrammePermis code={c} />}
        {onglet === 'conditions' && <ConditionsPermis code={c} />}
        {onglet === 'tarifs' && <TarifPermis code={c} prix={prixDe(a, c)} inclus={a.inclus} />}
        {onglet === 'planning' && <PlanningPermis code={c} autoEcoleId={a.id} />}
      </GrilleFiche>
    </>
  )
}
