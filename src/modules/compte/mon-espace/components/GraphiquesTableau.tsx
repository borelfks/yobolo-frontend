import { useTranslation } from "react-i18next";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  XAxis,
  YAxis,
} from "recharts";
import { Check } from "lucide-react";
import { CartePro } from "@/shared/blocs/BlocsPro";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/shared/shadcn/chart";
import { cn } from "@/shared/utils/cn";
import { fcfa, num } from "@/shared/utils/format";

/*
 * Les graphiques du tableau de bord d'une personne (demande du 2026-12-15 :
 * « le client aime ça ») : son activité des six derniers mois (barres
 * empilées), ses dépenses en consultations et formations (aire), ses
 * candidatures par état (barres horizontales) et la complétude de son profil
 * professionnel (jauge). Tout est calculé par la page ; les couleurs sont les
 * jetons des graphiques (`chart-1` à `chart-3`), dans un ordre fixe.
 */

/** Un mois de l'activité : candidatures envoyées, consultations, sessions de formation. */
export type MoisActivite = {
  mois: string;
  candidatures: number;
  consultations: number;
  formations: number;
};

/** L'activité des six derniers mois, en barres empilées (une couleur par genre, la légende dessous). */
export function GraphiqueActivite({ donnees }: { donnees: MoisActivite[] }) {
  const { t } = useTranslation("espace", { keyPrefix: "tableau.graphiques" });
  const config = {
    candidatures: { label: t("candidatures"), color: "var(--color-chart-1)" },
    consultations: { label: t("consultations"), color: "var(--color-chart-2)" },
    formations: { label: t("formations"), color: "var(--color-chart-3)" },
  } satisfies ChartConfig;
  const total = donnees.reduce(
    (n, m) => n + m.candidatures + m.consultations + m.formations,
    0,
  );
  return (
    <CartePro
      titre={t("activite.titre")}
      description={t("activite.texte", { count: total })}
    >
      <ChartContainer
        config={config}
        className="h-56 w-full"
        aria-label={t("activite.titre")}
      >
        <BarChart
          data={donnees}
          margin={{ left: 0, right: 4, top: 8 }}
          barCategoryGap="28%"
        >
          <CartesianGrid vertical={false} />
          <XAxis dataKey="mois" tickLine={false} axisLine={false} />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={28}
            allowDecimals={false}
          />
          <ChartTooltip content={<ChartTooltipContent />} />
          <ChartLegend content={<ChartLegendContent />} />
          <Bar
            dataKey="candidatures"
            stackId="a"
            fill="var(--color-candidatures)"
            stroke="var(--color-card)"
            strokeWidth={2}
          />
          <Bar
            dataKey="consultations"
            stackId="a"
            fill="var(--color-consultations)"
            stroke="var(--color-card)"
            strokeWidth={2}
          />
          <Bar
            dataKey="formations"
            stackId="a"
            fill="var(--color-formations)"
            stroke="var(--color-card)"
            strokeWidth={2}
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ChartContainer>
    </CartePro>
  );
}

