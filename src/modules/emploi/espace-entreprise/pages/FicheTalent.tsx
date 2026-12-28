import { Navigate, useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Download, Phone } from 'lucide-react'
import { useCollection } from '@/data'
import { useNomsDomaines, useTalents } from '@/data/hooks'
import { NoteCourte } from '@/modules/ecole/etablissements/components/Bases'
import { BoutonPartager, GrilleFiche } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { LogoEcole } from '@/modules/ecole/etablissements/components/Vignette'
import { ApercuTalent, AsideTalent, AvisTalent, ParcoursTalent } from '@/modules/emploi/espace-entreprise/components/talents/OngletsTalent'
import { dispoDe } from '@/modules/emploi/espace-entreprise/entrepriseTalents'
import { useMonEntreprise } from '@/modules/emploi/espace-entreprise/hooks/useMonEntreprise'
import { BadgeVerifie } from '@/shared/blocs/BadgesEmploi'
import { CartePro, EntetePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { dateRelative } from '@/shared/utils/dates'
import { telecharger } from '@/shared/utils/fichiers'
import { ROUTES } from '@/shared/utils/routes'
import { postesRecherches } from '@/shared/utils/emploi'

const ONGLETS = ['', 'parcours', 'avis'] as const
type Onglet = (typeof ONGLETS)[number]
/** Trois autres talents du même domaine dans la colonne de droite. */
const AUTRES = 3

/**
 * La fiche d'un talent (canevas « Talent : fiche ») : en-tête (nom, métier,
 * domaine, lieu ; Contacter, Télécharger le CV, Partager), trois onglets dans
 * l'adresse (Aperçu, Parcours, Avis), la colonne « Contacter le talent » et
 * d'autres talents du même domaine.
 */
export function FicheTalent() {
  const { id = '', tab = '' } = useParams({ strict: false })
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={3} onglets colonne />}>
      <Fiche id={id} tab={tab} />
    </ChargementDonnees>
  )
}

function Fiche({ id, tab }: { id: string; tab: string }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'talents' })
  const { t: tc } = useTranslation()
  const talents = useTalents()
  const noms = useNomsDomaines()
  const fichiers = useCollection('fichiers')
  const { entreprise, peutPublier } = useMonEntreprise()
  const talent = talents.find((x) => x.compte.id === id)
  if (!talent) return <MessagePage type="404" />
  if (!(ONGLETS as readonly string[]).includes(tab)) return <Navigate to={ROUTES.entreprise.talent(id)} replace />
  const onglet = tab as Onglet
  const { profil: p, compte: c } = talent
  const domaines = noms(p.domaines)
  const domaine = domaines.join(', ')
  const lieu = [c.ville, c.region].filter(Boolean).join(', ')
  const cv = fichiers.find((f) => f.id === p.cvFichierId)
  const memeDomaine = talents.filter((x) => x.profil.domaines.some((d) => p.domaines.includes(d)) && x.compte.id !== c.id)
  return (
    <div className="flex flex-col gap-2">
      <EntetePro
        racine={{ label: tc('espacePro.filEntreprise'), to: ROUTES.entreprise.root }}
        miettes={[{ label: t('fil'), to: ROUTES.entreprise.talents }, { label: c.name }]}
        titre={c.name}
        sousTitre={t('fiche.sous', { metier: postesRecherches(p), domaine, lieu })}
        actions={
          <>
            {peutPublier && (
              <Button asChild>
                <Lien to={`${ROUTES.entreprise.talent(c.id, onglet || undefined)}#contact`}>
                  <Phone aria-hidden />
                  {t('fiche.contacter')}
                </Lien>
              </Button>
            )}
            {cv && (
              <Button variant="outline" onClick={() => telecharger(cv.dataUrl, cv.nom)}>
                <Download aria-hidden />
                {t('fiche.cv')}
              </Button>
            )}
            <BoutonPartager titre={c.name} />
          </>
        }
        onglets={[
          { label: t('fiche.onglets.apercu'), to: ROUTES.entreprise.talent(c.id), end: true },
          { label: t('fiche.onglets.parcours'), to: ROUTES.entreprise.talent(c.id, 'parcours') },
          { label: t('fiche.onglets.avis', { n: talent.avis }), to: ROUTES.entreprise.talent(c.id, 'avis') },
        ]}
      />
      <GrilleFiche aside={<AsideTalent talent={talent} domaine={domaine} autres={memeDomaine.slice(0, AUTRES)} total={talents.length} valide={peutPublier} />}>
        <CartePro serree>
          <div className="flex flex-wrap items-center gap-3">
            <LogoEcole src={p.photo || c.avatar || undefined} nom={c.name} genre="personne" civilite={c.civilite} className="size-14 rounded-full text-base" />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="flex flex-wrap gap-1.5">
                <BadgeVerifie long />
                <Badge variant={dispoDe(talent) === 'disponibles' ? 'green' : 'gray'}>{tc(`emploi.disponibilites.${p.disponibilite}`)}</Badge>
              </span>
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-muted-foreground">
                <NoteCourte note={talent.note} nbAvis={talent.avis} />
                {p.experience && <span>{tc(`emploi.experiences.${p.experience}`)}</span>}
                {p.le && <span>{t('fiche.misAJour', { quand: dateRelative(p.le) })}</span>}
              </span>
            </div>
          </div>
        </CartePro>
        {onglet === '' && <ApercuTalent talent={talent} domaines={domaines} />}
        {onglet === 'parcours' && <ParcoursTalent talent={talent} />}
        {onglet === 'avis' && <AvisTalent talent={talent} entrepriseId={peutPublier ? entreprise?.id : undefined} />}
      </GrilleFiche>
    </div>
  )
}
