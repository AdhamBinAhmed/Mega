import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Vendored React Bits components are kept byte-identical to upstream
  // (see app/components/reactbits/LICENSE-REACTBITS.md). Their render-time
  // ref writes and plain <img> tags are upstream patterns, not ours to fix.
  {
    files: [
      "app/components/reactbits/ProfileCard.tsx",
      "app/components/reactbits/Lanyard.tsx",
      "app/components/reactbits/ReflectiveCard.tsx",
    ],
    rules: {
      "react-hooks/refs": "off",
      "@next/next/no-img-element": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
