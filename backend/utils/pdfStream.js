"use strict";

const fs = require("fs");

/**
 * Streams a PDF from protected storage with Range support (browsers' PDF readers request ranges).
 * `full` is an absolute path the caller has already validated; `asAttachment` picks download vs inline.
 */
function streamPdf(req, res, full, downloadName, asAttachment) {
  if (!full || !fs.existsSync(full)) return res.status(404).json({ success: false, message: "The PDF is not available." });
  const size = fs.statSync(full).size;
  const safeName = downloadName.replace(/[^\w.-]+/g, "_");
  res.set({
    "Content-Type": "application/pdf",
    "Accept-Ranges": "bytes",
    "Content-Disposition": `${asAttachment ? "attachment" : "inline"}; filename="${safeName}"`,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, max-age=300",
  });
  const range = req.headers.range;
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range);
    let start = m && m[1] ? parseInt(m[1], 10) : 0;
    let end = m && m[2] ? parseInt(m[2], 10) : size - 1;
    if (m && !m[1] && m[2]) { start = size - parseInt(m[2], 10); end = size - 1; }
    if (!m || start > end || start < 0 || end >= size) {
      res.set("Content-Range", `bytes */${size}`);
      return res.status(416).end();
    }
    res.status(206).set({ "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": end - start + 1 });
    return fs.createReadStream(full, { start, end }).pipe(res);
  }
  res.set("Content-Length", size);
  fs.createReadStream(full).pipe(res);
}

module.exports = { streamPdf };
