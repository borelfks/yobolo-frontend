import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate } from '@tanstack/react-router'
import { isToday, isYesterday } from 'date-fns'
import { ArrowRight, ChevronLeft, ChevronRight, History, SquarePen, TextAlignStart, X } from 'lucide-react'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { useConversationAide } from '@/modules/pages/hooks/useConversationAide'
import { QUESTIONS_AIDE, THEMES_AIDE, type ThemeAide } from '@/modules/pages/pagesContenu'
import { SymboleYibolo } from '@/shared/blocs/Marque'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import type { MessageAssistance } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { formaterDate, jourISO, versDate } from '@/shared/utils/dates'
import { ROUTES } from '@/shared/utils/routes'

/** Un contact laissé par un visiteur : un e-mail ou un numéro de téléphone (clé du message d'erreur). */
const schemaContact = z.object({ contact: z.string().trim().regex(/^(\S+@\S+\.\S+|[+\d][\d\s]{7,})$/, 'contactErreur') })


/** Le petit rond de l'assistant, à gauche de ses messages. */
function Avatar() {
  return (
    <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-soft">
      <SymboleYibolo className="size-5" />
    </span>
  )
}

/** Le texte d'une réponse qui se déroule, comme si quelqu'un l'écrivait (instantané si l'on a demandé moins d'animations). */
function TexteDeroule({ texte, onFin }: { texte: string; onFin: () => void }) {
  const [n, setN] = useState(() => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? texte.length : 0))
  const fin = useRef(onFin)
  useEffect(() => {
    fin.current = onFin
  })
  useEffect(() => {
    if (n >= texte.length) {
      fin.current()
      return
    }
    const minuteur = window.setTimeout(() => setN((x) => Math.min(texte.length, x + 3)), 16)
    return () => window.clearTimeout(minuteur)
  }, [n, texte.length])
  return <>{texte.slice(0, n)}</>
}

/** Le trait qui sépare les jours : « Aujourd’hui », « Hier » ou la date. */
function Jour({ le }: { le: string }) {
  const { t } = useTranslation('pages', { keyPrefix: 'bulle' })
  const d = versDate(le)
  return (
    <li className="flex items-center gap-3 text-xs font-bold text-subtle-foreground">
      <span aria-hidden className="h-px flex-1 bg-border" />
      {isToday(d) ? t('aujourdhui') : isYesterday(d) ? t('hier') : formaterDate(d, 'longueSimple')}
      <span aria-hidden className="h-px flex-1 bg-border" />
    </li>
  )
}

/** Un message : la personne à droite (bleu YIBOLO), YIBOLO à gauche (assistant en gris, équipe en bleu pâle avec son nom) ; l'heure dessous. */
function Message({ m, deroule, onFinDeroulement }: { m: MessageAssistance; deroule: boolean; onFinDeroulement: () => void }) {
  const { t } = useTranslation('pages', { keyPrefix: 'bulle.chat' })
  const moi = m.auteur === 'moi'
  return (
    <li className={cn('flex gap-2.5', moi ? 'justify-end' : 'items-start')}>
      {!moi && <Avatar />}
      <div className={cn('flex max-w-[80%] flex-col gap-1', moi && 'items-end')}>
        {m.auteur === 'equipe' && (
          <span className="flex items-center gap-1.5 text-xs font-bold text-primary-strong">
            {t('equipeNom', { nom: m.par ?? '' })}
          </span>
        )}
        <p
          className={cn(
            'rounded-xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line',
            moi && 'bg-primary text-primary-foreground',
            m.auteur === 'assistant' && 'bg-secondary text-foreground',
            m.auteur === 'equipe' && 'border border-primary-line bg-primary-wash text-foreground',
          )}
        >
          {deroule ? <TexteDeroule texte={m.texte} onFin={onFinDeroulement} /> : m.texte}
        </p>
        <time dateTime={m.le} className="px-0.5 text-xs font-bold text-subtle-foreground">
          {formaterDate(m.le, 'heure')}
        </time>
      </div>
    </li>
  )
}

