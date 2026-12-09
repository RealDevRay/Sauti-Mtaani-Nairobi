const pdfPackages = [
  "@react-pdf/renderer",
  "@react-pdf/layout",
  "@react-pdf/textkit",
  "@react-pdf/font",
  "@react-pdf/render",
  "@react-pdf/hyphenate",
  "@react-pdf/fns",
  "@react-pdf/primitives",
  "@react-pdf/reconciler",
  "pdfkit",
];

const rankingGraphicFiles = [
  "./public/images/women-reps/*.webp",
  "./node_modules/@fontsource/source-sans-3/files/source-sans-3-latin-*-normal.woff",
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: pdfPackages,
  outputFileTracingIncludes: {
    "/api/**/*": [
      "./node_modules/pdfkit/js/standard-fonts/**/*",
      "./node_modules/pdfkit/js/data/**/*",
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "100kb",
    },
    serverComponentsExternalPackages: pdfPackages,
    outputFileTracingIncludes: {
      "/api/**/*": [
        "./node_modules/pdfkit/js/standard-fonts/**/*",
        "./node_modules/pdfkit/js/data/**/*",
      ],
      "/api/og/national-rankings": rankingGraphicFiles,
      "/api/national/poster": rankingGraphicFiles,
      "/women-representatives/results/poster": rankingGraphicFiles,
      "/women-representatives/results/opengraph-image": rankingGraphicFiles,
      "/polls/*/opengraph-image": rankingGraphicFiles,
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
