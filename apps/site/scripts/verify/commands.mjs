import { CliError, nearest } from "./output.mjs";

const HANDLE = { role: "value", name: "value", text: "value", selector: "value" };
const HANDLE_USAGE = "(--role <role> [--name <name>] | --text <text> | --selector <selector>)";
export const SIZES = ["phone", "tablet", "tablet-wide", "desktop"];
export const BROWSERS = ["webkit", "chromium"];
export const THEMES = ["light", "dark"];
export const SEASON_STATES = [
  "table-only",
  "two-seasons",
  "past-season",
  "playoff-15",
  "playoff-16",
  "playoff-17",
];

export const PROOF = "<proof>";

export const SEASON = "<season>";

export const WEEK = /<week(-[12])?(:02)?>/g;

export function fillWord(word, { proof, season, week }) {
  return word
    .replaceAll(PROOF, proof)
    .replaceAll(SEASON, String(season))
    .replace(WEEK, (token, back, digits) => {
      if (week === null) return token;
      const number = String(week + Number(back ?? 0));
      return digits ? number.padStart(2, "0") : number;
    });
}

export function splitWords(command) {
  const words = [];
  let word = null;
  let quote = null;
  for (const char of command) {
    if (quote) {
      if (char === quote) quote = null;
      else word += char;
    } else if (char === '"' || char === "'") {
      quote = char;
      word ??= "";
    } else if (/\s/.test(char)) {
      if (word !== null) words.push(word);
      word = null;
    } else {
      word = (word ?? "") + char;
    }
  }
  if (word !== null) words.push(word);
  return words;
}

