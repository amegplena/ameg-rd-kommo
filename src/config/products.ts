export type Source = "Site" | "Landing Page" | "Meta Ads" | "WhatsApp" | "RD Station";

export type Modality = "Presencial" | "EAD";

export type ProductRoute = {
  product: string;
  modality?: Modality;
  source: Source;
  pipelineName: string;
  // Vazio: primeira etapa do funil (sem "Incoming leads" nem etapas fechadas).
  stageName?: string;
  tags: string[];
  responsibleUserId?: number;
};

// Funil padrão da AMEG: "Funil Tempo Med", etapa "NOVOS LEADS RD" (conferidos na Kommo em 10/12/2026).
// Se a etapa não existir, o lead entra na primeira etapa do funil (sem "Leads de entrada" nem fechadas).
const pipelineName = process.env.KOMMO_PIPELINE_NAME || "Funil Tempo Med";
const stageName = process.env.KOMMO_ENTRY_STAGE_NAME?.trim() || "NOVOS LEADS RD";
const responsibleUserId = positiveInteger(process.env.KOMMO_RESPONSIBLE_USER_ID || "");

// Rota padrão: qualquer conversão não reconhecida cai aqui, para nenhum lead se perder.
export const defaultRouteKey = "ameg-geral";

// LP de curso: o nome do curso vira o campo Curso e a primeira tag.
// A modalidade (Presencial/EAD) entra como segunda tag e no campo "Modalidade", quando existir.
function lpRoute(product: string, modality?: Modality): ProductRoute {
  return {
    product,
    ...(modality ? { modality } : {}),
    source: "Landing Page",
    pipelineName,
    ...(stageName ? { stageName } : {}),
    tags: modality ? [product, modality] : [product],
  };
}

// Cursos reconhecidos pelo nome da conversão, mesmo que o RD use outro texto
// (ex.: "pos-gestao-ead", "Pós Gestão - Presencial").
// "words" aceita expressões de mais de uma palavra (sem acento, minúsculas);
// "onlyModality" vale quando o curso só tem uma modalidade.
// TODO AMEG: cadastrar os cursos da AMEG. Exemplo:
//   { product: "Pós Exemplo", words: ["exemplo"], onlyModality: "EAD" },
export const courseKeywords: Array<{ product: string; words: string[]; onlyModality?: Modality }> = [];

export function modalityFromText(text: string): Modality | undefined {
  const words = normalize(text).split(" ");
  if (words.includes("presencial")) return "Presencial";
  if (words.includes("ead") || words.includes("online") || words.includes("distancia")) return "EAD";
  return undefined;
}

export function courseFromText(text: string, courses = courseKeywords) {
  const padded = ` ${normalize(text)} `;
  const matches = courses.filter((course) => course.words.some((word) => padded.includes(` ${word} `)));
  return matches.length === 1 ? matches[0] : undefined;
}

function normalize(value: string): string {
  return value.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9]+/g, " ").trim().toLowerCase();
}

function tempoMedRoute(tags: string[]): ProductRoute {
  return {
    product: "Tempo Med",
    source: "RD Station",
    pipelineName,
    ...(stageName ? { stageName } : {}),
    tags,
  };
}

export const productRoutes: Record<string, ProductRoute> = {
  [defaultRouteKey]: {
    product: "AMEG",
    source: "RD Station",
    pipelineName,
    ...(stageName ? { stageName } : {}),
    tags: ["AMEG"],
  },
  // Automações do RD que mandam tudo para o funil Tempo Med (10/12/2026, pedido do Rodrigo).
  // Uma rota por conta do RD, para saber pela tag de onde veio o lead (sem a tag "RD", pedido de 10/12/2026).
  "tempo-med": tempoMedRoute(["Tempo Med"]),
  "tempo-med-ameg": tempoMedRoute(["Tempo Med", "RD AMEG"]),
  // TODO AMEG: rotas fixas por LP, se precisar (/api/webhooks/rd/<rota>/<segredo>), ex.:
  // "lp-pos-exemplo": lpRoute("Pós Exemplo"),
};

// Rota conhecida (cadastrada ou curso reconhecido pelo nome), sem cair na rota padrão.
export function findRoute(eventIdentifier: string): ProductRoute | undefined {
  const route = productRoutes[eventIdentifier.trim()] ?? lpRouteFromText(eventIdentifier);
  if (!route) return undefined;
  return withResponsible(route);
}

// Rota usada na sincronização: conversão não reconhecida vai para a rota ameg-geral.
export function routeForEvent(eventIdentifier: string): ProductRoute {
  return findRoute(eventIdentifier) ?? withResponsible(productRoutes[defaultRouteKey]);
}

function withResponsible(route: ProductRoute): ProductRoute {
  return { ...route, responsibleUserId: route.responsibleUserId ?? responsibleUserId };
}

// Conversões das LPs por modalidade (e qualquer nome que cite o curso): o curso
// sai das palavras-chave e a modalidade de "presencial" ou "ead" no nome.
export function lpRouteFromText(eventIdentifier: string, courses = courseKeywords): ProductRoute | undefined {
  const course = courseFromText(eventIdentifier, courses);
  if (!course) return undefined;
  return lpRoute(course.product, course.onlyModality ?? modalityFromText(eventIdentifier));
}

function positiveInteger(value: string): number | undefined {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}
