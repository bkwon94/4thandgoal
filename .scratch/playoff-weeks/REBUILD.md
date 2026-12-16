# Playoff weeks: the approved diffs of the rebuild

Each line names one changed value of week 14. PR-1 adds the key `edition` to the facts file and the page file.

- cpc facts.json $.data.edition: the build writes the edition of the week; a file with no edition key reads as regular, so no page changes.
- cpc page.json $.edition: the build writes the edition of the week; a file with no edition key reads as regular, so no page changes.
- norcal facts.json $.data.edition: the build writes the edition of the week; a file with no edition key reads as regular, so no page changes.
- norcal page.json $.edition: the build writes the edition of the week; a file with no edition key reads as regular, so no page changes.
- cpc topics.json $.teams.1[5].block: PR-5: the schedule strip of Your season stops at the last regular week, so week 14 has no schedule block of week 15.
- cpc topics.json $.teams.2[5].block: PR-5: the schedule strip of Your season stops at the last regular week, so week 14 has no schedule block of week 15.
- cpc topics.json $.teams.5[5].block: PR-5: the schedule strip of Your season stops at the last regular week, so week 14 has no schedule block of week 15.
- cpc topics.json $.teams.8[5].block: PR-5: the schedule strip of Your season stops at the last regular week, so week 14 has no schedule block of week 15.
- norcal topics.json $.teams.3[5].block: PR-5: the schedule strip of Your season stops at the last regular week, so week 14 has no schedule block of week 15.
- norcal topics.json $.teams.6[5].block: PR-5: the schedule strip of Your season stops at the last regular week, so week 14 has no schedule block of week 15.
- norcal topics.json $.teams.8[5].block: PR-5: the schedule strip of Your season stops at the last regular week, so week 14 has no schedule block of week 15.
- norcal topics.json $.teams.10[5].block: PR-5: the schedule strip of Your season stops at the last regular week, so week 14 has no schedule block of week 15.
