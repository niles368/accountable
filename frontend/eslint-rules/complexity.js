// Custom ESLint rule: maximum cyclomatic complexity per function.
// Implemented locally because eslint-plugin-complexity ships no usable
// complexity rule in this environment. Counts one base path plus each
// decision point (if / case / catch / && / || / ?? / ?: / throw / loops).
export const complexityRule = {
  meta: {
    type: "problem",
    docs: {
      description: "Enforce a maximum cyclomatic complexity of 15 per function",
    },
    schema: [
      {
        type: "object",
        properties: {
          max: { type: "integer", minimum: 1 },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{ max: 15 }],
  },
  create(context) {
    const max = (context.options[0] && context.options[0].max) || 15;

    const decisionTypes = new Set([
      "IfStatement",
      "SwitchCase",
      "CatchClause",
      "LogicalExpression",
      "ConditionalExpression",
      "ThrowStatement",
      "ForStatement",
      "ForInStatement",
      "ForOfStatement",
      "WhileStatement",
      "DoWhileStatement",
    ]);

    function isDecision(node) {
      if (!decisionTypes.has(node.type)) {
        return false;
      }
      if (node.type === "LogicalExpression") {
        return (
          node.operator === "&&" ||
          node.operator === "||" ||
          node.operator === "??"
        );
      }
      return true;
    }

    const funcTypes = new Set([
      "FunctionDeclaration",
      "FunctionExpression",
      "ArrowFunctionExpression",
    ]);

    // Stack of open functions; each entry holds its running complexity.
    const stack = [];

    function enterFunction(node) {
      stack.push({ node, complexity: 1 });
    }

    function exitFunction() {
      const fn = stack.pop();
      if (!fn) {
        return;
      }
      if (fn.complexity > max) {
        context.report({
          node: fn.node,
          message:
            "Function complexity {{complexity}} exceeds maximum of {{max}}. Refactor into smaller functions.",
          data: { complexity: fn.complexity, max },
        });
      }
    }

    function countDecision(node) {
      if (stack.length === 0) {
        return;
      }
      // Only count the decision point for the innermost function. Nested
      // functions push their own entry on the stack, so the top of the
      // stack is always the function that actually contains this node.
      stack[stack.length - 1].complexity += 1;
    }

    const visitors = {};
    for (const type of funcTypes) {
      visitors[type] = enterFunction;
      visitors[`${type}:exit`] = exitFunction;
    }
    for (const type of decisionTypes) {
      visitors[type] = countDecision;
    }

    return visitors;
  },
};
