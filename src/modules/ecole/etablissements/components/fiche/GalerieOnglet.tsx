import { createElement, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Image as ImageIcon, LayoutGrid } from 'lucide-react'
import { VisionneuseMedias, type MediaVisionneuse } from '@/shared/blocs/Visionneuse'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Carte } from '@/modules/ecole/etablissements/components/Bases'
import { TuileAlbum, TuilePhoto, TuileVideo } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { ColonneChoix } from '@/modules/ecole/etablissements/components/liste/Vues'
import { useAlbums } from '@/modules/ecole/etablissements/hooks/useAlbums'
import { iconeAlbum } from '@/modules/ecole/etablissements/schoolGalerie'

/**
 * L'onglet « Galerie » d'une école (maquette « Galerie de l'établissement »,
 * 2026-12-21) : à gauche la colonne des albums (« Toutes les photos » puis
 * chaque album, son icône et son nombre ; une liste déroulante sur
 * téléphone) et, dessous, `cotes` (la carte de contact : rien ne disparaît) ;
 * à droite, les albums en grandes vignettes, ou les photos et vidéos de
 * l'album choisi (`?album=`), qui s'ouvrent dans la visionneuse.
 */
export function GalerieOnglet({ id, nom, pour, titre, intro, vide, cotes }: { id: string; nom: string; pour: 'etablissement' | 'auto-ecole'; titre: string; intro: string; vide: string; cotes?: ReactNode }) {
  const { t } = useTranslation('schools')
  const albums = useAlbums(id, pour)
  const [params, setParams] = useParametresRecherche()
  const [vue, setVue] = useState<number | null>(null)
  const choisi = albums.find((a) => a.id === params.get('album'))
  const total = albums.reduce((n, a) => n + a.medias.length, 0)
  const choisir = (album: string) =>
    setParams(
      (p) => {
        if (album) p.set('album', album)
        else p.delete('album')
        return p
      },
      { replace: true },
    )
  const elements: MediaVisionneuse[] = (choisi?.medias ?? []).map((m) => ({ src: m.src, alt: choisi?.nom ?? nom, video: m.video }))
  return (
    <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-4 lg:gap-y-4">
      <div className="lg:col-start-1 lg:row-start-1">
        <ColonneChoix
          titre={titre}
          intro={intro}
          icone={ImageIcon}
          tous={t('fiche.galerie.toutes')}
          iconeTous={LayoutGrid}
          valeur={choisi?.id ?? ''}
          total={total}
          groupes={[{ options: albums.map((a) => ({ valeur: a.id, libelle: a.nom, nombre: a.medias.length, icone: iconeAlbum(a.nom), pastille: 'text-primary' })) }]}
          onChange={choisir}
        />
      </div>
      <div className="flex min-w-0 flex-col gap-3 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <h2 className="flex items-center gap-2.5 px-4 text-xl font-extrabold text-foreground sm:px-0.5">
          {createElement(choisi ? iconeAlbum(choisi.nom) : ImageIcon, { className: 'size-6 shrink-0 text-primary', 'aria-hidden': true })}
          {choisi ? t('fiche.galerie.titreAlbum', { nom: choisi.nom, n: choisi.medias.length }) : t('fiche.galerie.titreToutes', { n: total })}
        </h2>
        {albums.length === 0 ? (
          <Carte>
            <p className="py-4 text-sm text-muted-foreground">{vide}</p>
          </Carte>
        ) : choisi ? (
          <div className="grid grid-cols-2 gap-2.5 px-4 sm:grid-cols-3 sm:gap-3 sm:px-0">
            {choisi.medias.map((m, i) =>
              m.video ? (
                <TuileVideo key={m.id} src={m.src} titre={t('fiche.galerie.media', { nom: choisi.nom, n: i + 1 })} legende={false} onClick={() => setVue(i)} className="h-[150px] sm:h-[190px]" />
              ) : (
                <TuilePhoto key={m.id} src={m.src} libelle={t('fiche.galerie.media', { nom: choisi.nom, n: i + 1 })} onClick={() => setVue(i)} className="h-[150px] sm:h-[190px]" />
              ),
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 px-4 sm:grid-cols-2 sm:gap-3 sm:px-0 xl:grid-cols-3">
            {albums.map((a) => {
              const couverture = a.medias.find((m) => !m.video) ?? a.medias[0]!
              return (
                <TuileAlbum
                  key={a.id}
                  couverture={couverture.src}
                  video={couverture.video}
                  nom={a.nom}
                  icone={iconeAlbum(a.nom)}
                  nombre={a.medias.length}
                  libelle={t('fiche.galerie.album', { nom: a.nom, count: a.medias.length })}
                  onClick={() => choisir(a.id)}
                  className="h-[180px] sm:h-[200px]"
                />
              )
            })}
          </div>
        )}
      </div>
      {cotes && <div className="flex min-w-0 flex-col gap-2 lg:col-start-1 lg:row-start-2 lg:gap-4">{cotes}</div>}
      <VisionneuseMedias medias={elements} index={vue} onClose={() => setVue(null)} />
    </div>
  )
}
