const { AsyncLocalStorage } = require('async_hooks');

const storage = new AsyncLocalStorage();

function getContext() {
  return storage.getStore() || null;
}

function runWithContext(context, callback) {
  return storage.run(context, callback);
}

module.exports = { getContext, runWithContext };
