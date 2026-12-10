# AT-17: each egg line of the Kind 2 files, with 2 lines of context

Command per file: git grep -n -i -C2 egg -- <file>. The lines are complete, with no cut.

### apps/api/tests/test_api.py

```
apps/api/tests/test_api.py-232-
apps/api/tests/test_api.py-233-
apps/api/tests/test_api.py:234:@pytest.mark.parametrize("method, path", [("GET", "/clients/cpc/eggs/board"), ("POST", "/clients/cpc/eggs/check")])
apps/api/tests/test_api.py:235:def test_an_eggs_path_answers_404_with_the_passphrase_and_without(settings, sources, method, path):
apps/api/tests/test_api.py-236-    client = _client(settings, sources)
apps/api/tests/test_api.py-237-    assert client.request(method, path, headers=HEADERS, json={}).status_code == 404
--
apps/api/tests/test_api.py-239-
apps/api/tests/test_api.py-240-
apps/api/tests/test_api.py:241:def test_the_settings_need_no_commissioner_key_and_no_eggs_folder(monkeypatch, tmp_path):
apps/api/tests/test_api.py:242:    for name in ("CORNERSTONE_COMMISSIONER_KEY_CPC", "CORNERSTONE_EGGS_DIR"):
apps/api/tests/test_api.py-243-        monkeypatch.delenv(name, raising=False)
apps/api/tests/test_api.py-244-    monkeypatch.setenv("CORNERSTONE_PASSPHRASE_CPC", "secret")
```

### apps/pipeline/tests/test_cli.py

```
apps/pipeline/tests/test_cli.py-325-
apps/pipeline/tests/test_cli.py-326-
apps/pipeline/tests/test_cli.py:327:def test_the_cli_has_no_egg_command_and_publish_takes_no_egg_file(capsys):
apps/pipeline/tests/test_cli.py-328-    # A parse of an unknown command or an unknown option exits with 2 and names it, through the public parser.
apps/pipeline/tests/test_cli.py-329-    from cornerstone import cli
apps/pipeline/tests/test_cli.py-330-
apps/pipeline/tests/test_cli.py:331:    for command in ("egg-draft", "egg-drop"):
apps/pipeline/tests/test_cli.py-332-        with pytest.raises(SystemExit) as stop:
apps/pipeline/tests/test_cli.py-333-            cli.build_parser().parse_args([command])
--
apps/pipeline/tests/test_cli.py-336-    publish = ["publish", "--client", "cpc", "--season", "2026", "--week", "8"]
apps/pipeline/tests/test_cli.py-337-    with pytest.raises(SystemExit) as stop:
apps/pipeline/tests/test_cli.py:338:        cli.build_parser().parse_args([*publish, "--eggs-file", "eggs.toml"])
apps/pipeline/tests/test_cli.py-339-    assert stop.value.code == 2
apps/pipeline/tests/test_cli.py:340:    assert "unrecognized arguments: --eggs-file" in capsys.readouterr().err
apps/pipeline/tests/test_cli.py-341-
apps/pipeline/tests/test_cli.py-342-
```

### apps/pipeline/tests/test_client.py

```
apps/pipeline/tests/test_client.py-161-
apps/pipeline/tests/test_client.py-162-
apps/pipeline/tests/test_client.py:163:def test_a_client_with_the_eggs_package_fails_and_names_eggs(tmp_path):
apps/pipeline/tests/test_client.py:164:    # AT-14: the repo has no eggs package, so the client check does not accept it.
apps/pipeline/tests/test_client.py:165:    folder = _copy(tmp_path, '"midseason", "sim"]', '"midseason", "sim", "eggs"]')
apps/pipeline/tests/test_client.py-166-    with pytest.raises(ClientError) as err:
apps/pipeline/tests/test_client.py-167-        read_client_values(folder, VALUE_MODELS)
apps/pipeline/tests/test_client.py-168-    # The temp path holds the test name, so the check reads the line of the rule, not the whole message.
apps/pipeline/tests/test_client.py:169:    assert "- packages.6: 'eggs' is not a value it accepts. Input should be 'week', 'rankings', 'managers', " \
apps/pipeline/tests/test_client.py-170-        "'waiver', 'analyzer', 'sim' or 'midseason'" in str(err.value)
apps/pipeline/tests/test_client.py-171-    assert str(folder / "client.toml") in str(err.value)
apps/pipeline/tests/test_client.py-172-
apps/pipeline/tests/test_client.py-173-
apps/pipeline/tests/test_client.py:174:def test_the_client_schema_accepts_no_eggs_package():
apps/pipeline/tests/test_client.py:175:    # AT-14: the exported schema of the kernel keys lists each package that a client may take, and eggs is not one.
apps/pipeline/tests/test_client.py:176:    assert "eggs" not in get_args(PackageName)
apps/pipeline/tests/test_client.py:177:    assert '"eggs"' not in (ROOT / "packages" / "league" / "python" / "src" / "league" / "client.schema.json").read_text(
apps/pipeline/tests/test_client.py-178-        encoding="utf-8")
apps/pipeline/tests/test_client.py-179-
```

