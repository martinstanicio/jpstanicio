import reactInternal from "@workspace/eslint-config/react-internal"

export default [
  ...reactInternal,
  {
    files: ["src/components/**"],
    rules: {
      "shadcn/no-arbitrary-values": "off",
      "shadcn/no-restyle": "off",
    },
  },
]
