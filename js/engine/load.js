// PARAXITICAL — downloads that can't hang. A request on a bad line may never answer and never fail either, and whoever waits
// for it waits for good. Here each try has its time, the next one gets more, and after the last one it is an error.
export async function getBytes(url, { times = [20, 40, 60], ...o } = {}) {
  for (let i = 0; ; i++) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), times[i] * 1000);
    try {
      const r = await fetch(url, { ...o, signal: stop.signal });
      if (!r.ok) throw Object.assign(new Error(url + ': ' + r.status), { gone: r.status < 500 });
      return await r.arrayBuffer();
    } catch (e) {
      if (e.gone || i + 1 >= times.length) throw e;
      await new Promise(f => setTimeout(f, 500));
    } finally { clearTimeout(timer); }
  }
}
export const gunzip = (bytes) => new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); // (the server may not do it)