/** « YIBOLO écrit… » : trois points qui sautent. */
function EnTrainDEcrire() {
  const { t } = useTranslation('pages', { keyPrefix: 'bulle.chat' })
  return (
    <li className="flex items-start gap-2.5">
      <Avatar />
      <span role="status" aria-label={t('ecrit')} className="flex items-center gap-1 rounded-xl bg-secondary px-4 py-3.5">
        {[0, 150, 300].map((d) => (
          <span key={d} aria-hidden className="size-2 animate-bounce rounded-full bg-subtle-foreground motion-reduce:animate-none" style={{ animationDelay: `${d}ms` }} />
        ))}
      </span>
    </li>
  )
}

/** Une ligne du menu « Comment puis-je vous aider ? » : bordée, sur toute la largeur, une flèche si elle ouvre une sous-liste. */
function Choix({ children, onClick, sousListe = false, retour = false }: { children: ReactNode; onClick: () => void; sousListe?: boolean; retour?: boolean }) {
  return (
    <Button
      variant="outline"
      onClick={onClick}
      className={cn('h-auto min-h-11 w-full justify-between rounded-md border-border bg-card px-4 py-2.5 text-left text-sm font-medium whitespace-normal text-foreground hover:border-primary hover:bg-primary-wash', retour && 'justify-start gap-1.5 text-muted-foreground')}
    >
      {retour && <ChevronLeft aria-hidden />}
      <span className={cn(!retour && 'flex-1')}>{children}</span>
      {sousListe && <ChevronRight className="text-muted-foreground" aria-hidden />}
    </Button>
  )
}

type Niveau = 'principal' | 'themes' | ThemeAide

/**
 * Le menu du chat (« Comment puis-je vous aider ? ») : questions fréquentes
 * par thème (sous-listes), aller aux écoles ou aux auto-écoles, ses favoris
 * ou son espace professionnel, parler à un membre de l'équipe, la page d'aide.
 */
function MenuAide({ onFaq, onEquipe, onAller }: { onFaq: (id: (typeof QUESTIONS_AIDE)[number]['id']) => void; onEquipe: () => void; onAller: (vers: string) => void }) {
  const { t } = useTranslation('pages')
  const { account } = useSession()
  const [niveau, setNiveau] = useState<Niveau>('principal')
  const ecole = Boolean(account?.ecoleId)
  return (
    <li className="flex flex-col gap-2 pt-1">
      <p className="text-xs font-extrabold tracking-[0.06em] text-muted-foreground uppercase">{t('bulle.menu.titre')}</p>
      {niveau === 'principal' && (
        <>
          <Choix sousListe onClick={() => setNiveau('themes')}>
            {t('bulle.menu.faq')}
          </Choix>
          <Choix onClick={() => onAller(ROUTES.schools)}>{t('bulle.menu.ecoles')}</Choix>
          <Choix onClick={() => onAller(ROUTES.drivingSchools)}>{t('bulle.menu.autoEcoles')}</Choix>
          {account && <Choix onClick={() => onAller(ecole ? ROUTES.pro.root : ROUTES.favorites)}>{ecole ? t('bulle.menu.pro') : t('bulle.menu.favoris')}</Choix>}
          <Choix onClick={onEquipe}>{t('bulle.menu.equipe')}</Choix>
          <Choix onClick={() => onAller(ROUTES.help)}>{t('bulle.menu.aide')}</Choix>
        </>
      )}
      {niveau === 'themes' && (
        <>
          <Choix retour onClick={() => setNiveau('principal')}>
            {t('bulle.menu.retour')}
          </Choix>
          {THEMES_AIDE.filter((th) => th !== 'pro' || ecole).map((th) => (
            <Choix key={th} sousListe onClick={() => setNiveau(th)}>
              {t(`aide.themes.${th}`)}
            </Choix>
          ))}
        </>
      )}
      {niveau !== 'principal' && niveau !== 'themes' && (
        <>
          <Choix retour onClick={() => setNiveau('themes')}>
            {t(`aide.themes.${niveau}`)}
          </Choix>
          {QUESTIONS_AIDE.filter((q) => q.theme === niveau).map((q) => (
            <Choix key={q.id} onClick={() => onFaq(q.id)}>
              {t(`aide.faq.${q.id}.q`)}
            </Choix>
          ))}
        </>
      )}
    </li>
  )
}

