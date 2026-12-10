# All-subjects PYQ cross-sync status

**Not published yet.** Bank updated locally; live DB/publish needs your approval.

## Strategy used
1. Cross-check chapter ↔ year-paper first (Physics, Chemistry, Mathematics; **all years**).
2. Copy the better side only for high-confidence matches.
3. Recover garbled Match-List / OCR junk from the **same exam session** paper peer.
4. For leftovers, OCR local AcadXL chapter page renders and match to paper peers (token + answer verified).
5. Prefer figure-backed paper stems for Match-List when text OCR is weak; light watermark scrub on copied figures → `public/assets-clean/`.

## Results (this pass)
- Large bidirectional sync across all subjects/years (thousands of high-confidence pairs aligned).
- Session/OCR recoveries for many broken Match-List and OCR-junk rows (verified; unsafe fan-outs reverted).
- Example: `physics:alternating-current:q087` now has full List-I/II + clean options from year paper.
- Example: `chemistry:amines:q117` Hinsberg/Hoffmann Match-List restored from paper + page OCR.
- Example: `chemistry:alcohols-phenols-and-ethers:q098` uses paper stem figure + options (answer A).

## Still unresolved (~64 chapter questions)
Listed in `remaining_needs_source.json`. Typical cases:
- Missing session metadata (old years) so paper peer cannot be locked safely
- Both chapter and paper still weak / figure-only OCR insufficient
- Need targeted crop from original PDF page (next step)

These are **not** marked verified.

## Safety
- Wrong merges that failed OCR token checks were reverted.
- Chemistry/Math/Physics only; no silent inventing of math.
- Live site unchanged until you approve DB upsert + publish.
