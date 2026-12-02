# Teacher Website Builder: setup guide (ek baar karna hai, ~20 minute)

Kya hai: `create-site.html` teachers ko apni free website ki ZIP banane deta hai (apna naam, logo, favicon, colors).
Lectures/PDFs unki apni Google Sheet se aate hain. Koi server nahi, koi "Made by" nahi.

## Files
- `create-site.html`, `create-site.css`, `create-site.js`: builder page
- `create-site-config.js`: SIRF yahi file tum edit karte ho (Sheet copy link, verification form, access codes)
- `site-template/`: teacher ki website ka template (isme se wizard files uthata hai)
- `teacher-sheet-template.xlsx`: teachers ki Sheet ka template (Google Sheets me import karo)

## Access code (optional)
`ACCESS_HASHES: []` = builder sabke liye khula. Sirf approved teachers chahiye to:
1. `create-site.html#admin` kholo, koi code likho (jaise `sharma-4821`), neeche jo hash aaye wo copy karo.
2. `ACCESS_HASHES: ["hash"]` me paste karo (har teacher ke liye alag code, comma se alag).
3. Teacher ko wahi code do (hash nahi) jab uska verification form approve ho.
Note: ye code check browser me hota hai, isliye ye "soft" gate hai (technical banda JS badal sakta hai).
Asli suraksha ye hai ki website teacher ke apne account par hosted hoti hai, tumhare nahi.

## Template badalna
`site-template/` ki files badlo, GitHub par upload karo. Naye teachers ko nayi version milegi. Purani sites par asar nahi padta.
Security ke liye `index.html` ka CSP aur `_headers` mat kamzor karo.