const ACTIONS = {
  open: {
    usage:
      "bin/verify browser open <route> [--size phone|tablet|tablet-wide|desktop] [--browser webkit|chromium] [--theme light|dark] [--record <folder> --feature <sub-feature id> --entry <entry point>]",
    about:
      "Opens one page of the instance in a browser session that stays open between calls. phone is 390x660 in WebKit, tablet is 810x980 and tablet-wide is 1080x740 in WebKit, desktop is 1280x800 in Chromium. The theme is light by default. --record writes session.txt in the folder: each command of the session with its result, each POST that the page sent with its body, and the state of the page after it. --feature names a sub-feature id of the feature map, and --entry the entry point of the user.",
    example:
      'bin/verify browser open /rankings/ --size phone --record evidence/AT-17 --feature ladder-week --entry "the route /rankings/"',
    flags: {
      size: SIZES,
      browser: BROWSERS,
      theme: THEMES,
      record: "value",
      feature: "value",
      entry: "value",
    },
    together: ["record", "feature", "entry"],
    route: true,
  },
  click: {
    usage: `bin/verify browser click ${HANDLE_USAGE} [--at <x>,<y>] [--hold <seconds>]`,
    about:
      "Clicks the first element of the handle. A handle is a role and an accessible name. The click ends when each animation that it starts ends, or after 5 s. --at clicks at a share of the width and the height of the element, such as 0.8,0.5 for the middle of the right half. --hold keeps the pointer down for that many seconds, and the click ends when it lets go.",
    example: 'bin/verify browser click --role tab --name "Week 12"',
    flags: { ...HANDLE, at: "shares", hold: "seconds" },
    handle: "required",
  },
  network: {
    usage: "bin/verify browser network",
    about:
      "Lists each JavaScript file that the page loaded since the session opened, with its size after gzip, then the total. A file that the page loads later, such as the chunk of a dialog, joins the list after it loads.",
    example: "bin/verify browser network",
    flags: {},
  },
  read: {
    usage: `bin/verify browser read ${HANDLE_USAGE} --property <CSS property>`,
    about:
      "Prints the computed value of one CSS property of the first element of the handle, such as the transform of a bar at that moment.",
    example: "bin/verify browser read --selector '.wr-fill[data-state=now]' --property transform",
    flags: { ...HANDLE, property: "value" },
    handle: "required",
    required: ["property"],
  },
  fill: {
    usage: `bin/verify browser fill ${HANDLE_USAGE} --value <text>`,
    about: "Types the value into the first field of the handle.",
    example: 'bin/verify browser fill --role textbox --name "League passphrase" --value localtest',
    flags: { ...HANDLE, value: "value" },
    handle: "required",
    required: ["value"],
  },
  press: {
    usage: `bin/verify browser press --key <key> [${HANDLE_USAGE}]`,
    about: "Presses one key, on the element of the handle or on the page.",
    example: "bin/verify browser press --key Escape",
    flags: { ...HANDLE, key: "value" },
    handle: "optional",
    required: ["key"],
  },
  scroll: {
    usage: `bin/verify browser scroll (--to top|end | ${HANDLE_USAGE})`,
    about: "Scrolls the element of the handle into view, or the page to its top or its end.",
    example: 'bin/verify browser scroll --role heading --name "The Ladder"',
    flags: { ...HANDLE, to: ["top", "end"] },
    handle: "optional",
  },
  expect: {
    usage: `bin/verify browser expect ${HANDLE_USAGE} [--focused] [--wait <seconds>]`,
    about:
      "Passes when the element of the handle is visible, and with --focused when it has the focus. It waits 3 s, or the seconds of --wait for a slow answer, such as one of Claude.",
    example: "bin/verify browser expect --text Checked --wait 120",
    flags: { ...HANDLE, focused: "switch", wait: "seconds" },
    handle: "required",
  },
  snapshot: {
    usage: "bin/verify browser snapshot [--aria] [--path <file>]",
    about:
      "Gives the ARIA snapshot of the page: each role and name that a handle can use. --path writes it to a file.",
    example: "bin/verify browser snapshot --aria --path ladder.aria.txt",
    flags: { aria: "switch", path: "value" },
  },
  screenshot: {
    usage: "bin/verify browser screenshot --path <file> [--full] [--rest]",
    about:
      "Writes a shot of the viewport of the page as a PNG. --full writes the whole page, after a scroll pass that shows each section that reveals on scroll. --rest waits until each running animation with an end ends, or 5 s, so the shot shows the end state of an entry motion.",
    example: "bin/verify browser screenshot --full --path week-13.png",
    flags: { path: "value", full: "switch", rest: "switch" },
    required: ["path"],
  },
  storage: {
    usage: "bin/verify browser storage --key <key> [--value <text>]",
    about:
      "Prints the value of one key of the local storage of the page. --value sets the key first. A test that needs a value of an older build uses it, so the session records the value.",
    example: "bin/verify browser storage --key cpc.your-team",
    flags: { key: "value", value: "value" },
    required: ["key"],
  },
  reload: {
    usage: "bin/verify browser reload",
    about: "Reloads the page, as the reload button of the browser does.",
    example: "bin/verify browser reload",
    flags: {},
  },
  note: {
    usage: "bin/verify browser note --unreachable <unmet precondition>",
    about:
      "Adds one unreachable: line to the record of the session, after a failed command: the data cannot reach the path, and the line names the unmet precondition.",
    example: 'bin/verify browser note --unreachable "Trades are closed in cpc"',
    flags: { unreachable: "value" },
    required: ["unreachable"],
  },
  close: {
    usage: "bin/verify browser close",
    about: "Closes the browser session. The instance stays live.",
    example: "bin/verify browser close",
    flags: {},
  },
};

const MAP_ACTIONS = {
  check: {
    usage: "bin/verify map check [--map <features folder>]",
    about:
      "Checks that each file of the feature map follows the feature entry contract, that each feature of pick.json has a feature file of that title, and that no file of the map names a week number. Exit 1 on an offense.",
    example: "bin/verify map check",
    flags: { map: "value" },
  },
  drive: {
    usage: "bin/verify map drive <feature> --out <proof folder> [--map <features folder>]",
    about:
      "Runs each bin/verify command of the recipe of one feature in order, with <proof> as the proof folder, <season> as the current season, and <week>, <week-1>, and <week-2> as its latest published week and the two weeks before it. <week:02> gives two digits. It stops at the first failed command, and skips a bullet whose condition differs from the build.",
    example: "bin/verify map drive power-rankings --out evidence/power-rankings",
    flags: { map: "value", out: "value" },
    required: ["out"],
    word: "feature",
  },
  stale: {
    usage: "bin/verify map stale [--ref <ref>] [--map <features folder>]",
    about:
      "Counts, for each feature of pick.json, the commits on its globs after the last commit of its feature file, up to the ref. The default ref is HEAD. It prints one stale:, fresh:, or no globs: line per feature.",
    example: "bin/verify map stale --ref origin/main",
    flags: { map: "value", ref: "value" },
  },
};

