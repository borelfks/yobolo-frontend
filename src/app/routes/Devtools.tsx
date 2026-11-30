import { Suspense, lazy } from 'react'

/** Outils de TanStack Router, en développement seulement (absents du build). */
const Outils = import.meta.env.DEV
  ? lazy(() => import('@tanstack/react-router-devtools').then((m) => ({ default: () => <m.TanStackRouterDevtools position="top-left" /> })))
  : () => null

export function Devtools() {
  return (
    <Suspense>
      <Outils />
    </Suspense>
  )
}
