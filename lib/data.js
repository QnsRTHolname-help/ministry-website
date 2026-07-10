import prisma from "@/lib/prisma";
import { fallbackGallery, fallbackSettings } from "@/lib/demoContent";
import { getLocalRetreat, getLocalRetreats, getLocalSettings } from "@/lib/localStore";

export async function getSiteSettings() {
  try {
    let settings = await prisma.siteSettings.findFirst({ orderBy: { createdAt: "asc" } });

    if (!settings) {
      settings = await prisma.siteSettings.create({
        data: {
          data: {
            footerLinks: fallbackSettings.footerLinks,
            galleryImages: fallbackGallery
          }
        }
      });
    }

    const merged = { ...fallbackSettings, ...settings.data };
    return {
      ...merged,
      _id: settings.id,
      createdAt: settings.createdAt.toISOString(),
      updatedAt: settings.updatedAt.toISOString(),
      galleryImages: Array.isArray(merged.galleryImages) ? merged.galleryImages : fallbackGallery
    };
  } catch {
    return getLocalSettings();
  }
}

export async function getRetreats(limit) {
  try {
    const retreats = await prisma.retreat.findMany({
      orderBy: [{ date: "asc" }, { createdAt: "desc" }],
      take: limit || undefined
    });
    return retreats.map(serializeRetreat);
  } catch {
    return getLocalRetreats(limit);
  }
}

export async function getRetreat(id) {
  try {
    const retreat = await prisma.retreat.findUnique({ where: { id } });
    return retreat ? serializeRetreat(retreat) : null;
  } catch {
    return getLocalRetreat(id);
  }
}

export async function getContactStats() {
  try {
    const [total, unread, archived] = await Promise.all([
      prisma.contactSubmission.count(),
      prisma.contactSubmission.count({ where: { isRead: false, isArchived: { not: true } } }),
      prisma.contactSubmission.count({ where: { isArchived: true } })
    ]);
    return { total, unread, archived };
  } catch {
    return { total: 0, unread: 0, archived: 0 };
  }
}

export function serializeRetreat(retreat) {
  return {
    ...retreat,
    _id: retreat.id,
    date: retreat.date instanceof Date ? retreat.date.toISOString() : retreat.date,
    createdAt: retreat.createdAt instanceof Date ? retreat.createdAt.toISOString() : retreat.createdAt,
    updatedAt: retreat.updatedAt instanceof Date ? retreat.updatedAt.toISOString() : retreat.updatedAt
  };
}