export const COMMANDS = {
  launch: {
    usage:
      "bin/verify launch [--client <slug>] [--season-state table-only|two-seasons|past-season|playoff-15|playoff-16|playoff-17]",
    about:
      "Builds one client against its own local API, and keeps a site server and the API alive on free ports. The default client is cpc. --season-state makes the temp root of that state, and the build and the API read it. The cleanup removes the root.",
    example: "bin/verify launch --client cpc --season-state two-seasons",
    flags: { client: "value", "season-state": SEASON_STATES },
  },
  "season-root": {
    usage:
      "bin/verify season-root --state table-only|two-seasons|past-season|playoff-15|playoff-16|playoff-17 [--client <slug>]",
    about:
      "Makes a temp root with a copy of one client in a season state, and prints its path. table-only adds the table of the next season and an empty published folder. two-seasons also copies weeks 06 and 07 as the next season. past-season names each season folder and value as the season before. playoff-15, playoff-16, and playoff-17 hold cpc with the season 2025 alone, built by the pipeline from its fixture through that week. The caller removes the root.",
    example: "bin/verify season-root --state two-seasons",
    flags: { state: SEASON_STATES, client: "value" },
    required: ["state"],
  },
  doctor: {
    usage: "bin/verify doctor",
    about: "Checks the live instance and changes nothing. Exit 1 when a check fails.",
    example: "bin/verify doctor",
    flags: {},
  },
  browser: {
    usage: `bin/verify browser <action> [<option> ...], with the actions ${Object.keys(ACTIONS).join(", ")}`,
    about:
      "Sends one user action to the page of the browser session. A failed action exits 1 and prints the ARIA snapshot.",
    example: "bin/verify browser open / --size phone",
    actions: ACTIONS,
  },
  run: {
    usage: "bin/verify run --out <folder> -- <command> [<arg> ...]",
    about:
      "Runs a terminal command in the current folder, and writes the command, its stdout, its stderr, and its exit code to <folder>/output.txt.",
    example: "bin/verify run --out evidence/AT-6/help -- make -C apps/pipeline help",
    flags: { out: "value" },
    required: ["out"],
    rest: true,
  },
  cleanup: {
    usage: "bin/verify cleanup",
    about:
      "Stops the browser session, the site server, and the API of the instance, and checks each port. It keeps each proof file.",
    example: "bin/verify cleanup",
    flags: {},
  },
  map: {
    usage: `bin/verify map <action> [<option> ...], with the actions ${Object.keys(MAP_ACTIONS).join(", ")}`,
    about: "Checks the feature map, or drives the recipe of one feature with no agent.",
    example: "bin/verify map check",
    actions: MAP_ACTIONS,
  },
  pick: {
    usage: "bin/verify pick [--base <ref>] [<file> ...]",
    about:
      "Prints each feature of pick.json that the diff since the merge base picks, one per line. Each file named stands in for the diff. The default base is main.",
    example: "bin/verify pick apps/site/src/app/_routes/rankings/page.tsx",
    flags: { base: "value" },
    words: "file",
  },
  smoke: {
    usage:
      "bin/verify smoke --out <folder> [--client <slug>] [--map <features folder>] [<feature> ...]",
    about:
      "Drives the recipe of each named feature of pick.json at each smoke size, and writes smoke.log and the proof into the folder. It uses the live instance when Doctor is green for the client, and otherwise launches its own instance and stops it at the end. No name drives each feature.",
    example: 'bin/verify smoke --out evidence/smoke "Power rankings"',
    flags: { out: "value", client: "value", map: "value" },
    required: ["out"],
    words: "feature",
  },
  "property-run": {
    usage:
      "bin/verify property-run --out <folder> [--time <limit>] [--client <slug>] [--start <route>] [--width <px>] [--height <px>] [--build-now <time>] [--grade]",
    about:
      "Launches its own instance of one client with no model key, and lets Bombadil explore the site with random actions for the time limit. It writes run.log, run.trace, and api.log into the folder, and prints one violation: line per property and URL. The defaults are 3m, cpc, /, 1024, and 768. --grade adds one action that fills a two-team trade and presses Grade the Trade. It never uses the live instance.",
    example: "bin/verify property-run --out /tmp/property/run-1 --time 3m --width 390 --height 660",
    flags: {
      out: "value",
      time: "value",
      client: "value",
      start: "value",
      width: "value",
      height: "value",
      "build-now": "value",
      grade: "switch",
    },
    required: ["out"],
  },
  features: {
    usage: "bin/verify features [--map <features folder>]",
    about: "Lists each feature of the map, with its file and its sub-feature ids.",
    example: "bin/verify features",
    flags: { map: "value" },
  },
  help: {
    usage: "bin/verify help [<command> [<action>]]",
    about: "Prints the help of the CLI, of one command, or of one browser action.",
    example: "bin/verify help browser click",
    flags: {},
  },
};

