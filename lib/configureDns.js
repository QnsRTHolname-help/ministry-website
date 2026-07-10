import dns from "dns";

let configured = false;

export function configureDns() {
  if (configured) return;
  configured = true;

  if (process.env.MONGODB_DNS_SERVERS) {
    const raw = process.env.MONGODB_DNS_SERVERS;
    const servers = raw.split(",").map((s) => s.trim()).filter(Boolean);

    // Detect if user accidentally put the MongoDB URI in MONGODB_DNS_SERVERS
    const hasMongoUri = servers.some(
      (s) => s.startsWith("mongodb://") || s.startsWith("mongodb+srv://")
    );

    if (hasMongoUri) {
      console.error(
        "[configureDns] MONGODB_DNS_SERVERS is set to a MongoDB connection string instead of DNS server IPs. " +
        "Set MONGODB_DNS_SERVERS=8.8.8.8,1.1.1.1 in your Vercel environment variables."
      );
    } else {
      // dns.setServers will throw if given invalid IP addresses — catch gracefully
      try {
        dns.setServers(servers);
      } catch (dnsError) {
        console.error("[configureDns] Failed to set custom DNS servers:", dnsError.message);
      }
    }

    return;
  }

  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}
