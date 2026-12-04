import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { isToday, isYesterday } from 'date-fns'
import { ArrowRight, History, Mail, SquarePen, TextAlignStart, X } from 'lucide-react'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { useConversationAide } from '@/modules/pages/hooks/useConversationAide'
import { QUESTIONS_AIDE, SUGGESTIONS_PAR_DEFAUT, suggestionsPour } from '@/modules/pages/pagesContenu'
import { SymboleYibolo } from '@/shared/blocs/Marque'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import type { MessageAssistance } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { formaterDate, jourISO, versDate } from '@/shared/utils/dates'
import { ROUTES } from '@/shared/utils/routes'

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

/**
 * Un message : la personne à droite (bleu YIBOLO), l'assistant à gauche (gris) ;
 * l'heure dessous. Sans réponse toute prête, « Écrire à l'assistance YIBOLO »
 * mène au formulaire de la page Aide et contact, la question déjà écrite.
 */
function Message({ m, deroule, onFinDeroulement, onFermer }: { m: MessageAssistance; deroule: boolean; onFinDeroulement: () => void; onFermer: () => void }) {
  const { t } = useTranslation('pages', { keyPrefix: 'bulle.chat' })
  const moi = m.auteur === 'moi'
  return (
    <li className={cn('flex gap-2.5', moi ? 'justify-end' : 'items-start')}>
      {!moi && <Avatar />}
      <div className={cn('flex max-w-[80%] flex-col gap-1', moi && 'items-end')}>
        <p className={cn('rounded-xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line', moi ? 'bg-primary text-primary-foreground' : 'bg-secondary text-foreground')}>
          {deroule ? <TexteDeroule texte={m.texte} onFin={onFinDeroulement} /> : m.texte}
        </p>
        {m.question && !deroule && (
          <Button asChild size="md" className="mt-1 self-start">
            <Lien to={`${ROUTES.help}?${new URLSearchParams({ question: m.question }).toString()}#aide-contact`} onClick={onFermer}>
              <Mail aria-hidden />
              {t('ecrireAssistance')}
            </Lien>
          </Button>
        )}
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

type IdQuestion = (typeof QUESTIONS_AIDE)[number]['id']

/**
 * Le menu du chat (« Comment puis-je vous aider ? ») : trois questions
 * fréquentes, sur toute la largeur ; la question choisie s'écrit dans la
 * conversation et reçoit sa réponse.
 */
function MenuAide({ questions, onFaq }: { questions: IdQuestion[]; onFaq: (id: IdQuestion) => void }) {
  const { t } = useTranslation('pages')
  return (
    <li className="flex flex-col gap-2 pt-1">
      <p className="text-xs font-extrabold tracking-[0.06em] text-muted-foreground uppercase">{t('bulle.menu.titre')}</p>
      {questions.map((id) => (
        <Button
          key={id}
          variant="outline"
          onClick={() => onFaq(id)}
          className="h-auto min-h-11 w-full justify-start rounded-md border-border bg-card px-4 py-2.5 text-left text-sm font-medium whitespace-normal text-foreground hover:border-primary hover:bg-primary-wash"
        >
          {t(`aide.faq.${id}.q`)}
        </Button>
      ))}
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
 * réponse toute prête, l'assistant propose d'écrire à l'assistance YIBOLO.
 */
export function ChatAide({ chemin, titreId, onFermer }: { chemin: string; titreId: string; onFermer: () => void }) {
  const { t } = useTranslation('pages')
  const c = useConversationAide()
  const [texte, setTexte] = useState('')
  const [menu, setMenu] = useState(true)
  const fin = useRef<HTMLDivElement>(null)
  const champ = useRef<HTMLInputElement>(null)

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
  const occupe = c.ecrit || Boolean(c.aDerouler)
  // Les trois questions du menu : celles de cette page d'abord, sans celles déjà posées (ni celles de l'espace pro pour une personne).
  const { account } = useSession()
  const posees = new Set(c.messages.filter((m) => m.auteur === 'moi').map((m) => m.texte))
  const questions = [...new Set<IdQuestion>([...suggestionsPour(chemin), ...SUGGESTIONS_PAR_DEFAUT, ...QUESTIONS_AIDE.map((q) => q.id)])]
    .filter((id) => (QUESTIONS_AIDE.find((q) => q.id === id)?.theme !== 'pro' || account?.ecoleId) && !posees.has(t(`aide.faq.${id}.q`)))
    .slice(0, 3)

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
              <Message m={m} deroule={m.id === c.aDerouler} onFinDeroulement={c.finDeroulement} onFermer={onFermer} />
            </Fragment>
          ))}
          {c.ecrit && <EnTrainDEcrire />}
          {menu && !occupe && (
            <MenuAide questions={questions} onFaq={(id) => void c.poserFaq(id).then(apresQuestion)} />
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
          <Button type="submit" size="icon" aria-label={t('bulle.chat.envoyer')} disabled={!texte.trim() || c.ecrit} className="size-9 shrink-0 rounded-md disabled:not-aria-busy:border-primary-soft disabled:not-aria-busy:bg-primary-soft disabled:not-aria-busy:text-primary">
            <ArrowRight aria-hidden />
          </Button>
        </form>
        <p className="text-center text-xs text-muted-foreground">{t('bulle.note')}</p>
      </div>
    </div>
  )
}
