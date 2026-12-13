$ git -C <scratchpad>/main rev-parse HEAD
dbece6b2a686eb4a94c0db1f6cb8a2dce658eda2

This folder holds the main half of AT-21: main at dbece6b2a686eb4a94c0db1f6cb8a2dce658eda2.
The main checkout launched the real cpc with VERIFY_HOME=<scratchpad>/main-home bin/verify launch --client cpc.
The browser commands of session.txt ran with the bin/verify of the PR worktree and the same VERIFY_HOME,
because main has no storage action to read the value. The page and the stored value come from the build of main.
On main, the pick of the first team stores the bare roster id: cpc.your-team: 8.
