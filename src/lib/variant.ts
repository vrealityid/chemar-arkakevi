export type AppVariant = "classic" | "worksheet";

export function getServerVariant(): AppVariant {
  return process.env.NEXT_PUBLIC_VARIANT === "worksheet" ? "worksheet" : "classic";
}

export function getClientVariant(): AppVariant {
  if (process.env.NEXT_PUBLIC_VARIANT === "worksheet") return "worksheet";
  if (typeof window !== "undefined") {
    const host = window.location.hostname.toLowerCase();
    if (host.startsWith("ws-") || host.startsWith("worksheet.")) {
      return "worksheet";
    }
    if (host === "localhost" || host === "127.0.0.1") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("variant") === "worksheet") return "worksheet";
    }
  }
  return "classic";
}
