# 5. How the app knows the writing method

Assessed: 2026-12-12

## Context

How does the code know the writing method: written into the code, or read from a definition?

- **More methods.** The app starts with one method, Snowflake, extended. Writers plan in other methods, and the product is for long-form narrative of more than one kind ([product](../product.md#what-it-is)).
- **Writer decides.** "The method offers, the writer decides" is a design principle ([product](../product.md#4-the-method-offers-the-writer-decides)), and changing the flow is a likely later feature.
- **Tuning.** Each stage's guidance and prompts will be reworded many times while the method is tuned.
- **Agents copy.** Agents copy what they see, so method words in the core spread fast.

## Options considered

| Option | More methods | Writer decides | Tuning | Agents copy |
| --- | --- | --- | --- | --- |
| A method definition, read by a generic engine | A new definition, no code | The flow is data the writer could change later | Edit the definition | The core holds no method words to copy |
| The built-in method written into the code | A rewrite | A code change | A code change | Method words everywhere |

## Decision

A method is a declarative definition of piece types, the facets each carries, and stages, each with its dependencies and guidance. A generic engine reads it, and the code never names a method. Each project records its method and its version.

More methods and agents copy decided it: a second method costs a definition rather than a rewrite, and the core gives agents no method words to copy.

## Consequences

Method words stay in method definitions, as the [ubiquitous language](../domain/ubiquitous-language.md) says. A second method shaped differently from the built-in one has to run through the engine unchanged, or nothing shows the engine is generic. Nothing is generalised beyond what the built-in method uses. A change to the domain's types can break a definition.

## Holds while

- Decided: the product is for long-form narrative of more than one kind, novels first ([product](../product.md#what-it-is)).
- Assumed: writers want a method other than the built-in one, or want to change its flow. Wrong if every writer keeps the built-in method as it is.
- Assumed: the stages' guidance is reworded often while the method is tuned. Wrong if its wording settles early.
