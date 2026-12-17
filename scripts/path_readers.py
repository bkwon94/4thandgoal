"""
Maps a changed path to the tests that read it with fs, or that walk its tree, which the member map and Bun `--changed`
cannot see. scripts/select_rule.py adds them to its selection. Bun `--changed` follows the imports of each site test,
so a test that reads a fixture, a client file, a CSS file, or a Python file with `fs` needs an entry here.
scripts/test_path_readers.py fails on a site test file that reads files with fs and that no entry names.
"""
import re
from functools import cache

EVERY_GROUP = "every group"
SITE_UNIT = "site-unit"
SITE_BROWSER = "site-browser"
PIPELINE = ("pipeline-parallel", "pipeline-serial")
API = "api"

SITE = "apps/site/"
SRC = "apps/site/src/"
TREE_RULES = (f"{SRC}component-rule.test.ts", f"{SRC}no-plate.test.ts", f"{SRC}readme-rule.test.ts",
              f"{SRC}suppression-rule.test.ts", f"{SITE}test/no-push.test.ts")
FREE = (f"{SRC}app/front-door/answer-block.test.ts", f"{SRC}app/front-door/feed-block.test.tsx",
        f"{SRC}app/front-door/nfl-game-card.test.tsx", f"{SRC}app/page-free.test.tsx",
        f"{SRC}reduced-motion-blocks.test.tsx")
PERSONAL = (f"{SRC}app/front-door/comparison-block.test.tsx", f"{SRC}app/front-door/personal-answer.test.tsx",
            f"{SRC}app/front-door/personal-stream.test.ts", f"{SRC}app/page-grade-blocks.test.tsx",
            f"{SRC}app/page-personal.test.tsx", f"{SRC}app/page-topic-sweep.test.tsx",
            f"{SRC}app/page-suggestions.test.tsx", f"{SRC}reduced-motion-blocks.test.tsx")
FIXED_SITES = (SITE_UNIT, f"{SRC}app/_routes/managers/manager-page.test.tsx", f"{SRC}app/_routes/managers/page.test.tsx",
               f"{SRC}app/_routes/rankings/page.test.tsx", f"{SRC}app/_routes/week/page.test.tsx",
               f"{SRC}app/front-page.test.tsx", f"{SRC}app/page.test.tsx", f"{SRC}app/page-matchup.test.tsx",
               f"{SRC}app/page-personal.test.tsx", f"{SRC}app/page-recap.test.tsx", f"{SRC}app/page-season.test.tsx",
               f"{SRC}app/page-topic-sweep.test.tsx", f"{SRC}app/site-pages.test.tsx",
               f"{SRC}reduced-motion-blocks.test.tsx")
CLIENT_TOML = (f"{SRC}app/brand-tokens.test.ts", f"{SITE}scripts/brand-contrast.test.mjs",
               f"{SITE}scripts/client-build.test.mjs", f"{SRC}app/site-pages.test.tsx",
               f"{SITE}scripts/midseason-fixture.test.mjs", f"{SITE}scripts/flow-pick.test.mjs",
               f"{SITE}scripts/verify/season-state.test.mjs")
GRADE = (f"{SRC}grade-weights.test.ts", f"{SRC}grade-three-parts.test.tsx")
BROWSER_SCRIPTS = ("playwright-*", "run-ports.mjs", "pixel-diff.mjs", "check-floor.mjs",
                   "check-export.mjs", "export-closed.mjs", "build-each-client.mjs", "client-steps.mjs",
                   "midseason-fixture.mjs", "season-state-builds.mjs")