### apps/site/e2e/floor.spec.ts

```
apps/site/e2e/floor.spec.ts-659-}
apps/site/e2e/floor.spec.ts-660-
apps/site/e2e/floor.spec.ts:661:/* Seam 1 of eggs-removal: the home page shows no egg banner, and the old egg board path /eggs/ shows the same 404 page as a
apps/site/e2e/floor.spec.ts-662-   path that no page has. The menu check sits in menu-sheet.spec.ts. */
apps/site/e2e/floor.spec.ts:663:test("the home page shows no egg banner", async ({ page }) => {
apps/site/e2e/floor.spec.ts-664-  await openPage(page, `${server.url}/`, "dark");
apps/site/e2e/floor.spec.ts:665:  await expect(page.getByRole("region", { name: "Egg drop" })).toHaveCount(0);
apps/site/e2e/floor.spec.ts:666:  await expect(page.locator('a[href*="egg"]')).toHaveCount(0);
apps/site/e2e/floor.spec.ts-667-});
apps/site/e2e/floor.spec.ts-668-
apps/site/e2e/floor.spec.ts:669:test("the old egg board path shows the same 404 page as a path that no page has", async ({
apps/site/e2e/floor.spec.ts-670-  page,
apps/site/e2e/floor.spec.ts-671-}) => {
--
apps/site/e2e/floor.spec.ts-673-  expect(missing?.status()).toBe(404);
apps/site/e2e/floor.spec.ts-674-  const missingText = await page.locator("body").innerText();
apps/site/e2e/floor.spec.ts:675:  const response = await page.goto(`${server.url}/eggs/`);
apps/site/e2e/floor.spec.ts-676-  expect(response?.status()).toBe(404);
apps/site/e2e/floor.spec.ts-677-  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
```

### apps/site/e2e/menu-sheet.spec.ts

```
apps/site/e2e/menu-sheet.spec.ts-121-});
apps/site/e2e/menu-sheet.spec.ts-122-
apps/site/e2e/menu-sheet.spec.ts:123:/* Seam 1 of eggs-removal: the open menu sheet lists no entry that names eggs or an egg board. */
apps/site/e2e/menu-sheet.spec.ts:124:test("the menu sheet lists no egg entry", async ({ page }) => {
apps/site/e2e/menu-sheet.spec.ts-125-  await page.route(
apps/site/e2e/menu-sheet.spec.ts-126-    (url) => url.hostname !== "127.0.0.1",
--
apps/site/e2e/menu-sheet.spec.ts-131-  const sheet = page.locator("[data-menu-sheet]:not([data-slot='drawer-backdrop'])");
apps/site/e2e/menu-sheet.spec.ts-132-  await expect(sheet).toBeVisible();
apps/site/e2e/menu-sheet.spec.ts:133:  await expect(sheet.getByRole("link", { name: /egg/i })).toHaveCount(0);
apps/site/e2e/menu-sheet.spec.ts:134:  await expect(sheet.locator('a[href*="egg"]')).toHaveCount(0);
apps/site/e2e/menu-sheet.spec.ts:135:  expect(await sheet.innerText()).not.toMatch(/egg/i);
apps/site/e2e/menu-sheet.spec.ts-136-});
```
