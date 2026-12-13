/**
 * Names for uploaded documents.
 *
 * Older uploads were saved with the label "Document" and a file name like
 * "1796633990544-849259295_Proc_No_678-2002_Mining_Operations.pdf"
 * (upload time, a random number, then the name with spaces turned into "_").
 */

/** "Proc No 678-2002 Mining Operations" from a stored file name; "" if nothing readable is left. */
export const readableFileName = (fileName: string | null | undefined) =>
    (fileName ?? "")
        .replace(/\.[a-z0-9]{1,8}$/i, "") // extension
        .replace(/^\d{10,}-\d+_/, "") // "<upload time>-<random>_" added by the server
        .replace(/_+/g, " ")
        .replace(/\s+/g, " ")
        .trim();

/** True for an empty label or the old placeholder "Document", which tell a reader nothing. */
export const isGenericLabel = (label: string | null | undefined) => {
    const text = (label ?? "").trim();
    return !text || /^documents?$/i.test(text);
};

/** The name to show for a document: its label, unless that is empty or just "Document". */
export const documentDisplayName = (label: string | null | undefined, fileName: string | null | undefined) =>
    isGenericLabel(label) ? readableFileName(fileName) || label?.trim() || "Document" : label!.trim();
