// Workaround for Windows exFAT drives where fs.readlink throws EISDIR instead of EINVAL on regular files
const fs = require("fs");

if (process.platform === "win32") {
  const origReadlinkSync = fs.readlinkSync.bind(fs);
  fs.readlinkSync = function patchedReadlinkSync(path, options) {
    try {
      return origReadlinkSync(path, options);
    } catch (err) {
      if (err && err.code === "EISDIR") {
        err.code = "EINVAL";
      }
      throw err;
    }
  };

  const origReadlink = fs.readlink.bind(fs);
  fs.readlink = function patchedReadlink(path, options, callback) {
    if (typeof options === "function") {
      callback = options;
      options = undefined;
    }
    const wrappedCb = (err, linkString) => {
      if (err && err.code === "EISDIR") {
        err.code = "EINVAL";
      }
      callback(err, linkString);
    };
    return options === undefined
      ? origReadlink(path, wrappedCb)
      : origReadlink(path, options, wrappedCb);
  };

  if (fs.promises && fs.promises.readlink) {
    const origPromisesReadlink = fs.promises.readlink.bind(fs.promises);
    fs.promises.readlink = async function patchedPromisesReadlink(path, options) {
      try {
        return await origPromisesReadlink(path, options);
      } catch (err) {
        if (err && err.code === "EISDIR") {
          err.code = "EINVAL";
        }
        throw err;
      }
    };
  }
}
