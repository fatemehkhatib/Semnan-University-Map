import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';

// Expose the same callback contract as the browser GPS API. The watch handle
// exists before Android completes its asynchronous permission prompt.
export function locationAdapter(plugin) {
  function failure(error) {
    const reason = String(error?.code ?? '') + ' ' + String(error?.message ?? error);
    if (/0003|0008|permission|denied/i.test(reason)) return { code: 1 };
    if (/0007|0009|disabled|not enabled|settings/i.test(reason)) return { code: 4 };
    if (/0010|timeout|timed out/i.test(reason)) return { code: 3 };
    return { code: 2 };
  }
  async function authorize() {
    const granted = p => p.location === 'granted' || p.coarseLocation === 'granted';
    const status = await plugin.checkPermissions();
    if (!granted(status) && !granted(await plugin.requestPermissions())) {
      throw new Error('Location permission denied');
    }
  }
  function clearWatch(handle) {
    handle.stopped = true;
    if (handle.id != null) {
      const id = handle.id;
      handle.id = null;
      plugin.clearWatch({ id }).catch(() => {});
    }
  }
  return {
    async getCurrentPosition(success, fail, options) {
      let position;
      try {
        await authorize();
        position = await plugin.getCurrentPosition(options);
      } catch (error) {
        fail(failure(error));
        return;
      }
      success(position);
    },
    watchPosition(success, fail, options) {
      const handle = { stopped: false, id: null };
      function stopWithError(error) {
        if (handle.stopped) return;
        clearWatch(handle);
        fail(failure(error));
      }
      authorize().then(async () => {
        if (handle.stopped) return;
        handle.id = await plugin.watchPosition({
          ...options, timeout: 10000, minimumUpdateInterval: 1000, interval: 2000
        }, (pos, error) => {
          if (handle.stopped) return;
          if (error || !pos) stopWithError(error);
          else success(pos);
        });
        if (handle.stopped) clearWatch(handle);
      }).catch(stopWithError);
      return handle;
    },
    clearWatch
  };
}

if (Capacitor.getPlatform() === 'android') {
  window.campusLocation = locationAdapter(Geolocation);
}
