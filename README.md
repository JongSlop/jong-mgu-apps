# jong-mgu-apps

Apps for the BMW iDrive 7 head unit (MGU), installed through
[MGU Store](https://github.com/robertnisipeanu/mgu-store) as a repo-tree source:
the head unit reads `mgu-repo.json` and builds each app from source.

| App | Version | What it does |
|---|---|---|
| `speedcam_blitzerde` | 0.7.0 | SpeedCam with live mobile speed traps in Germany from blitzer.de |

## Install

In the Store: Settings → **Add source** → `JongSlop/jong-mgu-apps`, then pick the
branch `main`. The app then shows on the Store page.

## SpeedCam Blitzer.de

A fork of SpeedCam (`speedcam_ua`) from
[Zakh294/bmw-sugar-apps](https://github.com/Zakh294/bmw-sugar-apps) (commit
`99b89b1`), with its own id so both can be installed side by side.

- Fixed cameras: the offline packs, as upstream. The monthly pack updates still
  come from upstream's repository (`config.packsUrl` in `app.json`).
- Mobile traps (new): `apps/speedcam_blitzerde/blitzer.js` asks the blitzer.de
  map for mobile traps within 15 km of the car every 3 minutes, and sooner after
  5 km, while the German pack is in use. Setting: "Live mobile traps (blitzer.de, DE only)".
  Needs internet on the head unit (mgu-uplink).

**Before using it:**

- In Germany, §23 Abs. 1c StVO forbids the driver from using speed trap
  warnings (€75 fine and 1 point). Warnings stay off there unless you set
  "Countries where warnings are not allowed" to on.
- blitzer.de has no public API. This uses the endpoint its web map reads, which
  can change or be blocked at any time; its terms likely don't allow this use.
  Personal use only.
- Every poll sends an area around the car's position to blitzer.de.

## Layout

- `apps/<id>/`: the app (Node 8.16.2 on the car).
- `kit/`: the vendored MGU App Kit (cauliflowermossgrape, MIT), unchanged from upstream.
- `tools/store_build.py`: the Store's build step (runs on the head unit with Python 3.12).
- `tools/<id>/`, `data/<id>/`: upstream's pack and data tools.
- `test/<id>/`: tests.

## Tests

```sh
node test/speedcam_blitzerde/unit.js
node test/speedcam_blitzerde/blitzer_test.js          # LIVE=1 also asks blitzer.de once
node test/speedcam_blitzerde/e2e_drive.js
python3 test/speedcam_blitzerde/packs_test.py
python3 test/speedcam_blitzerde/store_build_test.py
python3 kit/tools/build.py --preview-only speedcam_blitzerde
```

## License

MIT (`LICENSE`); third-party parts keep their own licences, listed there.
