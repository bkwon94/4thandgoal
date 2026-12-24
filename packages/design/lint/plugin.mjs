import e2eNoFixedWait from "./rules/e2e-no-fixed-wait.mjs";
import e2eSettledTeamPicker from "./rules/e2e-settled-team-picker.mjs";
import noArbitraryValue from "./rules/no-arbitrary-value.mjs";
import noRawColor from "./rules/no-raw-color.mjs";
import noRawElement from "./rules/no-raw-element.mjs";
import testNoFakeTimersWithMotion from "./rules/test-no-fake-timers-with-motion.mjs";
import testNoGlobalWrite from "./rules/test-no-global-write.mjs";
import testNoHandRestore from "./rules/test-no-hand-restore.mjs";
import testNoModuleSpy from "./rules/test-no-module-spy.mjs";
import testNoStorageSpy from "./rules/test-no-storage-spy.mjs";
import useLines from "./rules/use-lines.mjs";

export default {
  meta: { name: "design" },
  rules: {
    "e2e-no-fixed-wait": e2eNoFixedWait,
    "e2e-settled-team-picker": e2eSettledTeamPicker,
    "no-arbitrary-value": noArbitraryValue,
    "no-raw-color": noRawColor,
    "no-raw-element": noRawElement,
    "test-no-fake-timers-with-motion": testNoFakeTimersWithMotion,
    "test-no-global-write": testNoGlobalWrite,
    "test-no-hand-restore": testNoHandRestore,
    "test-no-module-spy": testNoModuleSpy,
    "test-no-storage-spy": testNoStorageSpy,
    "use-lines": useLines,
  },
};
