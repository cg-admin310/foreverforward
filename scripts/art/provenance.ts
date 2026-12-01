// Marks every AI-generated image we publish as AI-generated, in the file itself.
//
// Higgsfield's originals carry a C2PA provenance record, but resizing for the
// web can't keep it (it's bound to the original bytes), and the early
// downloads were previews without one. So each published file gets the IPTC
// "digital source type" that says it was made by AI, plus a credit line. The
// originals with their C2PA records stay in art/ (see docs/ART_DIRECTION.md).
//
//   import { aiXmp } from "../art/provenance";
//   sharp(src).jpeg().withXmp(aiXmp()).toFile(out)

const SOURCE = {
  generated: "http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia",
  composite: "http://cv.iptc.org/newscodes/digitalsourcetype/compositeWithTrainedAlgorithmicMedia",
};

/** XMP for an AI image. `composite` for our edits or blends of generated images. */
export function aiXmp(kind: keyof typeof SOURCE = "generated"): string {
  return [
    '<x:xmpmeta xmlns:x="adobe:ns:meta/">',
    '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">',
    '<rdf:Description rdf:about=""',
    ' xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/"',
    ' xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/"',
    ' xmlns:dc="http://purl.org/dc/elements/1.1/"',
    ` Iptc4xmpExt:DigitalSourceType="${SOURCE[kind]}"`,
    ' photoshop:Credit="Made with AI (Higgsfield) for Forever Forward">',
    '<dc:description><rdf:Alt><rdf:li xml:lang="x-default">Illustration made with AI. Not a photo of real people or events.</rdf:li></rdf:Alt></dc:description>',
    "</rdf:Description>",
    "</rdf:RDF>",
    "</x:xmpmeta>",
  ].join("");
}