/** Ses dépenses par mois (consultations, missions, places de formation), en aire : une seule série, le total au titre. */
export function GraphiqueDepenses({
  donnees,
}: {
  donnees: { mois: string; montant: number }[];
}) {
  const { t } = useTranslation("espace", { keyPrefix: "tableau.graphiques" });
  const config = {
    montant: { label: t("depenses.serie"), color: "var(--color-chart-1)" },
  } satisfies ChartConfig;
  const total = donnees.reduce((n, m) => n + m.montant, 0);
  return (
    <CartePro
      titre={t("depenses.titre")}
      description={t("depenses.texte", { total: fcfa(total) })}
    >
      <ChartContainer
        config={config}
        className="h-48 w-full"
        aria-label={t("depenses.titre")}
      >
        <AreaChart data={donnees} margin={{ left: 0, right: 4, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="mois" tickLine={false} axisLine={false} />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={52}
            tickFormatter={(v: number) =>
              v >= 1_000_000
                ? `${num(Math.round(v / 100_000) / 10)} M`
                : v >= 1000
                  ? `${num(Math.round(v / 1000))} k`
                  : num(v)
            }
          />
          <ChartTooltip
            content={<ChartTooltipContent formatter={(v) => fcfa(Number(v))} />}
          />
          <Area
            dataKey="montant"
            type="monotone"
            stroke="var(--color-montant)"
            fill="var(--color-montant)"
            fillOpacity={0.12}
            strokeWidth={2}
            dot={{ r: 4 }}
          />
        </AreaChart>
      </ChartContainer>
    </CartePro>
  );
}

/** Ses candidatures par état, en barres horizontales (une seule teinte : on compare des quantités) ; le nombre au bout de chaque barre. */
export function GraphiqueCandidatures({
  donnees,
}: {
  donnees: { etat: string; nombre: number }[];
}) {
  const { t } = useTranslation("espace", { keyPrefix: "tableau.graphiques" });
  const config = {
    nombre: { label: t("candidatures"), color: "var(--color-chart-1)" },
  } satisfies ChartConfig;
  const total = donnees.reduce((n, d) => n + d.nombre, 0);
  return (
    <CartePro
      titre={t("etats.titre")}
      description={t("etats.texte", { count: total })}
    >
      {total === 0 ? (
        <p className="text-sm text-muted-foreground">{t("etats.vide")}</p>
      ) : (
        <ChartContainer
          config={config}
          className="w-full"
          style={{ height: donnees.length * 34 + 8 }}
          aria-label={t("etats.titre")}
        >
          <BarChart
            data={donnees}
            layout="vertical"
            margin={{ left: 0, right: 28, top: 0, bottom: 0 }}
            barCategoryGap={6}
          >
            <XAxis type="number" hide allowDecimals={false} domain={[0, "dataMax"]} />
            <YAxis
              type="category"
              dataKey="etat"
              tickLine={false}
              axisLine={false}
              width={108}
            />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent hideLabel />}
            />
            <Bar
              dataKey="nombre"
              fill="var(--color-nombre)"
              radius={[0, 4, 4, 0]}
              minPointSize={2}
            >
              <LabelList
                dataKey="nombre"
                position="right"
                className="fill-foreground text-xs font-bold"
              />
            </Bar>
          </BarChart>
        </ChartContainer>
      )}
    </CartePro>
  );
}

/** La complétude de son profil professionnel : une jauge (le pourcentage au centre) et les étapes, faites ou non. */
export function GraphiqueProfil({
  etapes,
}: {
  etapes: { id: string; nom: string; faite: boolean }[];
}) {
  const { t } = useTranslation("espace", { keyPrefix: "tableau.graphiques" });
  const faites = etapes.filter((e) => e.faite).length;
  const pourcent = etapes.length
    ? Math.round((faites / etapes.length) * 100)
    : 0;
  const config = {
    valeur: { label: t("profil.serie"), color: "var(--color-chart-2)" },
  } satisfies ChartConfig;
  return (
    <CartePro
      titre={t("profil.titre")}
      description={t("profil.texte", { faites, total: etapes.length })}
    >
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative size-32 flex-none">
          <ChartContainer
            config={config}
            className="aspect-square size-32"
            aria-label={t("profil.aria", { pourcent })}
          >
            <RadialBarChart
              data={[{ valeur: pourcent }]}
              innerRadius={46}
              outerRadius={62}
              startAngle={90}
              endAngle={-270}
            >
              <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
              <RadialBar
                dataKey="valeur"
                fill="var(--color-valeur)"
                background={{ fill: "var(--color-muted)" }}
                cornerRadius={8}
              />
            </RadialBarChart>
          </ChartContainer>
          <b className="pointer-events-none absolute inset-0 grid place-items-center text-xl font-extrabold text-foreground">
            {pourcent} %
          </b>
        </div>
        <ul className="flex min-w-0 flex-1 flex-col gap-1">
          {etapes.map((e) => (
            <li
              key={e.id}
              className={cn(
                "flex items-center gap-2 text-meta",
                e.faite ? "text-foreground" : "text-muted-foreground",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "grid size-4 flex-none place-items-center rounded-full",
                  e.faite ? "bg-success text-white" : "border border-input",
                )}
              >
                {e.faite && <Check className="size-3" />}
              </span>
              <span className="sr-only">
                {e.faite ? t("profil.fait") : t("profil.aFaire")} :{" "}
              </span>
              {e.nom}
            </li>
          ))}
        </ul>
      </div>
    </CartePro>
  );
}
