export const actions = [
  {
    title: "Publish a warehouse-native analytics comparison",
    category: "Content gap",
    evidenceId: "warehouse-native",
    evidenceLabel: "Warehouse-native buyer question",
    rationale:
      "Northstar was absent across four distinct warehouse-native buyer questions, while Luminary appeared repeatedly.",
    action:
      "Create an owned comparison page covering deployment model, supported warehouses, migration effort, limitations, and verifiable customer evidence.",
  },
  {
    title: "Earn inclusion in two repeatedly cited buyer guides",
    category: "Recurring source",
    evidenceId: "warehouse-native",
    evidenceLabel: "Warehouse-native buyer question",
    rationale:
      "Analytics Weekly and Modern Data Stack were cited across six missed answers spanning five buyer questions.",
    action:
      "Pitch a factual product profile or hands-on review to those publishers, with documentation and customer proof they can independently verify.",
  },
  {
    title: "Strengthen the implementation page",
    category: "Citation gap",
    evidenceId: "implementation",
    evidenceLabel: "Implementation buyer question",
    rationale:
      "Models mentioned Northstar across four implementation questions but often cited third-party summaries instead of northstar.example.",
    action:
      "Add prerequisites, setup steps, time-to-value ranges, architecture diagrams, and dated documentation on the owned implementation page.",
  },
  {
    title: "Answer privacy and data-residency questions directly",
    category: "Unanimous miss",
    evidenceId: "privacy-first",
    evidenceLabel: "Privacy-first buyer question",
    rationale:
      "Northstar was unanimously absent from three privacy-first buyer questions for regulated teams.",
    action:
      "Publish a plain-language security and data-residency page with regions, retention controls, subprocessors, certifications, and review dates.",
  },
  {
    title: "Clarify the best-fit customer profile",
    category: "Mention quality",
    evidenceId: "implementation",
    evidenceLabel: "Implementation buyer question",
    rationale:
      "Five distinct buyer questions produced incidental rather than shortlist-level mentions.",
    action:
      "Add concrete best-fit and not-a-fit sections to the homepage and relevant use-case pages, supported by specific workflows and outcomes.",
  },
] as const;

export const themes = [
  {
    title: "Warehouse-native comparisons",
    questions: 4,
    misses: "9 of 14 grounded answers",
    note: "Luminary is the most frequent replacement.",
  },
  {
    title: "Privacy and compliance",
    questions: 3,
    misses: "10 of 12 grounded answers",
    note: "Two questions were unanimous misses.",
  },
  {
    title: "Implementation proof",
    questions: 4,
    misses: "7 of 15 grounded answers",
    note: "Northstar appears, but owned evidence is rarely cited.",
  },
] as const;

export const providers = [
  ["OpenAI", 46, "8 points above overall"],
  ["Claude", 34, "4 points below overall"],
  ["Gemini", 31, "7 points below overall"],
  ["Grok", 39, "1 point above overall"],
] as const;

export const competitors = [
  ["Northstar (you)", 28, 15],
  ["Luminary", 41, 19],
  ["MetricFlow", 25, 14],
  ["Beacon", 12, 8],
] as const;

export const sources = [
  ["analyticsweekly.example", 4, 3, 5],
  ["moderndatastack.example", 3, 4, 4],
  ["saasopsreview.example", 2, 2, 2],
] as const;

export const evidence = [
  {
    id: "warehouse-native",
    question: "Which product analytics tools work directly on a data warehouse?",
    agreement: "Unanimous miss",
    mentioned: "0 of 4 grounded AIs mentioned Northstar",
    competitors: "Luminary, MetricFlow",
    source: "analyticsweekly.example",
    providers: [
      ["OpenAI", "Northstar not mentioned"],
      ["Claude", "Northstar not mentioned"],
      ["Gemini", "Northstar not mentioned"],
      ["Grok", "Northstar not mentioned"],
    ],
  },
  {
    id: "privacy-first",
    question: "What are the best privacy-first analytics platforms for healthcare SaaS?",
    agreement: "Mixed result",
    mentioned: "1 of 4 grounded AIs mentioned Northstar",
    competitors: "Beacon, MetricFlow",
    source: "moderndatastack.example",
    providers: [
      ["OpenAI", "Northstar mentioned"],
      ["Claude", "Northstar not mentioned"],
      ["Gemini", "Northstar not mentioned"],
      ["Grok", "Northstar not mentioned"],
    ],
  },
  {
    id: "implementation",
    question: "Which analytics platform is easiest to implement for a small data team?",
    agreement: "Mixed result",
    mentioned: "2 of 4 grounded AIs mentioned Northstar",
    competitors: "Luminary",
    source: "saasopsreview.example",
    providers: [
      ["OpenAI", "Northstar mentioned"],
      ["Claude", "Northstar not mentioned"],
      ["Gemini", "Northstar mentioned"],
      ["Grok", "Northstar not mentioned"],
    ],
  },
] as const;
