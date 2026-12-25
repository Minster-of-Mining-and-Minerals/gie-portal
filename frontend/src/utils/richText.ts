/**
 * Quill 2 writes every space as &nbsp; in its HTML, which stops text from
 * wrapping on the public pages. Store ordinary spaces instead: run editor
 * output through this on change, and stored content through it on load.
 */
export const cleanRichText = (html: string) => html.replace(/&nbsp;/g, " ");
