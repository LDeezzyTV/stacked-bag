// Where a game portal's SDK plugs in. Until sdk.rewarded is set, no ad button shows and nothing in here does anything.
//
// CrazyGames: sdk.rewarded = () => new Promise(ok => CrazyGames.SDK.ad.requestAd('rewarded', { adFinished: () => ok(true), adError: () => ok(false) }))
// Poki:       sdk.rewarded = () => PokiSDK.rewardedBreak()
export const sdk = {
  rewarded: null,       // show a rewarded ad, then answer true if they watched it to the end
  loaded() {},          // the course is ready to play
  playing(on) {},       // a hole started (true) or stopped (false). Portals ask for gameplayStart and gameplayStop here
  runComplete(run) {},  // a good spot for a normal ad between runs
};
export const ads = () => typeof sdk.rewarded === 'function';
const watch = async kind => ads() && await sdk.rewarded(kind) === true;

// The Tour, once per course: hit the last shot again
export const onShotMulligan = () => watch('mulligan');
// The Tour, once per course: double the cash from the hole you just made
export const onDoubleReward = () => watch('double');
// Once at the end of a daily or a Tour. run = { mode, points, holes, toPar }
export const onRunComplete = run => sdk.runComplete(run);
