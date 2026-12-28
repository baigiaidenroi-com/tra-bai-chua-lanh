// Storage failures must not prevent the login screen from rendering.
var S16StorageUnavailable = false;
function s16SafeStorage(kind) {
  var fallback = Object.create(null), removed = Object.create(null), nativeStore = null;
  try { nativeStore = window[kind]; var probe = '__s16_probe__'; nativeStore.setItem(probe, '1'); nativeStore.removeItem(probe); }
  catch (err) { S16StorageUnavailable = true; nativeStore = null; }
  return {
    getItem: function (k) { k = String(k); if (removed[k]) return null; if (Object.prototype.hasOwnProperty.call(fallback, k)) return fallback[k]; try { return nativeStore ? nativeStore.getItem(k) : null; } catch (e) { S16StorageUnavailable = true; return null; } },
    setItem: function (k, v) { k = String(k); fallback[k] = String(v); delete removed[k]; try { if (nativeStore) nativeStore.setItem(k, String(v)); } catch (e) { S16StorageUnavailable = true; } },
    removeItem: function (k) { k = String(k); delete fallback[k]; removed[k] = true; try { if (nativeStore) nativeStore.removeItem(k); } catch (e) { S16StorageUnavailable = true; } },
    keys: function () { var keys = Object.keys(fallback); try { if (nativeStore) for (var i = 0; i < nativeStore.length; i++) { var k = nativeStore.key(i); if (k && keys.indexOf(k) < 0) keys.push(k); } } catch (e) {} return keys.filter(function (k) { return !removed[k]; }); }
  };
}
var S16Local = s16SafeStorage('localStorage'), S16Session = s16SafeStorage('sessionStorage');
S16Local.removeItem('s16_adm_tk');
