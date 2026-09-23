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
