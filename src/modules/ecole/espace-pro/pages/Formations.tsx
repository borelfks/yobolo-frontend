import { GardeType } from '@/modules/ecole/espace-pro/components/GardeType'
import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { GraduationCap, Search } from 'lucide-react'
import { formationUrl } from '@/modules/ecole/etablissements/schoolLinks'
import { data } from '@/data'
import { useMonEcole } from '@/modules/compte/auth/hooks/useSession'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState } from '@/shared/blocs/Etats'
import { ListeDeroulante } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { Lien } from '@/shared/ui/Lien'
import { ROUTES } from '@/shared/utils/routes'
import type { FormationPro } from '@/shared/types'
import { CartePro, EntetePro, SquelettePro, type ActionMenu } from '@/shared/blocs/BlocsPro'
import { ListeFormations, PaginationFormations } from '@/modules/ecole/espace-pro/components/formations/ListeFormations'
import { useFormationsEcole } from '@/modules/ecole/espace-pro/hooks/useFormationsEcole'
import { demoDate, jourISO, lireDateFrancaise } from '@/shared/utils/dates'

const PAR_PAGE = 10
const TRIS = ['recent', 'nom', 'rentree'] as const
type Tri = (typeof TRIS)[number]

/** 4.1 Gérer les formations : recherche, filière, tri, tableau paginé (une formation enregistrée est publiée : pas de brouillon). */
/** Réservée aux établissements (une auto-école va à ses permis). */
export function Formations() {
  return (
    <GardeType pour="etablissement">
      <FormationsEtablissement />
    </GardeType>
  )
}

function FormationsEtablissement() {
  const { t } = useTranslation('pro', { keyPrefix: 'formations' })
  // Un centre linguistique : « Gérer les cours ».
  const centre = useMonEcole().ecole.type === 'Centre linguistique'
  return (
    <div className="flex flex-col gap-2">
      <EntetePro
        miettes={[{ label: centre ? t('cours.miette') : t('miette') }]}
        titre={centre ? t('cours.titre') : t('titre')}
        sousTitre={centre ? t('cours.sousTitre') : t('sousTitre')}
        actions={
          <Button asChild>
            <Lien to={ROUTES.pro.newTraining}>{centre ? t('cours.creer') : t('creer')}</Lien>
          </Button>
        }
      />
      <ChargementDonnees fallback={<SquelettePro cartes={1} entete={false} />}>
        <GererFormations />
      </ChargementDonnees>
    </div>
  )
}