/** Le visiteur laisse son e-mail ou son téléphone pour être prévenu de la réponse de l'équipe. */
function LaisserContact({ onEnvoyer }: { onEnvoyer: (contact: string) => Promise<void> }) {
  const { t } = useTranslation('pages', { keyPrefix: 'bulle.chat' })
  const { register, handleSubmit, formState } = useForm({ resolver: zodResolver(schemaContact), defaultValues: { contact: '' } })
  const erreur = formState.errors.contact?.message
  return (
    <li className="ml-[42px]">
      <form noValidate onSubmit={(e) => void handleSubmit((v) => onEnvoyer(v.contact.trim()))(e)} className="flex flex-col gap-1.5 rounded-md border border-border bg-card p-3">
        <label htmlFor="bulle-contact" className="text-meta font-bold text-foreground">
          {t('contact')}
        </label>
        <div className="flex gap-2">
          <Input id="bulle-contact" autoComplete="email" placeholder={t('contactExemple')} aria-invalid={!!erreur || undefined} className="h-10" {...register('contact')} />
          <Button type="submit" size="md" loading={formState.isSubmitting}>
            {t('contactEnvoyer')}
          </Button>
        </div>
        {erreur && <p className="text-xs text-destructive">{t('contactErreur')}</p>}
      </form>
    </li>
  )
}

/** Un bouton d'icône de l'en-tête du chat. */
function BoutonEntete({ libelle, onClick, actif = false, children }: { libelle: string; onClick: () => void; actif?: boolean; children: ReactNode }) {
  return (
    <Button variant="ghost" size="icon-sm" aria-label={libelle} aria-pressed={actif || undefined} title={libelle} onClick={onClick} className={cn('text-muted-foreground hover:text-foreground', actif && 'bg-primary-soft text-primary')}>
      {children}
    </Button>
  )
}

/**
 * Le chat de la bulle d'aide : en-tête (assistant YIBOLO, menu, nouvelle
 * conversation, historique, fermer), conversation (questions à droite,
 * réponses à gauche, « YIBOLO écrit… » puis la réponse qui se déroule), menu
 * « Comment puis-je vous aider ? », champ de saisie et petite note. Sans
 * réponse toute prête, la demande part à l'équipe, dont la réponse arrive ici.
 */
