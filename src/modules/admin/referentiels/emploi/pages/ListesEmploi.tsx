import { useTranslation } from 'react-i18next'
import { useCollection } from '@/data'
import { EnteteReferentiels } from '@/modules/admin/referentiels/components/EnteteReferentiels'
import { TableauReferentiel } from '@/modules/admin/referentiels/listes/components/TableauReferentiel'
import { CarteSection } from '@/shared/blocs/Cartes'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { Conseil } from '@/shared/blocs/Formulaire'
import { Rangee } from '@/shared/blocs/Rangees'
import { SkeletonTable, SkeletonZone } from '@/shared/blocs/Squelettes'
import { Badge } from '@/shared/shadcn/badge'
import { CONTRATS, EXPERIENCES, FONCTIONS_ENTREPRISE, NIVEAUX_ETUDES, TYPES_EMPLOI } from '@/shared/utils/emploi'

/** Une liste fixe de l'Emploi : chaque valeur, le nombre d'offres, de profils ou d'entreprises qui l'utilisent. */
function ListeFixe({ titre, sous, lignes }: { titre: string; sous: string; lignes: { nom: string; usage: string }[] }) {
  const { t } = useTranslation('admin-referentiels', { keyPrefix: 'emploi' })
  return (
    <CarteSection titre={titre} aside={<Badge variant="gray">{t('fixe')}</Badge>}>
      <p className="text-sm text-muted-foreground">{sous}</p>
      <div>
        {lignes.map((l) => (
          <Rangee key={l.nom} titre={l.nom} detail={l.usage} />
        ))}
      </div>
    </CarteSection>
  )
}

/**
 * Référentiels › Emploi (planche « AdminReferentielsEmploi ») : les listes
 * communes aux offres des entreprises et aux profils professionnels. Les
 * langues sont tenues ici (ajouter, renommer, désactiver) ; les contrats,
 * niveaux, expériences et fonctions sont fixes : ils servent à comparer un
 * profil et une offre.
 */
export function ListesEmploi() {
  return (
    <>
      <EnteteReferentiels />
      <ChargementDonnees
        fallback={
          <SkeletonZone>
            <SkeletonTable rows={8} columns={3} />
          </SkeletonZone>
        }
      >
        <Listes />
      </ChargementDonnees>
    </>
  )
}

function Listes() {
  const { t } = useTranslation('admin-referentiels', { keyPrefix: 'emploi' })
  const { t: tc } = useTranslation()
  const offres = useCollection('offres')
  const profils = useCollection('profilsPro')
  const entreprises = useCollection('entreprises')
  const usage = (o: number, p: number) => [o && t('offres', { count: o }), p && t('profils', { count: p })].filter(Boolean).join(' · ') || t('aucun')
  return (
    <>
      <Conseil titre={t('titre')}>{t('intro')}</Conseil>
      <ListeFixe
        titre={t('contrats.titre')}
        sous={t('contrats.sous')}
        lignes={CONTRATS.map((c) => ({ nom: tc(`emploi.contrats.${c}`), usage: usage(offres.filter((o) => o.contrat === c).length, profils.filter((p) => p.contrats.includes(c)).length) }))}
      />
      <ListeFixe
        titre={t('typesEmploi.titre')}
        sous={t('typesEmploi.sous')}
        lignes={TYPES_EMPLOI.map((x) => ({ nom: tc(`emploi.typesEmploi.${x}`), usage: usage(offres.filter((o) => o.contrat === 'Emploi' && (o.typeEmploi ?? 'CDI') === x).length, 0) }))}
      />
      <ListeFixe
        titre={t('niveaux.titre')}
        sous={t('niveaux.sous')}
        lignes={NIVEAUX_ETUDES.map((n) => ({ nom: tc(`emploi.niveaux.${n}`), usage: usage(offres.filter((o) => o.niveau === n).length, profils.filter((p) => p.niveau === n).length) }))}
      />
      <ListeFixe
        titre={t('experiences.titre')}
        sous={t('experiences.sous')}
        lignes={EXPERIENCES.map((x) => ({ nom: tc(`emploi.experiences.${x}`), usage: usage(offres.filter((o) => o.experience === x).length, profils.filter((p) => p.experience === x).length) }))}
      />
      <TableauReferentiel onglet="langues" titreVisible />
      <ListeFixe
        titre={t('fonctions.titre')}
        sous={t('fonctions.sous')}
        lignes={FONCTIONS_ENTREPRISE.map((f) => {
          const n = entreprises.filter((e) => e.fonction === f).length
          return { nom: tc(`emploi.fonctions.${f}`), usage: n ? t('entreprises', { count: n }) : t('aucun') }
        })}
      />
    </>
  )
}