function GererFormations() {
  const { t } = useTranslation('pro', { keyPrefix: 'formations' })
  const { t: tp } = useTranslation('pro')
  const centre = useMonEcole().ecole.type === 'Centre linguistique'
  const navigate = useNavigate()
  const { lignes, fiche } = useFormationsEcole()
  const [q, setQ] = useState('')
  const [filiere, setFiliere] = useState('toutes')
  const [tri, setTri] = useState<Tri>('recent')
  const [page, setPage] = useState(1)

  const filieres = [...new Set(lignes.map((f) => f.filiere).filter(Boolean))].sort((a, b) => a.localeCompare(b))
  const recherche = q.trim().toLowerCase()
  // La rentrée est un texte français des données (« 06 oct. 2026 ») : triée par sa date, les inconnues à la fin.
  const jourRentree = (f: FormationPro) => {
    const d = f.rentree ? lireDateFrancaise(f.rentree) : undefined
    return d ? jourISO(d) : '~'
  }
  const filtrees = lignes
    .filter((f) => (filiere === 'toutes' || f.filiere === filiere) && (!recherche || `${f.nom} ${f.code} ${f.filiere}`.toLowerCase().includes(recherche)))
    .toSorted((a, b) => (tri === 'nom' ? a.nom.localeCompare(b.nom) : tri === 'rentree' ? jourRentree(a).localeCompare(jourRentree(b)) : 0))
  const pages = Math.max(1, Math.ceil(filtrees.length / PAR_PAGE))
  const courante = Math.min(page, pages)
  const visibles = filtrees.slice((courante - 1) * PAR_PAGE, courante * PAR_PAGE)
  const reinitialiser = () => (setQ(''), setFiliere('toutes'), setPage(1))

  // « 24 mois » (valeur des données) → durée traduite ; toute autre valeur reste telle quelle.
  const duree = (d: string) => {
    const m = /^(\d+) mois$/.exec(d)
    return m ? tp('commun.duree', { count: Number(m[1]) }) : d
  }
  const rentree = (f: FormationPro) => (f.rentree && f.rentree !== '—' ? demoDate(f.rentree) : '—')

  const supprimer = async (f: FormationPro) => {
    if (fiche(f.id)) await data.remove('formations', f.id)
    // Son programme part avec elle.
    for (const s of (await data.list('programme')).filter((x) => x.formationId === f.id)) await data.remove('programme', s.id)
    // Elle quitte aussi les favoris.
    for (const x of (await data.list('favoris')).filter((x) => x.element === f.id)) await data.remove('favoris', x.id)
    toast.success(t('menu.supprimee', { name: f.nom }))
  }
  const actions = (f: FormationPro): ActionMenu[] => {
    const source = fiche(f.id)
    return [
      { label: t('menu.voir'), masque: !source, onSelect: () => source && void navigate({ href: formationUrl(source) }) },
      // Dupliquer : le formulaire s'ouvre prérempli ; rien n'est enregistré avant « Enregistrer ».
      { label: t('menu.dupliquer'), masque: !source, onSelect: () => void navigate({ href: `${ROUTES.pro.newTraining}?depuis=${encodeURIComponent(f.id)}` }) },
      { label: t('menu.supprimer'), danger: true, onSelect: () => void supprimer(f) },
    ]
  }

  if (lignes.length === 0)
    return (
      <EmptyState
        icone={GraduationCap}
        titre={centre ? t('cours.vide.titre') : t('vide.titre')}
        texte={centre ? t('cours.vide.texte') : t('vide.texte')}
        className="max-lg:rounded-none max-lg:border-x-0"
        action={
          <Button asChild>
            <Lien to={ROUTES.pro.newTraining}>{centre ? t('cours.creer') : t('creer')}</Lien>
          </Button>
        }
      />
    )

  return (
    <CartePro>
      <div className="flex flex-wrap items-center gap-2.5">
        <label className="relative flex-[1_1_260px]">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} placeholder={centre ? t('cours.recherche') : t('recherche')} aria-label={centre ? t('cours.rechercheAria') : t('rechercheAria')} className="pl-10" />
        </label>
        <div className="max-lg:flex-[1_1_100%] lg:w-[215px]">
          <ListeDeroulante ariaLabel={centre ? t('cours.langue') : t('filiere')} valeur={filiere} onChange={(v) => (setFiliere(v), setPage(1))} options={[{ value: 'toutes', label: centre ? t('cours.langueToutes') : t('filiereToutes') }, ...filieres.map((f) => ({ value: f, label: centre ? t('cours.langueValeur', { langue: f }) : t('filiereValeur', { filiere: f }) }))]} />
        </div>
        <div className="max-lg:flex-[1_1_100%] lg:w-[240px]">
          <ListeDeroulante ariaLabel={t('trier')} valeur={tri} onChange={(v) => setTri(TRIS.find((x) => x === v) ?? 'recent')} options={TRIS.map((x) => ({ value: x, label: t(`tris.${x}`) }))} />
        </div>
      </div>
      {filtrees.length === 0 ? (
        <div className="flex flex-col items-center gap-2 border-t border-border px-4 py-8 text-center">
          <b className="text-base text-foreground">{t('aucune')}</b>
          <Button variant="secondary" size="md" onClick={reinitialiser}>
            {t('reinitialiser')}
          </Button>
        </div>
      ) : (
        <ListeFormations lignes={visibles} duree={duree} rentree={rentree} actions={actions} centre={centre} />
      )}
      <PaginationFormations total={filtrees.length} parPage={PAR_PAGE} page={courante} onPage={setPage} centre={centre} />
    </CartePro>
  )
}
