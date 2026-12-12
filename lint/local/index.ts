import { eslintCompatPlugin } from "@oxlint/plugins";
import { requireReadableSpacingRule } from "./rules/require-readable-spacing.ts";
import { requireSafetyCommentForTypeAssertionRule } from "./rules/require-safety-comment-for-type-assertion.ts";

/** The two rules from dmmulroy/anti-slop that @cloudflare/oxlint-config has no copy of and that this repository keeps. */
const localPlugin = eslintCompatPlugin({
	meta: { name: "local" },
	rules: {
		"require-readable-spacing": requireReadableSpacingRule,
		"require-safety-comment-for-type-assertion": requireSafetyCommentForTypeAssertionRule,
	},
});

export default localPlugin;