const TOP_USAGE = `Usage: bin/verify <command> [<option> ...], with the commands ${Object.keys(COMMANDS).join(", ")}`;

const usageOf = (spec) => `Usage: ${spec.usage}`;

function readFlags(words, spec) {
  const flags = {};
  const positionals = [];
  const known = Object.keys(spec.flags);
  for (let index = 0; index < words.length; index += 1) {
    const word = words[index];
    if (!word.startsWith("--")) {
      positionals.push(word);
      continue;
    }
    const [name, inline] = word.slice(2).split(/=(.*)/s);
    const kind = spec.flags[name];
    if (!kind) {
      const message = known.length
        ? `unknown flag "${word}". The nearest flag is "--${nearest(name, known)}".`
        : `unknown flag "${word}". This command takes no flag.`;
      throw new CliError(2, message, { usage: usageOf(spec) });
    }
    if (kind === "switch") {
      flags[name] = true;
      continue;
    }
    const value = inline ?? words[(index += 1)];
    if (value === undefined || value === "")
      throw new CliError(2, `the flag "--${name}" needs a value`, { usage: usageOf(spec) });
    if (kind === "seconds" && !/^[1-9]\d*$/.test(value))
      throw new CliError(2, `--${name} takes a whole count of seconds, not "${value}"`, {
        usage: usageOf(spec),
      });
    if (kind === "shares" && !/^(0(\.\d+)?|1),(0(\.\d+)?|1)$/.test(value))
      throw new CliError(
        2,
        `--${name} takes two shares from 0 to 1, such as 0.8,0.5, not "${value}"`,
        {
          usage: usageOf(spec),
        },
      );
    if (Array.isArray(kind) && !kind.includes(value)) {
      const choices = `${kind.slice(0, -1).join(", ")}, or ${kind.at(-1)}`;
      throw new CliError(
        2,
        `--${name} takes ${choices}, not "${value}". The nearest is "${nearest(value, kind)}".`,
        {
          usage: usageOf(spec),
        },
      );
    }
    flags[name] = value;
  }
  return { flags, positionals };
}

function checkHandle(flags, spec, label) {
  const given = ["role", "text", "selector"].filter((key) => key in flags);
  const stop = (message) => new CliError(2, message, { usage: usageOf(spec) });
  if ("name" in flags && !("role" in flags)) throw stop("--name needs --role");
  if (given.length > 1) throw stop(`${label} takes one of --role, --text, and --selector`);
  if (spec.handle === "required" && given.length === 0)
    throw stop(`${label} needs --role, --text, or --selector`);
}

function checkTogether(flags, spec, label) {
  const missing = spec.together.filter((name) => !(name in flags));
  if (missing.length === 0 || missing.length === spec.together.length) return;
  const names = spec.together.map((name) => `--${name}`);
  throw new CliError(
    2,
    `${label} takes ${names.slice(0, -1).join(", ")}, and ${names.at(-1)} together, and it has ${missing.map((name) => `no --${name}`).join(" and ")}`,
    { usage: usageOf(spec) },
  );
}

