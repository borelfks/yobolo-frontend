import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Carte } from '@/shared/blocs/Fiche'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/shared/shadcn/accordion'
import { cn } from '@/shared/utils/cn'

/** Une rubrique : sa clé, son icône, son titre et son contenu. */
export type Rubrique = { cle: string; icone: LucideIcon; titre: string; contenu: ReactNode }

/**
 * Des rubriques d'une page (images du client : la page d'une entreprise, celle
 * d'une offre), chacune avec son icône dans un rond à gauche, puis son titre
 * et son contenu. Sur ordinateur, `cartes` : une carte chacune, trois par
 * ligne ; `liste` : une seule carte, les rubriques séparées par un filet. Sur
 * téléphone, des rubriques pliables, fermées au départ sauf `ouvertes` (demande
 * du 2026-12-24 : « La mission » d'une offre est ouverte).
 */
export function RubriquesPliables({ rubriques, disposition = 'cartes', ouvertes }: { rubriques: Rubrique[]; disposition?: 'cartes' | 'liste'; ouvertes?: string[] }) {
  if (rubriques.length === 0) return null
  return (
    <>
      {disposition === 'cartes' ? (
        <div className="grid gap-3 max-sm:hidden lg:grid-cols-3">
          {rubriques.map((r) => (
            <Carte key={r.cle} className="flex-row items-start gap-3.5">
              <Corps rubrique={r} />
            </Carte>
          ))}
        </div>
      ) : (
        <Carte className="gap-0 py-1 max-sm:hidden">
          {rubriques.map((r) => (
            <div key={r.cle} className="flex items-start gap-3.5 border-t border-border py-4 first:border-t-0">
              <Corps rubrique={r} />
            </div>
          ))}
        </Carte>
      )}
      <Carte as="div" className="gap-0 py-0 sm:hidden">
        <Accordion type="multiple" defaultValue={ouvertes}>
          {rubriques.map(({ cle, icone, titre, contenu }) => (
            <AccordionItem key={cle} value={cle} className="first:border-t-0">
              <AccordionTrigger niveau={2} className="items-center py-3">
                <span className="flex min-w-0 flex-1 items-center gap-3">
                  <Pastille icone={icone} petite />
                  {titre}
                </span>
              </AccordionTrigger>
              <AccordionContent className="flex flex-col gap-2 pl-11">{contenu}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Carte>
    </>
  )
}

/** Une rubrique dépliée : l'icône, puis le titre et le contenu. */
function Corps({ rubrique: { icone, titre, contenu } }: { rubrique: Rubrique }) {
  return (
    <>
      <Pastille icone={icone} />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <h2 className="text-base font-bold text-foreground">{titre}</h2>
        {contenu}
      </div>
    </>
  )
}

/** L'icône d'une rubrique, dans un rond bleu pâle. */
function Pastille({ icone: Icone, petite = false }: { icone: LucideIcon; petite?: boolean }) {
  return (
    <span aria-hidden className={cn('grid shrink-0 place-items-center rounded-full bg-primary-tint text-primary', petite ? 'size-8' : 'size-10')}>
      <Icone className={petite ? 'size-4' : 'size-5'} />
    </span>
  )
}

/**
 * Une carte verte avec son icône verte et son titre (images du client :
 * « Aide YIBOLO », « Profil et compétences vérifiés ») ; sur téléphone,
 * pliable et fermée au départ (demande du 2026-12-24).
 */
export function CarteVerte({ icone: Icone, titre, children }: { icone: LucideIcon; titre: string; children: ReactNode }) {
  return (
    <>
      <Carte as="div" className="gap-3 border-success-line bg-success-wash p-4 max-sm:hidden sm:p-5">
        <h2 className="flex items-center gap-2.5 text-lg font-extrabold text-foreground">
          <Icone className="size-6 shrink-0 text-success" aria-hidden />
          {titre}
        </h2>
        {children}
      </Carte>
      <Carte as="div" className="gap-0 border-success-line bg-success-wash py-0 sm:hidden">
        <Accordion type="single" collapsible>
          <AccordionItem value="carte" className="border-t-0">
            <AccordionTrigger niveau={2} className="items-center py-3.5">
              <span className="flex min-w-0 flex-1 items-center gap-2.5 text-base font-extrabold">
                <Icone className="size-5 shrink-0 text-success" aria-hidden />
                {titre}
              </span>
            </AccordionTrigger>
            <AccordionContent className="flex flex-col gap-3">{children}</AccordionContent>
          </AccordionItem>
        </Accordion>
      </Carte>
    </>
  )
}
