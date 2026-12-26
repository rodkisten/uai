import { examples } from "@rodkisten/uai-ui/examples";
import { UaiProvider } from "@rodkisten/uai-ui/provider";
import { useState } from "react";

export default {
  title: "UAI / Shared Gallery",
};

export function CompleteGallery() {
  const [portal, setPortal] = useState<HTMLDivElement | null>(null);

  return (
    <div className="grid gap-6">
      <div ref={setPortal} />
      {portal && (
        <UaiProvider portalContainer={portal}>
          {examples.map((example) => {
            const Example = example.render;

            return (
              <section
                key={example.id}
                className="grid gap-4 rounded-lg border p-4"
              >
                <h2 className="font-semibold">{example.title}</h2>
                <Example />
              </section>
            );
          })}
        </UaiProvider>
      )}
    </div>
  );
}
