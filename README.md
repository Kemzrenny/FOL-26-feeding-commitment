# FOL 2026 Feeding Commitment

A one-page form where members, units and branches pledge food items or cash for the Festival of Life 2026 feeding (Glory Centre Community Church, 23–27 Dec 2026). Each submission adds a row to the **FOL 2026 Feeding Commitments** Google Sheet.

## How it fits together

- `index.html` with `assets/`: the static page, deployed on Vercel (no build step).
- `apps-script/Code.gs`: a Google Apps Script web app bound to the sheet. The page POSTs each commitment to it; it writes one row to the `Commitments` tab (status starts as Pending, one column per item).

## Setup

1. Open the FOL 2026 Feeding Commitments sheet, go to **Extensions → Apps Script**, replace the code with `apps-script/Code.gs`, and save.
2. **Deploy → New deployment → Web app**. Execute as **Me**, access **Anyone**. Approve the permissions and copy the URL ending in `/exec`.
3. Paste that URL into `CONFIG.endpoint` near the top of the script in `index.html`, commit and push. Vercel redeploys.

## Changing items or prices

Items live in the `ITEMS` array in `index.html` as `[code, name, unit, quantity needed, unit price, group]`. Each code must match the code in row 3 of the sheet above that item's column. To add an item, add a column in the sheet (code in row 3, price in row 4, goal in row 5, header in row 8), and add the item to `ITEMS` here with the same code. The script picks up new columns by itself.
