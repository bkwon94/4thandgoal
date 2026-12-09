# The map and the decision ticket

The formats that `4ag:plan` writes. `docs/agents/issue-tracker.md` holds the paths. `GLOSSARY.md` holds the words.

## The map

`.scratch/<slug>/MAP.md`. The map is an index. Each decision lives on its decision ticket. The map gives one line for it and the path.
Run `python3 scripts/map_rule.py` after you write the map. It names each missing heading.

## The kind of a decision ticket

Choose the kind that clears the fog item at the lowest cost.

- `grill`: Brian decides it in a conversation. This is the default kind.
- `research`: a fact outside the repo decides it, such as an API, a library, or the Sleeper data.
- `prototype`: Brian must see it or run it before the decision, such as a layout or a state model.
- `spec`: the choice is small. The spec records it when `4ag:to-spec` writes the spec. It needs no session of its own.

## The decision ticket

`.scratch/<slug>/decisions/<NN>-<kind>-<slug>.md`. The slug names the question in two to five words.

Run `python3 scripts/map_rule.py` after you write a decision ticket. It names each missing line.

When the ticket clears, set Status to `done`. Replace "None yet." with the decision, the reason, and who decided it. For a research ticket, name the notes file.
