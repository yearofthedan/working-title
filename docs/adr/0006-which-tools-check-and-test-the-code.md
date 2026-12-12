# 6. Which tools check and test the code

Assessed: 2026-12-12

## Context

Which base toolchain formats, lints, type-checks and tests the code, and runs the git hooks?

- **Structural checks.** The layers' direction and the repository's own lint rules are checks over the code ([architecture: the layers](../architecture.md#the-layers)), so the toolchain must express restricted imports and globals per folder, and custom rules.
- **Agents copy.** Agents write most of the code: every extra config and command is another pattern to copy wrongly.
- **Keeping in step.** Tools released separately are upgraded separately, and a version of one can break another.
- **Maturity.** A young tool can change under the code.
- **Lock-in.** Every test imports its runner, and every structural check is written for the tools that run it, so leaving a toolchain costs more with each test and rule.

## Options considered

| Option | Structural checks | Agents copy | Keeping in step | Maturity | Lock-in |
| --- | --- | --- | --- | --- | --- |
| Vite+: Vite, Vitest, Oxlint, Oxfmt and hooks in one package | Restricted imports and globals per folder; custom rules as JS plugins, in [alpha](https://oxc.rs/blog/2026-03-11-oxlint-js-plugins-alpha) | One config, one command | One version for all of them | 1.x | Tests import `vite-plus/test`; rules are Oxlint's |
| Vite and Vitest, with ESLint, Prettier and a hook manager | Restricted imports, [eslint-plugin-boundaries](https://github.com/javierbrea/eslint-plugin-boundaries) and custom rules, all stable | Four configs | Four versions | Settled | Tests import `vitest`; rules are ESLint's, which Oxlint's JS plugins also run |
| Vite and Vitest, with Biome and a hook manager | Restricted imports and globals per folder; custom rules as [GritQL plugins](https://biomejs.dev/linter/plugins/) | Three configs | Three versions | 2.x | Tests import `vitest`; rules are Biome's |

## Decision

Vite+ formats, lints, type-checks and tests the code, and installs the git hooks, from one config. The exception is the specs that need the built app in a browser, which run in the runner [record 7](0007-what-runs-specs-of-the-built-app-in-a-browser.md) chose. Structural checks are written for Oxlint, the linter inside it, where the linter can express them; one it cannot, or one about the import graph as a whole, uses a dedicated tool beside it.

Agents copy and keeping in step decided it: one config, one command and one version to move. ESLint leads on structural checks, maturity and lock-in. Its lead on structural checks decides only where Oxlint cannot express a check and no tool beside it suits, and every check written so far has been expressible. Biome lost on the same two forces as ESLint, and leads Vite+ on maturity but not ESLint, so ESLint is the option to move to.

## Consequences

Upgrades move the whole toolchain at once. A check whose tool cannot read the TypeScript the toolchain uses may carry a second copy of TypeScript beside it. A custom lint rule depends on Oxlint's JS plugins while they are in alpha. Leaving Vite+ means rewriting the lint config, each structural rule and each test's imports, and that cost grows with every one written.

## Holds while

- Checked: every structural check written so far could be written reliably for Oxlint, or in a dedicated tool beside it. Wrong the first time one cannot, which makes ESLint the better choice.
- Checked: Oxlint's JS plugins run the repository's custom rules, though they are in [alpha](https://oxc.rs/blog/2026-03-11-oxlint-js-plugins-alpha).
- Assumed: one config and one version save more than the lock-in costs. Wrong if upgrading the one package breaks checks more often than separate tools would.
