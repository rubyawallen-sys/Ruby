import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  outputFileTracingIncludes: {
    "/": ["./src/invitation-body.html", "./public/invitation.css", "./public/invitation.js", "./public/frames.js", "./public/frames/**/*"],
    "/rsvps": ["./migrations/**/*"],
  },
};

export default nextConfig;
