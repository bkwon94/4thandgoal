# Bye week on the manager page: the plan

## PR-1: The manager page shows the bye week

- [x] Depends on: none
- [x] Files: `apps/pipeline/`, `apps/site/`
- [x] Change: the managers file holds the bye week, and the row of a top performer shows it.
- [x] Result: a top performer row shows a coming bye.
- [x] Unit: the tests of the managers file pass.
- [x] Live:

AT-1: A top performer row shows a coming bye
Flow: Manager page
When: the reader opens the manager page of The Blue Tent.
Then: the row of a top performer reads "Bye <week>" on one line.

AT-2: Retired. The old bye label

- [x] Perf: n/a: the page reads one more field.

## PR-2: The league page shows the bye count

- [x] Depends on: PR-1
- [x] Files: `apps/site/`
- [x] Change: each team row counts its players on bye.
- [x] Result: each team row reads "<n> on bye".
- [x] Unit: the tests of the league page pass.
- [x] Live:

AT-3: The league page shows the bye count of each team
Flow: Week report
When: the reader opens the week report.
Then: each team row reads "<n> on bye".

- [x] Perf: n/a: the count reads the same field.
