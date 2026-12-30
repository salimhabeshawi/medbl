import { Panel } from "@/components/dashboard/parts";
import { T } from "@/components/i18n/localized";

export type GlanceFigures = { moderators: number | null; newUsers: number | null };

/** "Today at a glance", on the super admin's overview only. */
export function GlanceView({ moderators, newUsers }: GlanceFigures) {
  const figures = [
    { key: "glanceNewUsers", value: newUsers },
    { key: "glanceModerators", value: moderators },
  ];
  return (
    <section aria-labelledby="glance-heading">
      <h2 id="glance-heading" className="mb-3 text-base font-semibold">
        <T ns="Moderate" k="glanceTitle" />
      </h2>
      <Panel>
        <dl className="grid grid-cols-2 divide-x divide-border">
          {figures.map((figure) => (
            <div key={figure.key} className="flex flex-col-reverse justify-end px-5 py-4">
              <dt className="mt-0.5 text-sm text-muted-foreground">
                <T ns="Moderate" k={figure.key} />
              </dt>
              <dd className="text-2xl font-semibold tabular-nums">{figure.value ?? "–"}</dd>
            </div>
          ))}
        </dl>
      </Panel>
    </section>
  );
}
