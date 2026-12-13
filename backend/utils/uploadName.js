/**
 * The name a file had on the uploader's computer, readable in any language.
 *
 * Multer (busboy) reads the name in a multipart upload as Latin-1, so a UTF-8
 * name such as "የማዕድን አዋጅ.pdf" arrives garbled. Decode it back; leave names that
 * are already proper Unicode, or that don't decode cleanly, as they are.
 */
function decodeUploadName(originalname) {
  const name = String(originalname ?? "");
  if (/[^\u0000-\u00ff]/.test(name)) return name; // already decoded
  const decoded = Buffer.from(name, "latin1").toString("utf8");
  return decoded.includes("\uFFFD") ? name : decoded;
}

/** The name to store in attachments.file_name (a 255-character column), extension kept. */
function storedUploadName(originalname) {
  const name = decodeUploadName(originalname).normalize("NFC").trim();
  if (name.length <= 255) return name;
  const dot = name.lastIndexOf(".");
  const ext = dot > 0 && name.length - dot <= 10 ? name.slice(dot) : "";
  return name.slice(0, 255 - ext.length) + ext;
}

module.exports = { decodeUploadName, storedUploadName };
