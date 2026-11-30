# Short Notes: setup guide (ek baar karna hai, ~15 minute)

Sab kuch free hai. Notes ki PDF GitHub par **kabhi upload nahi karni**, warna koi bhi free download kar lega.
PDF tumhare private Google Drive me rehti hai aur payment/request check karke tum use student ke email par share karte ho.

## Kaise kaam karta hai
Student `notes.html` par notes chunta hai -> price chunta hai (Supporter / Student / "I can't afford this")
-> naam + email -> (free request ho to 6 chhote sawaal) -> UPI se pay karke 12-digit UTR daalta hai
-> sab kuch tumhari private Google Sheet me aa jata hai -> tum check karke PDF email par share kar dete ho.

## Step 1: Google Form banao
1. forms.google.com -> Blank form. Title: `Short Notes Orders`.
2. **10 sawaal banao, sab "Short answer"** (sirf aakhri wala "Paragraph"). Sawaal ka naam kuch bhi rakh sakte ho:
   Order ID, Name, Email, Contact, Item, Plan, Pay, UTR, Income, Details.
3. **Koi bhi sawaal "Required" mat karo** (free request me UTR khali hota hai).
4. Settings: "Collect email addresses" **OFF**, "Limit to 1 response" **OFF**, koi sign-in zaroori nahi hona chahiye.
5. Responses tab -> "Link to Sheets" -> nayi Sheet banao. Is Sheet ka link **kisi ko mat dena**.
6. Responses tab -> teen dot -> "Get email notifications for new responses" ON.

## Step 2: Pre-filled link (yahi sabse zaroori step hai)
1. Form ke upar teen dot -> **Get pre-filled link**.
2. Har sawaal me **exactly ye shabd** likho (chhote letters me): `oid`, `name`, `email`, `contact`, `item`, `plan`, `pay`, `utr`, `income`, `details`
   (pehle sawaal me `oid`, doosre me `name`, ... aakhri me `details`).
3. "Get link" -> "Copy link".
4. `notes-data.js` kholo aur `prefillLink: ""` ke quotes ke andar paste karo.

## Step 3: Prices aur baaki
- `notes-data.js` me `price: { supporter: 49, student: 29 }` apne hisab se badlo.
- UPI id aur naam `support-data.js` se aate hain (abhi: piyush4518@axl). Sahi hai to kuch mat badlo.
- Naya notes add karna ho to `products` me ek aur block copy karo, preview image `notes-preview/` me daalo.

## Step 4: GitHub par upload
Is zip ki saari files apne repo me wahi folder me upload karo (purani files replace ho jayengi). Phir 1-2 minute ruko.
`flutter_app/` badla hai, isliye GitHub apne aap naya APK bana dega (Actions me dekh sakte ho).

## Step 5: Check
1. `notes.html?setup=1` kholo. Har line par **hara tick** hona chahiye.
2. "Send a test request" dabao. Google Sheet me 10-20 second me ek row aani chahiye (plan = TEST). Wo row delete kar do.
3. Ek baar apne phone se khud ek order try karo (apna hi UPI se ₹1 bhi chalega, price temporarily ₹1 karke).

## Step 6: PDF Drive me
1. Dono PDF apne Google Drive me ek private folder me upload karo. **General access: Restricted**.
2. Har order ke liye: PDF -> Share -> student ka email -> **Viewer** -> Send.
3. Download roko to: Share window ka gear icon -> "Viewers and commenters can see the option to download, print, and copy" **untick**.
   (Isse seedha download nahi hota, par screenshot koi bhi le sakta hai. Poori tarah rok nahi sakte.)

## Roz ka kaam (5 minute)
Sheet kholo, naye rows dekho:
- **Paid (plan = supporter/student):** apne UPI app me dekho ki *wahi amount* aur *wahi UTR* aaya hai. Mila to PDF share karo.
  Ek hi UTR do baar aaye to red dikhane ke liye: Sheet me UTR wala column **I** select karo -> Format -> Conditional formatting -> Custom formula `=AND(I2<>"",COUNTIF(I:I,I2)>1)` -> color red.
  (Sheet ke columns: A Timestamp, B Order ID, C Name, D Email, E Contact, F Item, G Plan, H Pay, I UTR, J Income, K Details.)
- **Need (plan = need):** income aur reason padho, apna rule lagao. Suggestion: ₹10,000 se kam = free, ₹10,000-20,000 = free ya ₹10-20, ₹40,000 se upar = student price.
  Pay amount > 0 likha ho aur UTR bhi aaya ho to pehle paise check karo.
- Sheet me ek column "Done" jodo, PDF bhejne ke baad Y likho.
- Is mahine ki free copies khatam ho gayi? `notes-data.js` me `needBased: { open: false ...}` karo. Agle mahine `true`.

## Dhyaan rakhna
- UPI personal account par bahut saare paise aaye to bank kabhi-kabhi check karta hai. Sales badhne par Razorpay / Instamojo jaisa payment link use karna (platform ke fees alag hote hain).
- Students ka data (naam, email, income range) private hai. Sheet share mat karo, kaam hone ke baad purane rows hata do.
- `notes-data.js` me FAQ me likha hai: "PDF nahi mila to hum fix karenge ya refund denge." Ye tumhara wada hai, jo tum nibha sako wahi rakho, warna wo line badal do.
- Password, token ya secret key kabhi GitHub me mat daalna.
