import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Carte } from '@/shared/blocs/Fiche'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/shared/shadcn/accordion'

/** Une information de la page d'une entreprise : sa clé, son icône, son titre et son contenu. */
export type InfoEntreprise = { cle: string; icone: LucideIcon; titre: string; contenu: ReactNode }

/**
 * Les informations de la page d'une entreprise (image du client : À propos,
 * Domaines d’activité, Localisation). Sur ordinateur, une carte chacune :
 * l'icône dans un rond à gauche, puis le titre et le contenu. Sur téléphone,
 * des rubriques pliables, fermées au départ (demande du 2026-12-24).
 */
export function InfosEntreprise({ infos }: { infos: InfoEntreprise[] }) {
  return (
    <>
      <div className="grid gap-3 max-sm:hidden lg:grid-cols-3">
        {infos.map(({ cle, icone: Icone, titre, contenu }) => (
          <Carte key={cle} className="flex-row items-start gap-3.5">
            <PastilleInfo icone={Icone} />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <h2 className="text-base font-bold text-foreground">{titre}</h2>
              {contenu}
            </div>
          </Carte>
        ))}
      </div>
      <Carte as="div" className="gap-0 py-0 sm:hidden">
        <Accordion type="multiple">
          {infos.map(({ cle, icone, titre, contenu }) => (
            <AccordionItem key={cle} value={cle} className="first:border-t-0">
              <AccordionTrigger niveau={2} className="items-center py-3">
                <span className="flex min-w-0 flex-1 items-center gap-3">
                  <PastilleInfo icone={icone} petite />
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

/** L'icône d'une information, dans un rond bleu pâle. */
function PastilleInfo({ icone: Icone, petite = false }: { icone: LucideIcon; petite?: boolean }) {
  return (
    <span aria-hidden className={petite ? 'grid size-8 shrink-0 place-items-center rounded-full bg-primary-tint text-primary' : 'grid size-10 shrink-0 place-items-center rounded-full bg-primary-tint text-primary'}>
      <Icone className={petite ? 'size-4' : 'size-5'} />
    </span>
  )
}
