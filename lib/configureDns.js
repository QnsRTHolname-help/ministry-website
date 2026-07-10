import dns from "dns";

let configured = false;

export function configureDns() {
  if (configured) return;
  configured = true;

  if (process.env.MONGODB_DNS_SERVERS) {
    const servers = process.env.MONGODB_DNS_SERVERS.split(",").map((s) => s.trim()).filter(Boolean);

    // Detect if user accidentally put the MongoDB URI in MONGODB_DNS_SERVERS
    for (const server of servers) {
      if (server.startsWith("mongodb://") || server.startsWith("mongodb+srv://")) {
        console.warn(
          "[configureDns] MONGODB_DNS_SERVERS contains a MongoDB connection string instead of DNS server IPs. " +
          "Set it to '8.8.8.8,1.1.1.1' (Google DNS) in your Vercel environment variables."
        );
        break;
      }
    }

    dns.setServers(servers);
    return;
  }

  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}
