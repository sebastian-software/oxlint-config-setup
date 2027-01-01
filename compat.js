// Oxlint's parser reports legacy octals in strict code. Cover files it can parse.
export default {
  meta: { name: "setup" },
  rules: {
    "no-octal": {
      meta: {
        type: "suggestion",
        docs: { description: "Disallow numeric literals with a legacy leading zero." },
        schema: [],
        messages: { leadingZero: "Use 0o for an octal literal or remove the leading zero for decimal." },
      },
      createOnce(context) {
        return {
          Literal(node) {
            if (typeof node.value === "number" && /^0[0-9]/u.test(node.raw)) {
              context.report({ node, messageId: "leadingZero" });
            }
          },
        };
      },
    },
  },
};
