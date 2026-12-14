# Surjya Bakery POS — v8 (auto ledger + auto old-due + audit fixes)

## VS Code me chalana
1. Folder kholo > **Live Server** extension > `index.html` pe "Open with Live Server".
2. File double-click se mat kholo (service worker sirf localhost/https pe chalta hai).

## ⚠ Migration — ye order follow karo (ulta karoge toh app lock ho jayegi)

1. **Backup lo.** Purani app me Settings > Backup se JSON download karo.
2. **Firebase Console** (project `billingbuddy-551f9`) > Authentication > Sign-in method > **Email/Password: Enable**.
3. **Naya code chalao** (Live Server / apna hosting) aur kholo **`/setup.html`**.
   - Purana 4-digit admin PIN daalo, Admin ID (default `admin`) aur naya **6-digit PIN** set karo.
   - Ye page Admin ka account banata hai aur Firestore se purane plain-text PIN (admin, manager, staff) hata deta hai.
   - Dhyan: setup tabhi chalega jab rules abhi deploy NA hue hon.
4. **`index.html`** pe naye ID + PIN se login karke dekho sab chal raha hai.
5. **Rules deploy karo:** `firestore.rules` ka poora text Firebase Console > Firestore Database > Rules me paste karke Publish karo.
6. **Staff/Manager logins:** Employees page > gear icon > "1 = Naya login". (Sirf Admin bana sakta hai.)
7. Deploy ke baad `setup.html` hata do (ya rehne do; rules ke baad wo khud band ho jata hai).

## Login kaise kaam karta hai
- Login ID + 6-digit PIN. ID `rahul` ban jata hai `rahul@surjya.app` (Firebase me).
- Roles: **admin** (sab), **manager** (Settings tak, par logins nahi bana sakta), **staff** (Settings/Employees page band).
- PIN bhool gaye: Staff/Manager -> Admin Employees page se naya login banata hai.
  Admin -> agar setup me asli email use kiya tha toh "PIN bhool gaye?" se email reset, nahi toh Firebase Console > Authentication > user > Reset password.
- Naya employee login hatane par uska purana login "inactive" ho jata hai (Firebase Auth user client se delete nahi hota).

## Customer portal (customer_view.html)
- Menu aur order dena chalu hai. Order sirf `Pending`, paid=0 aur limit ke andar ban sakta hai.
- **Balance/ledger check band kar diya** (pehle phone number se koi bhi kisi ka balance dekh sakta tha).
- Order ka price customer ke phone se aata hai — **staff ko accept karte waqt price check karna chahiye.**

## v8: Invoice me naam/phone daalte hi Old Due apne aap
- Customer ka naam ya phone daalte (ya Client Rates se chunte) hi ledger ka balance "Old Due" me bhar jata hai, neeche "Ledger se purana baaki: ₹..." likha aata hai.
- Naam badalne par amount apne aap update/saaf hota hai. Agar aapne khud amount likha hai toh use nahi chhedta.

## v7: Udhaar ab ledger me apne aap
- Invoice / cart / subscription bill ka jo paisa baaki bachta hai woh customer ke ledger me apne aap chadh jata hai (phone se customer dhoondhta hai, phir naam se; naya hai toh khud bana deta hai).
- Formula: ledger change = bikri (total - purana baaki) - mila hua paisa. Isliye ledger balance = purana balance + nayi bikri - paisa mila, aur invoice ke "Balance Due" se hamesha match karta hai.
- Walk-in ya poora paid bill par ledger me kuch nahi likhta. Do customer same naam ke hon aur phone na ho toh andaaza nahi lagata (kuch nahi likhta).
- Invoice me phone daalte hi customer ka purana baaki "Old Due" me apne aap bhar jata hai (agar aapne khud kuch likha ho toh nahi chhedta).
- Portal/subscription order jab "Delivered" karte ho tab ledger me chadhta hai. Bill delete/cancel karne par ledger entry ulti ho jati hai; return (credit note) par baaki kam hota hai toh ledger me jama hota hai.
- Purane bills (v7 se pehle ke) ledger me nahi chadhte. Unka baaki pehle jaise haath se / opening balance me rakho.
- Ledger me aisi entries `auto` hoti hain aur aap unhe ledger page se delete kar sakte ho.
- Setup/rules dobara karne ki zaroorat NAHI: bas purani files ki jagah ye nayi files daal do.

