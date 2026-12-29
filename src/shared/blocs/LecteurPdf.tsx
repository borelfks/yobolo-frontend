import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FileText } from 'lucide-react'
import { Skeleton } from '@/shared/shadcn/skeleton'

/**
 * Un PDF lu dans YIBOLO, page par page (PDF.js de Mozilla, chargé seulement à
 * l'ouverture d'un PDF) : le même rendu sur ordinateur et sur téléphone, sans
 * le lecteur du navigateur ni ses boutons (demande du 2026-12-28). Chaque page
 * prend la largeur disponible, avec « Page 1 sur 3 » dessous.
 */
export function LecteurPdf({ donnees, nom }: { donnees: Blob; nom: string }) {
  const { t } = useTranslation()
  const pages = useRef<HTMLDivElement>(null)
  const [etat, setEtat] = useState<'chargement' | 'pret' | 'erreur'>('chargement')
  useEffect(() => {
    let actif = true
    const conteneur = pages.current
    const lire = async () => {
      const pdfjs = await import('pdfjs-dist')
      const { default: worker } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
      pdfjs.GlobalWorkerOptions.workerSrc = worker
      const pdf = await pdfjs.getDocument({ data: new Uint8Array(await donnees.arrayBuffer()) }).promise
      if (!actif || !conteneur) return
      conteneur.replaceChildren()
      const largeur = conteneur.clientWidth || 800
      const ratio = window.devicePixelRatio || 1
      for (let n = 1; n <= pdf.numPages; n++) {
        const page = await pdf.getPage(n)
        if (!actif) return
        const vue = page.getViewport({ scale: largeur / page.getViewport({ scale: 1 }).width })
        const toile = document.createElement('canvas')
        toile.width = Math.floor(vue.width * ratio)
        toile.height = Math.floor(vue.height * ratio)
        toile.style.width = '100%'
        toile.className = 'block rounded-md bg-card shadow-floating'
        toile.setAttribute('aria-label', t('lecteurPdf.page', { n, total: pdf.numPages, nom }))
        toile.setAttribute('role', 'img')
        const legende = document.createElement('p')
        legende.className = 'text-center text-xs font-semibold text-muted-foreground'
        legende.textContent = t('lecteurPdf.page', { n, total: pdf.numPages, nom: '' }).trim()
        const bloc = document.createElement('div')
        bloc.className = 'flex flex-col gap-1.5'
        bloc.append(toile, legende)
        conteneur.append(bloc)
        const contexte = toile.getContext('2d')
        if (contexte) await page.render({ canvasContext: contexte, viewport: vue, transform: ratio !== 1 ? [ratio, 0, 0, ratio, 0, 0] : undefined }).promise
        if (n === 1 && actif) setEtat('pret')
      }
      if (actif) setEtat('pret')
    }
    lire().catch((err) => {
      console.error(err)
      if (actif) setEtat('erreur')
    })
    return () => {
      actif = false
    }
  }, [donnees, nom, t])
  return (
    <div className="flex w-full flex-col gap-4">
      {etat === 'chargement' && (
        <div role="status" aria-label={t('loading')} className="flex flex-col gap-1.5">
          <Skeleton className="aspect-[1/1.414] w-full rounded-md" />
        </div>
      )}
      {etat === 'erreur' && (
        <p className="flex items-center gap-3 rounded-lg border border-border bg-card p-5 text-sm text-foreground-soft">
          <FileText className="size-6 shrink-0 text-primary" aria-hidden />
          {t('lecteurPdf.erreur')}
        </p>
      )}
      <div ref={pages} className="flex flex-col gap-5" />
    </div>
  )
}