READERS: tuple[tuple[str, tuple[str, ...]], ...] = (
    (f"{SRC}**", TREE_RULES),
    ("packages/*/site/**", TREE_RULES[:3] + TREE_RULES[4:]),
    (f"{SITE}scripts/**", TREE_RULES[3:]),
    (f"{SITE}e2e/**", (SITE_BROWSER, f"{SITE}scripts/spec-imports.test.mjs")),
    (f"{SITE}playwright.config.ts", (SITE_BROWSER,)),
    (f"{SITE}playwright-timings.json", (SITE_BROWSER,)),
    (f"{SITE}package.json", (SITE_BROWSER,)),
    *((f"{SITE}scripts/{name}", (SITE_BROWSER,)) for name in BROWSER_SCRIPTS),
    (f"{SITE}next.config.ts", TREE_RULES[3:]),
    (f"{SITE}postcss.config.mjs", TREE_RULES[3:]),
    (f"{SITE}package.json", (SITE_UNIT,)),
    ("packages/*/site/package.json", (SITE_UNIT,)),
    (f"{SITE}tsconfig.json", (SITE_UNIT,)),
    (f"{SITE}scripts/bun-test.mjs", (SITE_UNIT,)),
    (f"{SITE}scripts/test-scope.mjs", (SITE_UNIT,)),
    (f"{SITE}scripts/client-build.mjs", (SITE_UNIT, f"{SRC}app/site-pages.test.tsx")),
    (f"{SITE}bun-test-timings.json", (f"{SITE}scripts/test-scope.test.mjs",)),
    (f"{SITE}knip.json", (f"{SITE}scripts/knip-lane.test.mjs",)),
    (f"{SRC}app/_routes/**", (f"{SITE}scripts/knip-lane.test.mjs",)),
    (f"{SRC}fixtures/free-answer/**", FREE),
    (f"{SRC}fixtures/personal-answer/**", PERSONAL),
    (f"{SRC}fixtures/suggestions/**", (f"{SRC}app/page-suggestions.test.tsx",)),
    (f"{SRC}fixtures/sites/**", FIXED_SITES),
    (f"{SRC}fixtures/recap/**", FIXED_SITES),
    (f"{SRC}fixtures/race/**", FIXED_SITES),
    (f"{SRC}app/front-door/fixtures/**", (f"{SRC}reduced-motion-blocks.test.tsx", f"{SRC}app/page-suggestions.test.tsx")),
    (f"{SRC}app/front-door/*.tsx", (f"{SRC}app/front-door/steps.test.tsx",)),
    (f"{SRC}app/fonts/**", (f"{SRC}app/fonts/fonts.test.ts",)),
    (f"{SRC}app/globals.css", (f"{SRC}app/brand-tokens.test.ts", f"{SRC}reduced-motion.test.tsx",
                               f"{SRC}ui-sdk-pin.test.ts", f"{SRC}app/globals-sync.test.ts")),
    ("packages/analyzer/site/form/analyze-result.tsx", (f"{SRC}app/globals-sync.test.ts",)),
    ("packages/sim/site/page/parts.tsx", (f"{SRC}app/globals-sync.test.ts",)),
    ("packages/*/site/fixtures/**", (f"{SITE}scripts/midseason-fixture.test.mjs",)),
    ("packages/*/python/src/*/values.schema.json", (f"{SITE}scripts/client-build.test.mjs",)),
    ("packages/managers/python/src/managers/tunables.py", GRADE),
    ("apps/api/tests/fixtures/text-marks.json", (f"{SRC}app/front-door/text-block.test.tsx",)),
    ("apps/pipeline/tests/fixtures/golden/playoffs-2025/**", (f"{SRC}lib/data/front-door-playoffs.test.ts",)),
    ("clients/*/*.toml", (EVERY_GROUP,) + CLIENT_TOML),
    ("clients/*/published/**", (SITE_BROWSER, *PIPELINE, API, f"{SRC}lib/data/published-files.test.ts",
                                f"{SITE}scripts/midseason-fixture.test.mjs", f"{SITE}scripts/verify/season-state.test.mjs")),
    ("clients/*/data/**", (*PIPELINE, API, f"{SITE}scripts/verify/season-state.test.mjs")),
    ("clients/*/build/**", (*PIPELINE, f"{SITE}scripts/verify/season-state.test.mjs")),
    ("data/nfl/**", (f"{SITE}scripts/verify/season-state.test.mjs",)),
)


@cache
def pattern(glob: str) -> re.Pattern[str]:
    parts = [re.escape(part).replace(r"\*", "[^/]*") for part in glob.split("**")]
    return re.compile(".*".join(parts) + "$")


def readers(path: str) -> set[str]:
    """The test files and groups that a changed path selects. An empty set for a path that no glob matches."""
    return {item for glob, items in READERS if pattern(glob).match(path) for item in items}
