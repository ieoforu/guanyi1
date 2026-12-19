// Authorship of a reading is separate from the documents cited by its facts.
// Retain the existing explicit framework marker for earlier in-memory rows.
export function isZiweiProductOrganization(finding){
 return finding?.coverageKind==='product-organization'||finding?.condition?.framework==='guanyi-source-separated';
}