export function parseCommand(argv) {
  const dash = argv.indexOf("--");
  const words = dash === -1 ? argv : argv.slice(0, dash);
  const rest = dash === -1 ? [] : argv.slice(dash + 1);
  const help = words.includes("--help") || words.includes("-h");
  const plain = words.filter((word) => word !== "--help" && word !== "-h");
  const [command, ...tail] = plain;
  if (!command) {
    if (help) return { command: "help", positionals: [], flags: {}, rest, help: false };
    throw new CliError(2, "name a command", { usage: TOP_USAGE, next: "bin/verify help" });
  }
  const top = COMMANDS[command];
  if (!top) {
    const near = nearest(command, Object.keys(COMMANDS));
    throw new CliError(2, `unknown command "${command}". The nearest command is "${near}".`, {
      usage: TOP_USAGE,
      next: `bin/verify ${near} --help`,
    });
  }
  if (command === "help") return { command, positionals: tail, flags: {}, rest, help: false };
  let spec = top;
  let action;
  let args = tail;
  if (top.actions) {
    [action, ...args] = tail;
    if (!action) {
      if (help) return { command, flags: {}, positionals: [], rest, help };
      throw new CliError(2, `name a ${command} action`, {
        usage: usageOf(top),
        next: `bin/verify ${command} --help`,
      });
    }
    spec = top.actions[action];
    if (!spec) {
      const near = nearest(action, Object.keys(top.actions));
      throw new CliError(2, `unknown action "${action}". The nearest action is "${near}".`, {
        usage: usageOf(top.actions[near]),
        next: `bin/verify ${command} ${near} --help`,
      });
    }
  }
  if (help) return { command, action, flags: {}, positionals: [], rest, help };
  const label = action ? `${command} ${action}` : command;
  const { flags, positionals } = readFlags(args, spec);
  const routes = spec.route || spec.word ? 1 : 0;
  if (spec.route && !positionals[0]?.startsWith("/"))
    throw new CliError(2, `${label} needs a route that starts with /`, { usage: usageOf(spec) });
  if (spec.word && !positionals[0])
    throw new CliError(2, `${label} needs a ${spec.word}`, { usage: usageOf(spec) });
  if (!spec.words && positionals.length > routes)
    throw new CliError(2, `${label} takes no word "${positionals[routes]}"`, {
      usage: usageOf(spec),
    });
  for (const name of spec.required ?? [])
    if (!(name in flags))
      throw new CliError(2, `${label} needs --${name}`, { usage: usageOf(spec) });
  if (spec.handle) checkHandle(flags, spec, label);
  if (spec.together) checkTogether(flags, spec, label);
  if (spec.rest && rest.length === 0)
    throw new CliError(2, `${label} needs a command after --`, { usage: usageOf(spec) });
  if (!spec.rest && dash !== -1)
    throw new CliError(2, `${label} takes no words after --`, { usage: usageOf(spec) });
  return { command, action, flags, positionals, rest, help };
}

export function helpLines(command, action) {
  if (!command) {
    return [
      TOP_USAGE,
      "Drives a live instance of one client: one command per user action.",
      "A printed path keeps the form of its flag: a relative flag prints relative, an absolute flag prints absolute.",
      ...Object.entries(COMMANDS).map(([name, spec]) => `  ${name.padEnd(8)} ${spec.about}`),
      "Example: bin/verify launch --client cpc",
      "Run bin/verify <command> --help for the help of one command.",
      "ok: help of bin/verify",
    ];
  }
  const top = COMMANDS[command];
  if (!top) throw parseError([command]);
  const spec = action ? top.actions?.[action] : top;
  if (!spec) throw parseError([command, action]);
  const lines = [usageOf(spec), spec.about];
  if (spec.actions && !action)
    lines.push(
      ...Object.entries(spec.actions).map(([name, each]) => `  ${name.padEnd(10)} ${each.about}`),
    );
  return [
    ...lines,
    `Example: ${spec.example}`,
    `ok: help of bin/verify ${[command, action].filter(Boolean).join(" ")}`,
  ];
}

function parseError(argv) {
  try {
    parseCommand(argv);
  } catch (error) {
    return error;
  }
  return new CliError(2, `no help for ${argv.join(" ")}`, { next: "bin/verify help" });
}
