# About this fork

This is [Yomitan](https://github.com/yomidevs/yomitan) plus a click-to-increment lookup counter on each term entry.
The counter lives in `ext/js/display/display-lookup-counter.js`. It is wired up in `popup-main.js` and `search-main.js`, and styled at the end of `ext/css/display.css`.

Counts are kept in the extension's local browser storage. Removing the extension deletes them, and Yomitan's settings backup does not include them.

## Install

```sh
npm ci
npm run build -- --default
```

Then open `chrome://extensions`, turn on Developer mode, choose "Load unpacked" and select the `ext` folder.
Keep this folder where it is: the browser derives the extension's ID, and so its storage, from the path.

## Update from upstream

Press "Sync fork" on GitHub, or run:

```sh
gh api -X POST repos/c-ehrlich/yomitan/merge-upstream -f branch=master
```

Then update the local copy and reload the extension in `chrome://extensions`:

```sh
git pull
npm ci
npm run build -- --default
```

If GitHub reports a conflict, run `git fetch upstream && git merge upstream/master` locally, resolve it and push.
