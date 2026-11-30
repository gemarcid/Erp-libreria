import { fileURLToPath } from "node:url";

const frontendRoot = fileURLToPath(new URL(".", import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  turbopack: { root: frontendRoot },
  outputFileTracingRoot: frontendRoot,
  async redirects() {
    return [
      ...["libros"].map((section) => ({
        source: `/inventario/${section}`,
        destination: "/inventario",
        permanent: false,
      })),
      ...["cuentas", "diario", "mayor"].map((section) => ({
        source: `/contabilidad/${section}`,
        destination: "/contabilidad",
        permanent: false,
      })),
    ];
  },
  async rewrites() {
    return {
      fallback: [
        {
          source: "/inventario",
          destination: "/Inventario",
        },
        {
          source: "/inventario/:path*",
          destination: "/Inventario/:path*",
        },
        {
          source: "/Inventario",
          destination: "/inventario",
        },
        {
          source: "/Inventario/:path*",
          destination: "/inventario/:path*",
        },
      ],
    };
  },
};

export default nextConfig;