export function ChatAide({ chemin, titreId, onFermer }: { chemin: string; titreId: string; onFermer: () => void }) {
  const { t } = useTranslation('pages')
  const navigate = useNavigate()
  const c = useConversationAide(chemin)
  const [texte, setTexte] = useState('')
  // Une réponse de l'équipe à lire : pas de menu tout de suite (il la pousserait hors de vue).
  const [menu, setMenu] = useState(() => !c.messages.some((m) => m.auteur === 'equipe' && !m.lu))
  const fin = useRef<HTMLDivElement>(null)
  const champ = useRef<HTMLInputElement>(null)

  // Une seule fois, à l'ouverture : les réponses de l'équipe sont lues.
  const marquer = useRef(c.marquerLu)
  useEffect(() => {
    void marquer.current()
  }, [])
  useEffect(() => {
    fin.current?.scrollIntoView({ block: 'end', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [c.messages.length, c.ecrit, c.aDerouler, menu])

  const apresQuestion = () => {
    setMenu(true)
    champ.current?.focus()
  }
  const envoyer = (question: string) => {
    setTexte('')
    void c.envoyer(question).then(apresQuestion)
  }
  const aller = (vers: string) => {
    onFermer()
    void navigate({ href: vers })
  }
  const occupe = c.ecrit || Boolean(c.aDerouler)

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-card">
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary-soft">
          <SymboleYibolo className="size-7" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 id={titreId} className="truncate text-base font-extrabold text-foreground">
            {t('bulle.titre')}
          </h2>
          <span className="text-xs leading-snug text-muted-foreground">{t('bulle.sousTitre')}</span>
        </div>
        <BoutonEntete libelle={t('bulle.icones.menu')} actif={menu} onClick={() => setMenu((m) => !m)}>
          <TextAlignStart aria-hidden />
        </BoutonEntete>
        <BoutonEntete
          libelle={t('bulle.icones.nouvelle')}
          onClick={() => {
            c.nouvelleConversation()
            setMenu(true)
          }}
        >
          <SquarePen aria-hidden />
        </BoutonEntete>
        <BoutonEntete libelle={t('bulle.icones.historique')} actif={c.historique} onClick={c.basculerHistorique}>
          <History aria-hidden />
        </BoutonEntete>
        <BoutonEntete libelle={t('bulle.icones.fermer')} onClick={onFermer}>
          <X aria-hidden />
        </BoutonEntete>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <ol role="log" aria-live="polite" aria-label={t('bulle.conversation')} className="flex flex-col gap-3.5">
          {c.historique && <li className="text-center text-xs font-bold text-muted-foreground">{c.aDesAnciens ? t('bulle.historiqueTitre') : t('bulle.historiqueVide')}</li>}
          {c.messages.length === 0 && (
            <li className="flex items-start gap-2.5">
              <Avatar />
              <p className="max-w-[80%] rounded-xl bg-secondary px-3.5 py-2.5 text-sm leading-relaxed text-foreground">{t('bulle.chat.accueil')}</p>
            </li>
          )}
          {c.messages.map((m, i) => (
            <Fragment key={m.id}>
              {(i === 0 || jourISO(c.messages[i - 1].le) !== jourISO(m.le)) && <Jour le={m.le} />}
              <Message m={m} deroule={m.id === c.aDerouler} onFinDeroulement={c.finDeroulement} />
            </Fragment>
          ))}
          {c.ecrit && <EnTrainDEcrire />}
          {c.contactManquant && !occupe && <LaisserContact onEnvoyer={c.laisserContact} />}
          {menu && !occupe && !c.contactManquant && (
            <MenuAide
              onFaq={(id) => void c.poserFaq(id).then(apresQuestion)}
              onEquipe={() => {
                setMenu(false)
                void c.parlerEquipe().then(() => champ.current?.focus())
              }}
              onAller={aller}
            />
          )}
        </ol>
        <div ref={fin} />
      </div>

      <div className="flex flex-col gap-2 border-t border-border px-4 pt-3 pb-2.5">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (texte.trim()) envoyer(texte)
          }}
          className="flex items-center gap-2 rounded-md border border-input bg-card py-1 pr-1 pl-3 focus-within:outline-2 focus-within:outline-ring"
        >
          <Input
            ref={champ}
            value={texte}
            onChange={(e) => {
              setTexte(e.target.value)
              if (e.target.value) setMenu(false)
            }}
            aria-label={t('bulle.chat.placeholder')}
            placeholder={t('bulle.chat.placeholder')}
            maxLength={500}
            className="h-10 min-w-0 flex-1 border-0 bg-transparent px-0 focus-visible:outline-none"
          />
          <Button type="submit" size="icon" aria-label={t('bulle.chat.envoyer')} disabled={!texte.trim() || c.ecrit} className="size-9 shrink-0 rounded-md disabled:bg-primary-soft disabled:text-primary disabled:opacity-100">
            <ArrowRight aria-hidden />
          </Button>
        </form>
        <p className="text-center text-legende font-bold tracking-[0.04em] text-muted-foreground uppercase">
          {t('bulle.note')}{' '}
          <Lien to={ROUTES.terms} onClick={onFermer} className="text-muted-foreground underline">
            {t('bulle.conditions')}
          </Lien>
        </p>
      </div>
    </div>
  )
}
