# Codenames mobile app

Expo app for iOS. Talks to the [codenames-api](https://github.com/Rileyp33/codenames-api) Rails server.

    npm install
    npx expo run:ios

- The server address is set only in `src/utils/config.js`.
- The `ios` folder is generated from `app.json` and is not committed.
- To ship a TestFlight build, push a tag: `git tag testflight-1 && git push origin testflight-1`.
  This needs the repository secrets `ASC_KEY`, `ASC_KEY_ID` and `ASC_ISSUER_ID`.
