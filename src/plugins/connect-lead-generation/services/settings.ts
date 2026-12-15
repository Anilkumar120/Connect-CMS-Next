import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { DEFAULT_LEAD_GENERATION_SETTINGS, normalizeLeadGenerationSettings, SETTINGS_KEY } from "../config";
import type { LeadGenerationSettings } from "../types";

export async function getLeadGenerationSettings(): Promise<LeadGenerationSettings> {
  const saved = await prisma.siteSetting.findUnique({ where: { key: SETTINGS_KEY }, select: { value: true } });
  return saved ? normalizeLeadGenerationSettings(saved.value) : DEFAULT_LEAD_GENERATION_SETTINGS;
}

export async function saveLeadGenerationSettings(settings: LeadGenerationSettings) {
  return prisma.siteSetting.upsert({
    where: { key: SETTINGS_KEY },
    create: { key: SETTINGS_KEY, value: settings as Prisma.InputJsonValue },
    update: { value: settings as Prisma.InputJsonValue },
  });
}
