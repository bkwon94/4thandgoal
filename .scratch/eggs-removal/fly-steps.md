# Eggs removal: the manual steps on Fly

Brian runs these steps by hand after the PR merges and the deploy ends. The code change touches nothing on Fly.
The Fly app is `cpcfantasy-api`. Only the client `cpc` has the `eggs` package, so one commissioner key exists.

Run each step, then run its check.

## Step 1: Delete the egg folder on the volume

Command:

```
fly ssh console -a cpcfantasy-api -C "rm -rf /data/eggs"
```

Check. The command prints `No such file or directory` and exits non-zero:

```
fly ssh console -a cpcfantasy-api -C "ls /data/eggs"
```

## Step 2: Unset the commissioner key

Command:

```
fly secrets unset CORNERSTONE_COMMISSIONER_KEY_CPC -a cpcfantasy-api
```

Check. The command prints nothing:

```
fly secrets list -a cpcfantasy-api | grep COMMISSIONER
```

## Step 3: Check that the API runs

Check. The first command answers `200`. The second answers `404`:

```
curl -s -o /dev/null -w "%{http_code}\n" https://cpcfantasy-api.fly.dev/health
curl -s -o /dev/null -w "%{http_code}\n" https://cpcfantasy-api.fly.dev/clients/cpc/eggs/board
```

## Outside the repo

The folder `~/cpc-eggs/` on the Mac of Brian is not in the repo. Brian deletes it if he wants.
