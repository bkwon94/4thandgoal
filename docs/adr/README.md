# Architecture decision records

The site and the pipeline keep one series of ADRs here. The series runs by the date each ADR was first
added. A tie puts the pipeline first, then the site. Each ADR keeps its slug.

## The map of the old numbers

Each app had its own series before the two repos merged. An old ticket or an old commit may name an old
number. Use this table to find the new number.

| Old app | Old number | New number | Title |
| --- | --- | --- | --- |
| pipeline | 0001 | 0001 | [Read the trade value chart from its image](0001-read-the-trade-value-chart-from-its-image.md) |
| pipeline | 0002 | 0002 | [Grade from the known games, not the last completed week](0002-grade-from-known-games-not-the-last-completed-week.md) |
| pipeline | 0003 | 0003 | [Roster fit reads depth by position rank](0003-roster-fit-reads-depth-by-position-rank.md) |
| pipeline | 0004 | 0004 | [A bye is not a hole, except this week for a middle team](0004-a-bye-is-not-a-hole-except-this-week-for-a-middle-team.md) |
| pipeline | 0005 | 0005 | [A player out for the season counts zero chart value](0005-out-for-the-season-counts-zero-chart-value.md) |
| site | 0001 | 0006 | [The site keeps the report's look at every width, not its one column](0006-report-look-at-every-width.md) |
| site | 0002 | 0007 | [The dark theme is one override block that lifts the black card](0007-dark-theme-is-one-override-block.md) |
| site | 0003 | 0008 | [A given player names its destination roster](0008-a-given-player-names-its-destination.md) |
| pipeline | 0006 | 0009 | [A key starter reads real starts, not the best lineup](0009-a-key-starter-reads-real-starts-not-the-best-lineup.md) |
| pipeline | 0007 | 0010 | [Six layers, and a module imports only downward](0010-six-layers-import-downward-only.md) |
| pipeline | 0008 | 0011 | [The pipeline owns the published shape](0011-the-pipeline-owns-the-published-shape.md) |
| site | 0004 | 0012 | [A component takes data and returns markup](0012-a-component-takes-data-and-returns-markup.md) |
| site | 0005 | 0013 | [The published shape has one owner](0013-the-published-shape-has-one-owner.md) |
| pipeline | 0009 | 0014 | [The rules are checks](0014-the-rules-are-checks.md) |
| pipeline | 0010 | 0015 | [A port has one fake, and no test patches a port](0015-a-port-has-one-fake.md) |
| site | 0006 | 0016 | [The rules are checks](0016-the-rules-are-checks.md) |
| pipeline | 0011 | 0017 | [A deploy of the API runs on every green main push](0017-a-deploy-of-the-api-runs-on-every-green-main-push.md) |
| site | 0007 | 0018 | [The site and the pipeline live in one repo](0018-the-site-and-the-pipeline-live-in-one-repo.md) |
| site | 0008 | 0019 | [`main` is the record branch](0019-main-is-the-record-branch.md) |
| site | 0009 | 0020 | [A spec PR merges on the test verdicts of its acceptance tests](0020-a-spec-pr-merges-on-the-verdicts-of-its-acceptance-tests.md) |
| site | 0010 | 0021 | [The tracker is local markdown](0021-the-tracker-is-local-markdown.md) |

## ADRs after the merge

An ADR from 0022 on has one number, so it needs no map. Some numbers hold more than one ADR, because two series met in the merge.

| Number | Title |
| --- | --- |
| 0022 | [A client is one root folder that both apps read](0022-a-client-is-one-root-folder-that-both-apps-read.md) |
| 0023 | [A package holds one domain in both languages](0023-a-package-holds-one-domain-in-both-languages.md) |
| 0024 | [The look is shared, each brand paints it, and dark is the default](0024-the-look-is-shared-and-each-brand-paints-it.md) |
| 0025 | [The readability floor is a check](0025-the-readability-floor-is-a-check.md) |
| 0026 | [The Judge gives the test verdicts of a spec PR](0026-the-judge-gives-the-test-verdicts.md) |
| 0027 | [The hero scene settles on a canvas](0027-the-hero-scene-settles-on-a-canvas.md) |
| 0028 | [A part built from a Scrolltide item keeps its motion](0028-a-scrolltide-part-keeps-its-motion.md) |
| 0029 | [TypeSafe Jev is the second model vendor, and its answer passes no check alone](0029-typesafe-jev-is-the-second-model-vendor.md) |
| 0030 | [The Advisor judges, and code measures](0030-the-advisor-judges-and-code-measures.md) |
| 0031 | [The evidence goes to TypeSafe, and an Evidence flag is not a Test verdict](0031-the-evidence-goes-to-typesafe-and-a-flag-is-not-a-verdict.md) |
| 0031 | [The text that managers type goes to two vendors, and the miss log stays on Fly](0031-the-text-that-managers-type.md) |
| 0032 | [The queue is a view, and the tracker stays the record](0032-the-queue-is-a-view-and-the-tracker-stays-the-record.md) |
| 0033 | [A quick run skips the spec flow](0033-a-quick-run-skips-the-spec-flow.md) |
| 0034 | [A sheet you can drag follows a spring](0034-a-sheet-you-can-drag-follows-a-spring.md) |
| 0035 | [Each ui-sdk part has one wrapper](0035-each-ui-sdk-part-has-one-wrapper.md) |
| 0036 | [Hero text has no plate](0036-hero-text-has-no-plate.md) |
| 0037 | [A new interactive part starts from ui-sdk](0037-a-new-interactive-part-starts-from-ui-sdk.md) |
| 0037 | [Each PR of code carries a smoke run, a re-run, and a base and head rebuild](0037-each-pr-of-code-carries-a-smoke-run-a-rerun-and-a-rebuild.md) |
| 0037 | [The season sim is the one odds engine](0037-the-season-sim-is-the-one-odds-engine.md) |
| 0038 | [The site checks run on Bun and Oxlint](0038-the-site-checks-run-on-bun-and-oxlint.md) |
| 0038 | [The value screen is the one math cut of the Finder](0038-the-value-screen-is-the-one-math-cut-of-the-finder.md) |
| 0039 | [The whole site is built from ui-sdk](0039-the-whole-site-is-built-from-ui-sdk.md) |
| 0040 | [A rule lives in a script, and its prose goes](0040-a-rule-lives-in-a-script-and-its-prose-goes.md) |
| 0041 | [A PR gets a diff run, and the full run on main gates the deploy](0041-a-pr-gets-a-diff-run-and-the-full-run-gates-the-deploy.md) |
| 0042 | [The 4ag skills run on pstack](0042-the-4ag-skills-run-on-pstack.md) |
| 0043 | [The verify skill follows create-verification-skill, with a feature map and one CLI](0043-the-verify-skill-follows-create-verification-skill.md) |
| 0044 | [A property run explores the site, and gates no PR](0044-a-property-run-explores-the-site-and-gates-no-pr.md) |
| 0045 | [The current season is the newest season with a published week](0045-the-current-season-is-the-newest-season-with-a-published-week.md) |
| 0046 | [A daily job runs the upkeep skills](0046-a-daily-job-runs-the-upkeep-skills.md) |
| 0047 | [A week edition is one ordered list of chapters](0047-a-week-edition-is-one-ordered-list-of-chapters.md) |
| 0048 | [A comment pass runs on the diff of each build and each fix](0048-a-comment-pass-runs-on-each-diff-of-a-build-or-a-fix.md) |
| 0049 | [A property run is a required step of the build and the fix](0049-a-property-run-is-a-required-step-of-the-build-and-the-fix.md) |
| 0050 | [Wrapped reads the season live and keeps no raw copy](0050-wrapped-reads-the-season-live-and-keeps-no-raw-copy.md) |
