import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Label } from '@/shared/shadcn/label'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import type { PermisCode, TypeSlug } from '@/shared/types'
import { ChampFenetre, FenetreSaisie } from '@/modules/admin/referentiels/components/Fenetres'
import { sansAccent, type OngletListe } from '@/modules/admin/referentiels/referentiels'
import { CODES_PERMIS, type ElementReferentiel } from '@/modules/admin/referentiels/listes/hooks/useReferentiel'
import { Champ, Conseil, ListeEtiquettes } from '@/shared/blocs/Formulaire'
import { ChoixApparence, type Apparence } from '@/modules/admin/referentiels/components/ChoixApparence'
import { suggestionDiplome } from '@/shared/utils/iconesFormations'

const TYPES: TypeSlug[] = ['ipes', 'cfp', 'centres-linguistiques', 'autres']

export type ValeursElement = { nom: string; types: TypeSlug[]; code?: PermisCode; apparence?: Apparence; motsCles?: string[] }

/**
 * La fenêtre « Ajouter » ou « Renommer » d'un élément de liste (le canevas ne
 * la dessine pas : même forme que « Renommer un lieu »). Domaines de formation
 * et diplômes : à quels types d'établissement les proposer. Permis : la
 * catégorie (A à E) encore libre. Diplômes : leur icône et sa couleur (montrées sur
 * la page « Diplômes » des écoles). Domaines d'activité : leurs métiers et mots liés.
 */
export function FenetreElement({
  onglet,
  element,
  elements,
  onFermer,
  onValider,
}: {
  onglet: OngletListe
  /** L'élément à renommer ; absent : ajout. */
  element?: ElementReferentiel
  elements: ElementReferentiel[]
  onFermer: () => void
  onValider: (valeurs: ValeursElement) => Promise<void>
}) {
  const { t } = useTranslation('admin-referentiels')
  const [nom, setNom] = useState(element?.nom ?? '')
  const [types, setTypes] = useState<TypeSlug[]>(TYPES)
  const libres = CODES_PERMIS.filter((c) => !elements.some((e) => e.code === c))
  const [code, setCode] = useState<PermisCode | undefined>(libres[0])
  const [erreur, setErreur] = useState('')
  const [enCours, setEnCours] = useState(false)
  // L'icône et la couleur d'un diplôme ; tant que l'admin n'en a pas choisi, celles que le nom suggère.
  const [apparence, setApparence] = useState<Apparence | null>(element?.icone ? { icone: element.icone, couleur: element.couleur ?? suggestionDiplome(element.nom).couleur } : null)
  const avecApparence = onglet === 'diplomes'
  // Un domaine d'activité : ses métiers et mots liés, qui le trouvent dans les recherches (« Comptable » → Comptabilité).
  const avecMotsCles = onglet === 'expertise'
  const [motsCles, setMotsCles] = useState<string[]>(element?.motsCles ?? [])
  const ajout = !element
  const avecTypes = ajout && onglet === 'diplomes'
  const avecCode = ajout && onglet === 'permis'

  const valider = async () => {
    const propre = nom.trim()
    if (!propre) return setErreur(t(ajout ? 'listes.erreurs.nom' : 'listes.erreurs.nouveauNom'))
    if (elements.some((e) => e.cle !== element?.cle && sansAccent(e.nom) === sansAccent(propre))) return setErreur(t('listes.erreurs.existe'))
    if (avecTypes && !types.length) return setErreur(t('listes.erreurs.types'))
    if (avecCode && !code) return setErreur(t('listes.erreurs.categorie'))
    setEnCours(true)
    try {
      await onValider({ nom: propre, types, code, apparence: avecApparence ? (apparence ?? suggestionDiplome(propre)) : undefined, motsCles: avecMotsCles ? motsCles : undefined })
    } finally {
      setEnCours(false)
    }
  }

  return (
    <FenetreSaisie
      ouverte
      onFermer={onFermer}
      titre={ajout ? t(`listes.fenetreAjout.titres.${onglet}`) : t('listes.fenetreRenommer.titre', { nom: element.nom })}
      libelleValider={t(ajout ? 'listes.fenetreAjout.valider' : 'listes.fenetreRenommer.valider')}
      onValider={() => void valider()}
      enCours={enCours}
      validerDesactive={avecCode && !libres.length}
    >
      {avecCode && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-bold">{t('listes.fenetreAjout.categorie')}</legend>
          {libres.length ? (
            <ToggleGroup type="single" variant="outline" value={code ?? ''} onValueChange={(v) => setCode(CODES_PERMIS.find((c) => c === v))} className="flex-wrap">
              {libres.map((c) => (
                <ToggleGroupItem key={c} value={c}>
                  {c}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          ) : (
            <Conseil>{t('listes.fenetreAjout.categorieAucune')}</Conseil>
          )}
        </fieldset>
      )}
      <ChampFenetre
        id="ref-nom"
        libelle={t(ajout ? 'listes.fenetreAjout.nom' : 'listes.fenetreRenommer.nom')}
        valeur={nom}
        onChange={(v) => {
          setNom(v)
          setErreur('')
        }}
        placeholder={ajout ? t(`listes.fenetreAjout.exemples.${onglet}`) : undefined}
        erreur={erreur}
        obligatoire
      />
      {avecTypes && (
        <div className="flex flex-col gap-2">
          <Label id="ref-types">{t('listes.fenetreAjout.types')}</Label>
          <ToggleGroup
            type="multiple"
            variant="outline"
            aria-labelledby="ref-types"
            value={types}
            onValueChange={(v) => {
              setTypes(TYPES.filter((x) => v.includes(x)))
              setErreur('')
            }}
            className="flex-wrap"
          >
            {TYPES.map((x) => (
              <ToggleGroupItem key={x} value={x}>
                {t(`listes.fenetreAjout.typesNoms.${x}`)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      )}
      {avecMotsCles && (
        <Champ id="ref-mots" label={t('listes.motsCles')} aide={t('listes.motsClesAide')} facultatif>
          <ListeEtiquettes id="ref-mots" valeurs={motsCles} onChange={setMotsCles} placeholder={t('listes.motsClesExemple')} />
        </Champ>
      )}
      {avecApparence && <ChoixApparence valeur={apparence ?? suggestionDiplome(nom)} nom={nom.trim()} aide={t('apparence.aideDiplome')} onChange={setApparence} />}
      <p className="text-sm text-foreground-soft">{t(ajout ? 'listes.fenetreAjout.aide' : 'listes.fenetreRenommer.texte')}</p>
    </FenetreSaisie>
  )
}
