/**
 * Tabs built on the ui-sdk Tabs: the root, the list, each tab, the indicator, and each panel.
 * It is the one place the site imports the ui-sdk Tabs. The list holds one tab stop and the arrow keys between its tabs.
 * Use it when: a row of choices switches which view shows, and one choice is always on.
 * Do not use it when: the row filters one list. Use `ToggleGroup`.
 */
"use client";

import * as React from "react";
import {
  Tabs as SdkTabs,
  TabsIndicator as SdkTabsIndicator,
  TabsList as SdkTabsList,
  TabsPanel as SdkTabsPanel,
  TabsTab as SdkTabsTab,
} from "@ui-sdk/react/tabs";

// Each part reports its state with aria-selected and data-selected, so the class of a part styles the chosen tab.
// The indicator reads its box from the --active-tab-* variables. A part passes no style of its own here.
function Tabs<T extends string = string>(props: React.ComponentProps<typeof SdkTabs<T>>) {
  return <SdkTabs<T> {...props} />;
}

function TabsList(props: React.ComponentProps<typeof SdkTabsList>) {
  return <SdkTabsList {...props} />;
}

function TabsTab(props: React.ComponentProps<typeof SdkTabsTab>) {
  return <SdkTabsTab {...props} />;
}

function TabsIndicator(props: React.ComponentProps<typeof SdkTabsIndicator>) {
  return <SdkTabsIndicator {...props} />;
}

function TabsPanel(props: React.ComponentProps<typeof SdkTabsPanel>) {
  return <SdkTabsPanel {...props} />;
}

export { Tabs, TabsIndicator, TabsList, TabsPanel, TabsTab };
