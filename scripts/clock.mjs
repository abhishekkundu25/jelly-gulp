/** Goes into the page before anything else: its pictures come one after the other without a pause, and whoever waits for seconds waits for ours. What fails ends one picture and not the clock, as on a page: `breaks` is told. */
export const clock = () => {
  const waiting = [], turns = new MessageChannel(), later = [], usual = window.setTimeout.bind(window);
  let now = 0, id = 0;
  window.at = () => now / 1000;
  window.requestAnimationFrame = (call) => (waiting.push(call), ++id), window.cancelAnimationFrame = () => {};
  window.setTimeout = (call, much = 0, ...more) => (much < 500 ? usual(call, much, ...more) : (later.push([now + much, call]), 0));
  turns.port1.onmessage = () => {
    now += 1000 / 60;
    try { for (const call of waiting.splice(0)) call(now); } catch (error) { window.breaks?.(), usual(() => { throw error; }); }
    for (let i = later.length - 1; i >= 0; i--) if (later[i][0] <= now) later.splice(i, 1)[0][1]();
    window.after?.();
    usual(() => turns.port2.postMessage(0));
  };
  turns.port2.postMessage(0);
};
