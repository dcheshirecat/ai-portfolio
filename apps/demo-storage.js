// The live demos keep everything in memory: nothing a visitor types is saved, and reloading starts fresh.
(() => {
  const data = {}, own = (name, value) => Object.defineProperty(data, name, { value, enumerable: false });
  own('getItem', k => Object.prototype.propertyIsEnumerable.call(data, k) ? data[k] : null);
  own('setItem', (k, v) => { data[k] = String(v); });
  own('removeItem', k => { if (Object.prototype.propertyIsEnumerable.call(data, k)) delete data[k]; });
  own('clear', () => { for (const k of Object.keys(data)) delete data[k]; });
  own('key', i => Object.keys(data)[i] ?? null);
  Object.defineProperty(data, 'length', { get: () => Object.keys(data).length });
  Object.defineProperty(window, 'localStorage', { value: data, configurable: true });
})();
