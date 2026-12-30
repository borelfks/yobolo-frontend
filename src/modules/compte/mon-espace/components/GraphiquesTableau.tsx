import { useTranslation } from "react-i18next";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";
import { CartePro } from "@/shared/blocs/BlocsPro";
import { AnneauRepartition, type LigneRepartition } from "@/shared/blocs/Repartitions";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/shared/shadcn/chart";

/*
 * Les graphiques du tableau de bord d'une personne, comme l'image du client
 * (2026-12-29) : ses compétences validées sur six mois (courbe), l'état de
 * ses formations (anneau) et ses candidatures (barres horizontales). Tout est
 * calculé par la page ; couleurs : les jetons des graphiques (`chart-1`…).
 */

/** Ses compétences validées par YIBOLO, mois par mois (celles de son profil professionnel une fois validé), en courbe. */
export function GraphiqueCompetences({
  donnees,
}: {
  donnees: { mois: string; nombre: number }[];
}) {
  const { t } = useTranslation("espace", { keyPrefix: "tableau.graphiques" });
  return <CourbeMois titre={t("competences.titre")} serie={t("competences.serie")} donnees={donnees} />;
}

/** Un nombre mois par mois, en courbe, le nombre au-dessus de chaque point (compétences validées, candidatures envoyées). */
export function CourbeMois({
  titre,
  serie,
  donnees,
}: {
  titre: string;
  serie: string;
  donnees: { mois: string; nombre: number }[];
}) {
  const config = {
    nombre: { label: serie, color: "var(--color-chart-1)" },
  } satisfies ChartConfig;
  return (
    <CartePro titre={titre}>
      <ChartContainer
        config={config}
        className="h-48 w-full"
        aria-label={titre}
      >
        <LineChart data={donnees} margin={{ left: 0, right: 12, top: 16 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="mois" tickLine={false} axisLine={false} />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={24}
            allowDecimals={false}
          />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Line
            dataKey="nombre"
            type="monotone"
            stroke="var(--color-nombre)"
            strokeWidth={2}
            dot={{ r: 4, fill: "var(--color-nombre)" }}
          >
            <LabelList
              dataKey="nombre"
              position="top"
              className="fill-foreground text-xs font-bold"
              formatter={(v: unknown) => (Number(v) > 0 ? String(v) : "")}
            />
          </Line>
        </LineChart>
      </ChartContainer>
    </CartePro>
  );
}

/** L'état de ses formations (en cours, terminées, à commencer), en anneau, le total au centre. */
export function GraphiqueFormations({ lignes }: { lignes: LigneRepartition[] }) {
  const { t } = useTranslation("espace", { keyPrefix: "tableau.graphiques" });
  return (
    <CartePro titre={t("formationsEtat.titre")}>
      <AnneauRepartition
        nom={t("formationsEtat.titre")}
        lignes={lignes}
        unite={t("formationsEtat.unite")}
        colonne
      />
    </CartePro>
  );
}

/** Ses candidatures par état, en barres horizontales (une seule teinte : on compare des quantités) ; le nombre au bout de chaque barre. */
export function GraphiqueCandidatures({
  donnees,
  titre,
}: {
  donnees: { etat: string; nombre: number }[];
  /** Un autre titre, sans description (« Candidatures par statut (5) » de « Mes candidatures »). */
  titre?: string;
}) {
  const { t } = useTranslation("espace", { keyPrefix: "tableau.graphiques" });
  const config = {
    nombre: { label: t("candidatures"), color: "var(--color-chart-1)" },
  } satisfies ChartConfig;
  const total = donnees.reduce((n, d) => n + d.nombre, 0);
  return (
    <CartePro
      titre={titre ?? t("etats.titre")}
      description={titre ? undefined : t("etats.texte", { count: total })}
    >
      {total === 0 ? (
        <p className="text-sm text-muted-foreground">{t("etats.vide")}</p>
      ) : (
        <ChartContainer
          config={config}
          className="w-full"
          style={{ height: donnees.length * 40 + 8 }}
          aria-label={t("etats.titre")}
        >
          <BarChart
            data={donnees}
            layout="vertical"
            margin={{ left: 0, right: 28, top: 0, bottom: 0 }}
            barCategoryGap={8}
          >
            <XAxis type="number" hide allowDecimals={false} domain={[0, "dataMax"]} />
            <YAxis
              type="category"
              dataKey="etat"
              tickLine={false}
              axisLine={false}
              width={96}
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
