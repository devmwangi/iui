import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@iui/contracts", "@iui/sdk-core", "@iui/sdk-react", "@iui/ui-catalog"],
};

export default nextConfig;
