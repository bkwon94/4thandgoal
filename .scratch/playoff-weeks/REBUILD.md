# Playoff weeks: the approved diffs of the rebuild

Each line names one changed value of week 14. PR-1 adds the key `edition` to the facts file and the page file.

- cpc facts.json $.data.edition: the build writes the edition of the week; a file with no edition key reads as regular, so no page changes.
- cpc page.json $.edition: the build writes the edition of the week; a file with no edition key reads as regular, so no page changes.
- norcal facts.json $.data.edition: the build writes the edition of the week; a file with no edition key reads as regular, so no page changes.
- norcal page.json $.edition: the build writes the edition of the week; a file with no edition key reads as regular, so no page changes.
