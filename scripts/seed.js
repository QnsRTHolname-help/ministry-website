const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@ministry.local";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "ChangeMe123!";
const SEED_DEMO_RETREATS = process.env.SEED_DEMO_RETREATS === "true";

async function run() {
  const password = await bcrypt.hash(ADMIN_PASSWORD, 12);

  await prisma.admin.upsert({
    where: { email: ADMIN_EMAIL.toLowerCase() },
    update: {
      name: "Owner Admin",
      password,
      role: "owner",
      isActive: true
    },
    create: {
      name: "Owner Admin",
      email: ADMIN_EMAIL.toLowerCase(),
      password,
      role: "owner",
      isActive: true
    }
  });

  // Check if SiteSettings already exist
  const existingSettings = await prisma.siteSettings.findFirst();
  if (!existingSettings) {
    await prisma.siteSettings.create({
      data: {
        data: {
          siteTitle: "Aurora Ministry",
          heroKicker: "Worship. Retreat. Renewal.",
          heroTitle: "Encounter grace in the quiet fire of community.",
          heroDescription:
            "Retreats, worship nights, and formation experiences for people seeking depth, healing, and renewed faith.",
          heroBackgroundImage: "https://images.unsplash.com/photo-1507692049790-de58290a4334?auto=format&fit=crop&w=2400&q=85",
          announcementEnabled: true,
          announcementLabel: "Now open",
          announcementText: "Prayer requests and online gatherings are available this week.",
          announcementUrl: "/recent-prayers",
          navigationLinks: [
            { href: "/", label: "Home", highlight: false },
            { href: "/about", label: "About", highlight: false },
            { href: "/webex", label: "Webex", highlight: true },
            { href: "/recent-prayers", label: "Recent Prayers", highlight: true },
            { href: "/retreats", label: "Retreats", highlight: true },
            { href: "/gallery", label: "Gallery", highlight: false },
            { href: "/contact", label: "Contact", highlight: false }
          ],
          quickActions: [
            { label: "Prayer", url: "/recent-prayers", icon: "flame" },
            { label: "Webex", url: "/webex", icon: "video" },
            { label: "Contact", url: "/contact", icon: "mail" }
          ],
          homepageStats: [
            { value: "12+", label: "Retreat rhythms" },
            { value: "300+", label: "People welcomed" },
            { value: "24/7", label: "Prayer posture" }
          ],
          rhythmTitle: "A weekly rhythm built for formation.",
          rhythmDescription: "Simple, repeatable spaces that help people stay rooted through the week.",
          rhythmItems: [
            { day: "Sunday", title: "Worship gathering", description: "Scripture, prayer, communion, and ministry." },
            { day: "Wednesday", title: "Prayer room", description: "A guided online space for intercession and care." },
            { day: "Monthly", title: "Formation night", description: "Teaching and practices for spiritual maturity." }
          ],
          footerText: "Lighting quiet paths toward renewal.",
          footerConnectTitle: "Connect",
          footerLinks: [
            { label: "Instagram", url: "https://instagram.com", icon: "instagram", imageUrl: "" },
            { label: "YouTube", url: "https://youtube.com", icon: "youtube", imageUrl: "" },
            { label: "Email", url: "", icon: "mail", imageUrl: "" }
          ],
          contactEmail: "hello@auroraministry.org",
          contactPhone: "+1 (555) 204-1188",
          address: "124 Grace Avenue, Nashville, TN",
          themeMode: "dark",
          accentColor: "#d8b86a",
          fontStyle: "classic"
        }
      }
    });
  }

  const count = await prisma.retreat.count();
  if (count === 0 && SEED_DEMO_RETREATS) {
    await prisma.retreat.createMany({
      data: [
        {
          title: "Silent Waters Retreat",
          description:
            "A contemplative weekend shaped by silence, guided prayer, spiritual direction, and restful rhythms beside the lake.",
          date: new Date("2026-07-18"),
          location: "Lake Haven Retreat Center",
          image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80"
        },
        {
          title: "Ember Worship Weekend",
          description:
            "Two nights of intimate worship, scripture, teaching, and ministry for people hungry for renewed devotion.",
          date: new Date("2026-09-05"),
          location: "Nashville House of Prayer",
          image: "https://images.unsplash.com/photo-1507692049790-de58290a4334?auto=format&fit=crop&w=1200&q=80"
        },
        {
          title: "Rule of Life Intensive",
          description:
            "A practical formation intensive helping participants design sustainable rhythms of prayer, work, rest, and service.",
          date: new Date("2026-10-24"),
          location: "Aurora Ministry Studio",
          image: "https://images.unsplash.com/photo-1490730141103-6cac27aaab94?auto=format&fit=crop&w=1200&q=80"
        }
      ]
    });
  }

  console.log(`Seed complete. Admin: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
  await prisma.$disconnect();
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