## v6 (line-by-line audit) me mile aur fix hue
- **Dashboard:** "Today's Sales" poori zindagi ki sales jod raha tha -> ab sirf aaj ki (bills + live sale + delivery). "To Collect/To Pay" hamesha ₹0 tha (galat field padhta tha) -> ledger jaisa hisaab. Profit ab cashflow ke "out" kharche se nikalta hai (pehle ek khali collection se). Recent Activity random order me tha aur sab "PAID" dikhata tha -> ab latest pehle, asli PAID/DUE/PENDING.
- **Purana baaki (oldDue) sales me ginti ho raha tha** -> bikri, commission aur monthly P&L me ab bill total minus oldDue.
- **XSS (sabse zaroori):** customer portal se aaya naam/phone staff ko bina escape dikhta tha -> orders, history, invoice, ledger, delivery, employees, records, suppliers sab jagah escape.
- **Subscriptions:** monthly subscription roz order bana deta tha; orders page ke subscription orders me `dateRaw` nahi tha (reports me gayab); double-click par duplicate order. Sab theek, aur Delivered order par stock bhi katta hai.
- **Delivery:** bheja gaya maal stock se nahi katta tha; return me bheje se zyada wapas ho sakta tha (negative sale); double-click par duplicate cashflow. Sab theek.
- **Employees:** live-sale ka commission hamesha 0 aata tha (date format alag) -> theek.
- **Inventory:** Use/Restock purani stock value se overwrite karta tha; duplicate item naam allowed (stock naam se match hota hai) -> ab block; CSV me quote/formula injection.
- **Orders/History:** delivered bill cancel/delete par stock wapas judta hai; return par stock sirf tab judta hai jab bill par kata ho.
- **Backup restore:** Timestamp plain object ban jata tha (sorting toot-ti); purane plain-text PIN wapas aa sakte the; ab theek, aur restore sirf Admin.
- **PDF:** emoji/special symbols PDF me kharab dikhte the -> hataye. WhatsApp number (+91, 0, spaces) ab sahi banta hai.
- **Customer portal:** naam/phone length rules ke hisaab se; saaf error message.

## v5 audit me mile aur fix hue
- **Stock kabhi ghatta nahi tha** (sirf return par badhta tha). Ab invoice, cart, live sale aur delivered order par ghatta hai; bill delete par wapas judta hai.
- **cart.html ka bill number** alag tareeke se banta tha (INV001...) aur latest order portal ka ho toh dobara INV001 ban jata tha. Ab invoice page jaisa hi counter (SB/2026-27/0001).
- **cart.html me due ka sign ulta tha** (baaki paisa negative dikhta tha) aur "Paid = 0" likhne par poora paid ban jata tha. Dono theek.
- Customer page ka cart badge shuru me "0" dikhata tha (CSS me display do baar).
- Chhoti HTML galtiyan: items.html me <style> body me tha, settings ke preview <img> bina src, cart inputs bina type, delivery.html me duplicate width.

## Pehle wale fixes (v3)
Service worker register, IST date bug, HTML escape, item naam me quotes, logout, lockout, local icons.

## Test status (sach)
- Sab pages ka JS syntax check pass, aur nakli Firebase ke saath load test pass (login guard, redirect, public pages).
- **`firestore.rules` ko Firebase Emulator me test NAHI kiya gaya** — publish karne se pehle Console ke "Rules Playground" me 3-4 cheezein check karo (staff settings likh sakta hai? bina login items padh sakta hai? portal order ban raha hai?).
