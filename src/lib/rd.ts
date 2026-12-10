import { normalizeBrazilPhone, normalizeEmail } from "@/lib/normalize";

export type RdWebhook = {
  event_type?: string;
  entity_type?: string;
  event_identifier?: string;
  timestamp?: string;
  event_timestamp?: string;
  contact?: Record<string, unknown>;
  [key: string]: unknown;
};

export type ParsedRdConversion = {
  eventIdentifier: string;
  eventTimestamp?: string;
  rdContactUuid?: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  city?: string;
  state?: string;
  origin?: unknown;
  tags: string[];
  customFields: Record<string, unknown>;
  rawKeys: string[];
  // Nome real da conversão no RD, quando a rota da automação é que define o destino.
  conversionName?: string;
};

const standardContactKeys = new Set([
  "uuid", "email", "name", "job_title", "bio", "website", "personal_phone",
  "mobile_phone", "city", "state", "facebook", "linkedin", "twitter", "tags",
  "company", "company_name", "empresa", "lifecycle_stage", "opportunity", "contact_owner_email", "interest",
  "fit", "origin", "legal_bases",
  "id", "created_at", "user", "first_conversion", "last_conversion",
  "number_conversions", "custom_fields",
]);

export function parseRdWebhook(body: unknown): ParsedRdConversion {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("Payload do RD deve ser um objeto JSON.");
  }

  const payload = body as RdWebhook;
  const contact = payload.contact;
  if (!contact || typeof contact !== "object" || Array.isArray(contact)) {
    throw new Error("Payload do RD sem o objeto contact.");
  }

  const eventIdentifier = String(payload.event_identifier ?? "").trim();
  if (!eventIdentifier) throw new Error("Payload do RD sem event_identifier.");

  const customFields = Object.fromEntries(
    Object.entries(contact).filter(([key, value]) =>
      value !== null && value !== "" && (key.startsWith("cf_") || !standardContactKeys.has(key)),
    ),
  );

  return {
    eventIdentifier,
    eventTimestamp: String(payload.event_timestamp ?? payload.timestamp ?? "") || undefined,
    rdContactUuid: String(contact.uuid ?? "") || undefined,
    name: fullName(contact.name ?? contact.nome, contact.cf_sobrenome ?? contact.sobrenome),
    email: normalizeEmail(contact.email),
    phone: normalizeBrazilPhone(contact.mobile_phone ?? contact.personal_phone ?? contact.phone ?? contact.telefone ?? contact.celular),
    company: companyName(contact.company ?? contact.company_name ?? contact.empresa ?? contact.Empresa),
    city: textValue(contact.city ?? contact.cidade ?? contact.Cidade),
    state: textValue(contact.state ?? contact.estado ?? contact.Estado),
    origin: contact.origin ?? legacyOrigin(contact),
    tags: Array.isArray(contact.tags) ? contact.tags.map((tag) => String(tag)) : [],
    customFields,
    rawKeys: Object.keys(contact).sort(),
    conversionName: textValue(payload.conversion_identifier),
  };
}

export function unwrapRdAutomationPayload(body: Record<string, unknown>): Record<string, unknown> {
  const leads = body.leads;
  if (!Array.isArray(leads) || !leads[0] || typeof leads[0] !== "object" || Array.isArray(leads[0])) {
    return body;
  }

  const lead = leads[0] as Record<string, unknown>;
  const nestedCustomFields = lead.custom_fields;
  const customFields = nestedCustomFields && typeof nestedCustomFields === "object" && !Array.isArray(nestedCustomFields)
    ? nestedCustomFields as Record<string, unknown>
    : {};

  const flattened = { ...lead, ...customFields };
  delete flattened.custom_fields;
  return flattened;
}

// Nome da última conversão no envelope legado das automações do RD
// (last_conversion.content.identificador). Permite usar uma automação só para várias LPs.
export function lastConversionIdentifier(contact: Record<string, unknown>): string | undefined {
  const conversion = contact.last_conversion;
  if (!conversion || typeof conversion !== "object" || Array.isArray(conversion)) return undefined;
  const data = conversion as Record<string, unknown>;
  const content = data.content && typeof data.content === "object" && !Array.isArray(data.content)
    ? data.content as Record<string, unknown>
    : {};
  return textValue(content.identificador) ?? textValue(content.conversion_identifier) ?? textValue(data.conversion_identifier);
}

export function sanitizedReceipt(conversion: ParsedRdConversion) {
  return {
    eventIdentifier: conversion.eventIdentifier,
    hasName: Boolean(conversion.name),
    hasEmail: Boolean(conversion.email),
    hasPhone: Boolean(conversion.phone),
    contactKeys: conversion.rawKeys,
    customFieldKeys: Object.keys(conversion.customFields).sort(),
  };
}

function companyName(company: unknown): string | undefined {
  if (typeof company === "string") return company.trim() || undefined;
  if (company && typeof company === "object" && !Array.isArray(company)) {
    const name = String((company as Record<string, unknown>).name ?? "").trim();
    return name || undefined;
  }
  return undefined;
}

function textValue(value: unknown): string | undefined {
  const text = String(value ?? "").trim();
  return text || undefined;
}

function legacyOrigin(contact: Record<string, unknown>): unknown {
  const conversion = contact.last_conversion;
  if (!conversion || typeof conversion !== "object" || Array.isArray(conversion)) return undefined;
  const data = conversion as Record<string, unknown>;
  return data.conversion_origin ?? data.source;
}

// Junta o sobrenome do formulário (cf_sobrenome) ao nome, se ainda não estiver nele.
export function fullName(name: unknown, lastName: unknown): string {
  const first = String(name ?? "").trim().replace(/\s+/g, " ");
  const last = String(lastName ?? "").trim().replace(/\s+/g, " ");
  const joined = last && !first.toLowerCase().endsWith(last.toLowerCase()) ? `${first} ${last}`.trim() : first;
  return joined || "Contato RD";
}
