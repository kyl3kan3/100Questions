import Link from "next/link";

const paths = [
  {
    href: "/",
    title: "AI search visibility platform",
    description: "100 Questions — prepaid cross-model benchmarks with stored evidence.",
  },
  {
    href: "/ai-visibility",
    title: "What is AI visibility?",
    description: "Definitions, metrics, worked examples, and how visibility differs from SEO.",
  },
  {
    href: "/ai-visibility-audit",
    title: "AI visibility audit service",
    description: "Paid 100-answer benchmark across four providers with exports and actions.",
  },
  {
    href: "/ai-visibility-checker",
    title: "Free AI visibility checker",
    description: "Technical readiness scan plus a manual answer-check workflow.",
  },
  {
    href: "/ai-search-visibility-tool",
    title: "Measure cross-model visibility",
    description: "Run 25 buyer questions across four providers with answer and citation evidence.",
  },
  {
    href: "/aeo-vs-geo",
    title: "Decide between AEO, GEO, and SEO",
    description: "Compare the surfaces, inputs, metrics, and reporting jobs before naming the program.",
  },
  {
    href: "/ai-visibility-tools",
    title: "Choose an AI visibility tool category",
    description: "Route from readiness checks and templates to benchmarks, trackers, and enterprise suites.",
  },
  {
    href: "/answer-engine-optimization-tools",
    title: "Answer engine optimization tools",
    description: "Choose AEO software by workflow, cadence, evidence, and fit.",
  },
  {
    href: "/how-to-get-chatgpt-to-recommend-your-business",
    title: "How to get ChatGPT to recommend your business",
    description: "Improve the controllable inputs without promising a guaranteed mention.",
  },
] as const;

type AiVisibilityLinkClusterProps = {
  currentPath: string;
};

export function AiVisibilityLinkCluster({
  currentPath,
}: AiVisibilityLinkClusterProps) {
  return (
    <section aria-labelledby="ai-visibility-paths-heading">
      <p className="eyebrow">Related paths</p>
      <h2
        id="ai-visibility-paths-heading"
        className="mt-4 max-w-3xl text-balance text-3xl font-semibold tracking-[-0.035em] text-ink sm:text-4xl"
      >
        Continue the AI visibility workflow
      </h2>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {paths
          .filter(({ href }) => href !== currentPath)
          .slice(0, 4)
          .map(({ href, title, description }) => (
            <Link
              key={href}
              href={href}
              className="rounded-[22px] bg-white p-6 inset-ring inset-ring-line transition hover:bg-tint"
            >
              <h3 className="font-semibold text-accent">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">
                {description}
              </p>
            </Link>
          ))}
      </div>
      <p className="mt-6 max-w-3xl text-sm leading-6 text-muted">
        When you are ready to compare actual answers across four AI providers,
        review the{" "}
        <Link
          href="/ai-search-visibility-tool"
          className="text-accent underline decoration-accent/40 underline-offset-4 hover:text-blue-800"
        >
          frozen 100-answer benchmark
        </Link>
        .
      </p>
    </section>
  );
}
