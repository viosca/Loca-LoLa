# Loca-LoLa — Modular Localized Languages (CSCP + Optimized Context)

![Loca-LoLa Hero Banner](assets/hero-banner-titled.jpg)

Originally created as **Localized Languages (LoLa) v1.0.2** by **LewdLeah** ❤️  
Modularized for the Entity Ecosystem (`AID-Modules` / `Entity-Cards` / `Inner-Entity`) by **Randy Viosca (@Random_Variable)**

---

## What Loca-LoLa Adds
* **CSCP v1.2 & Waterfall Citizenship:** Registers as `"loca-lola"` (`provides: ["localization"]`) via `loadCSCP()`, honors `cscp.isForeignCommand()` (never translates `/ec`, `/ie`, or `/aid-modules` commands), and yields context rewriting during foreign structured LLM tasks (`EC` card generation / `IE` thought turns).
* **Optimized Context Support (`info.useCacheEfficient === true`):** Automatically routes `<SYSTEM lang="...">`, directives, and reminders through a dynamically keyed `SysConfig` card (`Loca-LoLa OC Directive — do not edit`) when AI Dungeon discards `onModelContext` return values, and deactivates it cleanly when Optimized Context is off or a foreign task is active.
* **`/lola` CLI + `AIDStdio` (`FD 0-4` Redirections):** Use `/lola <language|iso|?>`, `/lola --list [query]`, `/lola --packs`, `/lola --on|--off`, `/lola -i`, `/lola -v`, `/lola -h` (with `>-toast`, `0>null`, etc.) alongside legacy `{Language: <language>}` syntax.
* **Auto-Seeded Tier-1 Grouped `SysDict` Packs (`priority: 15`) & Custom Conlangs:** On turn 1 (idempotently via `onInput`/`onContext`), `Loca-LoLa` seeds 5 regional `type: "SysDict"` cards (`keys: ""`) covering Romance, Germanic, Slavic, CJK, and South/SE Asian groups—including per-section `[lang]` rules and gameplay `ec.ui`/`ie.ui`/`am.ui` toast translations. Rename any card with `[OFF]` to disable it, run `/lola --packs` to restore missing cards, or create custom `SysDict` cards with `priority: 20+` to override them. Scenario creators can also register fictional languages via a `lola.language` section (`name`, `code`, `directives`, `reminder`), which emits `> Language Code: <code>` on `Loca-LoLa [ON]`.
* **`AIDDict` Locale Broadcasting:** Broadcasts the active ISO 639-1 (or custom `x-*`) code via CSCP (`spec.lang`) and `Loca-LoLa [ON]` (`SysConfig`) so `Entity-Cards` and `Inner-Entity` automatically activate matching `[lang]` sections inside `type: "SysDict"` Story Cards (self-healing back to `en` if paused or removed).

> 🧭 **How Everything Plays Together:** See the [Entity Ecosystem Guide](https://github.com/viosca/aid-modules/blob/main/docs/ENTITY_ECOSYSTEM_GUIDE.md) for the full 4-slot waterfall, CSCP arbitration, Optimized Context coordination, and `SysDict` priority tiers.

### Installing from the AI Dungeon Script Manager (Recommended)
Once `Loca-LoLa` is published as a loadable script on AI Dungeon, you can attach it directly to any **Adventure** or **Scenario** without copying code:
1. Open your Adventure or Scenario settings and go to **Gameplay → Scripts** (or the **Script Manager / Script Loader** menu).
2. Add **Loca-LoLa** (search for `Loca-LoLa` or paste its script link/ID) and make sure it is toggled **ON**.
3. **Set Run Order (Top → Bottom):** Place **`Loca-LoLa` last**, below `AID-Modules`, `Entity-Cards`, `Inner-Entity`, and any compatible third-party scripts:
   `AID-Modules` (Slot 1) → `Entity-Cards` / `Inner-Entity` / third-party scripts *(either order)* → `Loca-LoLa` **(Last)**

   > **Third-Party Script Compatibility:** The Entity Ecosystem is compatible with other waterfall-friendly scripts—such as `@a_yapper`'s **BONDS** and **Neme.sys**—as long as they run **above `Loca-LoLa`** in the middle slots (so they see canonical English context headers before `Loca-LoLa` localizes the prompt).

*(Optional: Add any `type: "SysDict"` locale or genre Story Cards from [`aid-stdio/examples/dict-packs/`](https://github.com/viosca/aid-stdio/tree/main/examples/dict-packs) to localize `EC` & `IE` word lists automatically.)*

<details>
<summary>Manual Installation (Copy-Paste into Scenario Script Editor Tabs)</summary>

If you are installing `Loca-LoLa` directly into a scenario's script tabs instead of using the Script Manager:
1. Paste [`src/library.js`](src/library.js) as your entire **Library** tab.
2. Paste [`src/input.js`](src/input.js) into **Input**.
3. Paste [`src/context.js`](src/context.js) into **Context**.
4. Paste [`src/output.js`](src/output.js) into **Output**.

</details>

---

## Original Overview (LewdLeah)
Localized Languages (LoLa) is a context overhaul script for playing AI Dungeon in your language of choice. It’s free and open-source for anyone to use however they see fit. Creators are welcome to use LoLa for multilingual accessibility in their published scenarios. Fully compliant with international standard ISO 639-1 and more~ ❤️
## Supported Languages
<details>
<summary>Expand to view the full list of supported languages! 🌐</summary>
  
1. English
2. Abkhazian / аҧсуа / Apsua / აფსუა / Abkhaz
3. Abkhazian (abc)
4. Afar / Qafar Af
5. Afrikaans
6. Akan / ákán
7. Akan (abc)
8. Albanian / Shqip
9. Amharic / አማርኛ / Amarəñña
10. Amharic (abc)
11. Arabic / اَلْعَرَبِيَّةُ / Al-ʿarabiyyah
12. Arabic (abc)
13. Aragonese / Aragonés
14. Armenian / հայերեն / Hayeren
15. Armenian (abc)
16. Asmr / Whisper / Asmr Whisper Script
17. Assamese / অসমীয়া / ôxômiya / Asamiya
18. Assamese (abc)
19. Avaric / авар мацӏ / اوار ماض / Avar Maz / Avar
20. Avaric (abc)
21. Avestan / Upastawakaēna
22. Aymara / Aymaran
23. Azerbaijani / Azərbaycan Dili / آذربایجان دیلی / азәрбајҹан дили / Azeri
24. Azerbaijani (abc)
25. Bambara / ߓߡߊߣߊ߲ߞߊ߲ / بَمَنَنكَن / Bamanankan / Bamana
26. Bashkir / башҡорт теле / Başqort Tele / Bashkort
27. Bashkir (abc)
28. Basque / Euskara / Euskera
29. Belarusian / беларуская мова / Biełaruskaja Mova
30. Belarusian (abc)
31. Bengali / বাংলা / Bāŋlā / Bangla
32. Bengali (abc)
33. Bislama
34. Bosnian / босански / Bosanski / Bosniak
35. Bosnian (abc)
36. Brainrot
37. Brazilian / Português Brasileiro / Brazilian Portuguese
38. Breton / Brezhoneg
39. Bulgarian / български / Bulgarski
40. Bulgarian (abc)
41. Burmese / မြန်မာစာ / Mrãmācā / Myanmar
42. Burmese (abc)
43. Catalan / Valencian / Català / Valencià
44. Central Khmer / ខេមរភាសា / Khémôrôphéasa / Khmer / Cambodian
45. Central Khmer (abc)
46. Chamorro / Finu' Chamoru
47. Chechen / нохчийн мотт / Noxçiyn Mott / Chechnyan / Chechnian
48. Chechen (abc)
49. Chichewa / Chewa / Nyanja / Chinyanja
50. Chinese / Simplified Chinese / Mandarin / 简化字 / Jiǎnhuàzì / 简体字 / Jiǎntǐzì / Pinyin
51. Chinese (abc)
52. Church Slavic / Old Slavic / славе́нскїй ѧ҆зы́къ
53. Church Slavic (abc)
54. Chuvash / чӑвашла / çăvaşla
55. Chuvash (abc)
56. Cornish / Kernowek
57. Corporate / Business Speak / Corporate Jargon
58. Corsican / Corsu
59. Cree / ᓀᐦᐃᔭᐁᐧᐃᐧᐣ / Nehiyawewin
60. Cree (abc)
61. Croatian / Hrvatski / Crovatian
62. Czech / čeština / Czechian
63. Danish / Dansk
64. Divehi / Dhivehi / Maldivian / ދިވެހި
65. Dutch / Flemish / Nederlands
66. Dzongkha / རྫོང་ཁ་ / Bhutanese
67. Dzongkha (abc)
68. Esperanto
69. Estonian / Eesti Keel
70. Ewe / èʋegbe
71. Faroese / Føroyskt / Faeroese
72. Fijian / Na Vosa Vakaviti
73. Finnish / Suomi
74. French / Français
75. Fulah / ࢻُلْࢻُلْدٜ / 𞤬𞤵𞤤𞤬𞤵𞤤𞤣𞤫 / Fulfulde / ݒُلَارْ / 𞤨𞤵𞤤𞤢𞥄𞤪 / Pulaar / Fula / Fulani
76. Gaelic / Scottish Gaelic / Gàidhlig / Scots Gaelic
77. Galician / Galego
78. Ganda / Luganda
79. Georgian / ქართული / Kharthuli
80. Georgian (abc)
81. German / Deutsch
82. Greek / νέα ελληνικά / Néa Ellêniká
83. Greek (abc)
84. Guarani / Avañe'ẽ / Guaraní
85. Gujarati / ગુજરાતી / Gujarātī
86. Gujarati (abc)
87. Haitian Creole / Haitian / Kreyòl Ayisyen
88. Hausa / هَرْشٜن هَوْس / Halshen Hausa / Hausan
89. Hebrew / עברית / Ivrit
90. Hebrew (abc)
91. Herero / Otjiherero
92. Hindi / हिन्दी / Hindī
93. Hindi (abc)
94. Hiri Motu / Police Motu / Pidgin Motu
95. Hungarian / Magyar Nyelv / Magyar
96. Icelandic / íslenska
97. Ido
98. Igbo / ásụ̀sụ́ ìgbò
99. Indonesian / Bahasa Indonesia
100. Interlingua
101. Interlingue / Occidental
102. Inuktitut / ᐃᓄᒃᑎᑐᑦ
103. Inupiaq / Iñupiaq / Inupiat / Inupiatun
104. Irish / Gaeilge / Irish Gaelic
105. Italian / Italiano
106. Japanese / 日本語 / Nihongo
107. Japanese (abc)
108. Javanese / ꦧꦱꦗꦮ / Basa Jawa
109. Kalaallisut / Greenlandic
110. Kannada / ಕನ್ನಡ / Kannađa / Kannadan / Canarese
111. Kannada (abc)
112. Kanuri / كَنُرِيِه / Kànùrí
113. Kashmiri / कॉशुर / كأشُر / Kosher / Koshur
114. Kashmiri (abc)
115. Kazakh / қазақша / Qazaqşa / قازاقشا / Qazaq
116. Kazakh (abc)
117. Kikuyu / Gikuyu / Gĩgĩkũyũ
118. Kinyarwanda / Ikinyarwanda / Rwandan / Rwanda
119. Klingon / Tlhingan
120. Komi / коми кыв / Zyran / Zyrian / Komi-Zyryan
121. Komi (abc)
122. Kongo / Kikongo
123. Korean / 한국어 / Hangugeo / 조선말 / Chosŏnmal
124. Korean (abc)
125. Kuanyama / Oshikwanyama / Cuanhama / Kwanyama
126. Kurdish / کوردی / Kurdî
127. Kurdish (abc)
128. Kyrgyz / Kirghiz / кыргыз / قىرعىز
129. Kyrgyz (abc)
130. Lao / ພາສາລາວ / Phasa Lao / Laotian
131. Lao (abc)
132. Latin / Latinum
133. Latvian / Latviski / Lettish
134. Leetspeak / Eleet / Hacker Speak / L33t
135. Legalese / Lawyer / Legal Language
136. Limburgish / Limburgan / Limburger / Lèmburgs
137. Lingala / Lingála / Ngala
138. Lingua-Technis / Cant Mechanicus / Techna-Lingua / Binharic
139. Lithuanian / Lietuvių
140. Luba-Katanga / Kiluba / Luba-Shaba
141. Luxembourgish / Letzeburgesch / Lëtzebuergesch / Luxembourgian
142. Macedonian / македонски / Makedonski
143. Macedonian (abc)
144. Malagasy / مَلَغَسِ
145. Malay / بهاس ملايو / Bahasa Melayu
146. Malayalam / മലയാളം / Malayāļã
147. Malayalam (abc)
148. Maltese / Malti
149. Manx / Gaelg / Gailck / Manx Gaelic
150. Maori / Reo Māori
151. Marathi / मराठी / Marāṭhī / Maharashtran
152. Marathi (abc)
153. Marshallese / Kajin M̧ajeļ / Ebon
154. Mongolian / монгол хэл / Mongol Xel / Mongol
155. Mongolian (abc)
156. Nauru / Dorerin Naoe / Nauruan
157. Navajo / Navaho / Diné Bizaad / Naabeehó Bizaad
158. Navi / Lì'fya Lena'vi / Na'vi
159. Ndonga / Oshindonga
160. Nepali / नेपाली भाषा / Nepālī Bhāśā / Nepalese / Gorkhali
161. Nepali (abc)
162. North Ndebele / Sasenyakatho / Mthwakazi Ndebele
163. Northern Sami / Davvisámegiella
164. Norwegian / Norsk
165. Norwegian Bokmal / Bokmål / Norsk Bokmål
166. Norwegian Nynorsk / Nynorsk / Norsk Nynorsk
167. Occitan / Provençal / Provential / Provencal
168. Ojibwe / ᐊᓂᔑᓈᐯᒧᐎᓐ / Anishinaabemowin / Ojibway / Otchipwe / Ojibwemowin
169. Old English / ænglisc / Shakespearean English / Anglo-Saxon
170. Oriya / ଓଡ଼ିଆ / Odia / Odian / Odishan / Orissan
171. Oriya (abc)
172. Orkish / Mek Jargon
173. Oromo / Afaan Oromoo / Oromoo
174. Ossetian / Ossetic / ирон ӕвзаг / Iron ævzag / Ossete
175. Ossetian (abc)
176. Pali / Pāli / Pali-Magadhi
177. Panjabi / Punjabi / ਪੰਜਾਬੀ / پنجابی / Pãjābī
178. Panjabi (abc)
179. Persian / فارسی / Fārsiy / Farsi
180. Persian (abc)
181. Pig Latin / Igpay Atinlay
182. Pirate / Sea Shanty
183. Polish / Polski / Język Polski / Polszczyzna
184. Portuguese / Português / Português Europeu / European Portuguese
185. Purple Prose / First Year English Major / Pretentious
186. Pushto / Pashto / پښتو / Pax̌tow
187. Pushto (abc)
188. Quechua / Runa Simi / Kichwa Simi / Nuna Shimi / Quechuan
189. Rhyme / Poem / Rhyme Scheme / Poetry
190. Romanian / Moldavian / Română / ромынэ / Moldovan
191. Romansh / Rumantsch / Rumàntsch / Romauntsch / Romontsch / Romansch
192. Rundi / Ikirundi / Kirundi
193. Russian / русский язык / Russkiĭ âzyk
194. Russian (abc)
195. Samoan / Gagana Sāmoa
196. Sango / Yângâ Tî Sängö / Sangoic
197. Sanskrit / संस्कृतम् / Saṃskṛtam
198. Sanskrit (abc)
199. Sardinian / Sardu / Sard
200. Serbian / српски / Srpski
201. Serbian (abc)
202. Shona / Chishona
203. Sichuan Yi / Nuosu / ꆈꌠꉙ / Nuosuhxop / Northern Yi / Liangshan Yi / Nosu
204. Sichuan Yi (abc)
205. Sindhi / سنڌي / सिन्धी / Sindhī
206. Sindhi (abc)
207. Sinhalese / Sinhala / සිංහල / Siṁhala
208. Sinhalese (abc)
209. Slovak / Slovenčina / Slovakian
210. Slovenian / Slovenščina / Slovene
211. Somali / Soomaali / 𐒈𐒝𐒑𐒛𐒐𐒘 / سٝومالِ / Somalian
212. South Ndebele / Isindebele / Sakwandzundza
213. Southern Sotho / Sesotho / Sotho
214. Spanish / Castilian / Español / Castellano
215. Sundanese / Basa Sunda / بَاسَا سُوْندَا
216. Swahili / Kiswahili / كِسوَحِيلِ
217. Swati / Siswati / Swazi
218. Swedish / Svenska
219. Tagalog / Wikang Tagalog
220. Tahitian / Reo Tahiti
221. Tajik / тоҷикӣ / Tojikī / Tajiki
222. Tajik (abc)
223. Tamil / தமிழ் / Tamiḻ / Thamizh
224. Tamil (abc)
225. Tatar / татар теле / Tatar Tele / تاتار تئلئ
226. Tatar (abc)
227. Telugu / తెలుగు
228. Telugu (abc)
229. Thai / ภาษาไทย / Phasa Thai / Siamese / Central Thai
230. Thai (abc)
231. Tibetan / བོད་སྐད་ / Bodskad / ལྷ་སའི་སྐད་ / Lhas'iskad / Standard Tibetan / Lhasa Tibetan
232. Tibetan (abc)
233. Tigrinya / ትግርኛ / Təgrəñña / Tigrigna
234. Tigrinya (abc)
235. Tonga / Lea Faka-Tonga / Tongan / Tonga Islands
236. Traditional Chinese / 正體字 / 正体字 / Zhèngtǐzì / 繁體字 / Fántǐzì / 繁体字
237. Traditional Chinese (abc)
238. Tsonga / Xitsonga
239. Tswana / Setswana / Sechuana
240. Turkish / Türkçe / Türk Dili / Türkiye Türkçesi
241. Turkmen / Türkmençe / түркменче / تۆرکمنچه
242. Twi
243. Uighur / ئۇيغۇر تىلى / Uyghur / уйғур тили / Uyƣur Tili
244. Uighur (abc)
245. Ukrainian / українська / Ukraїnska
246. Ukrainian (abc)
247. Urdu / اُردُو / Urduw
248. Urdu (abc)
249. Uzbek / ózbekça / ўзбекча / ئوزبېچه
250. Valley Girl
251. Venda / Tshivenḓa / Tshivenda
252. Vietnamese / Tiếng Việt
253. Volapuk / Volapük
254. Walloon / Walon
255. Welsh / Cymraeg
256. Western Frisian / Frysk / Frisian / Fries
257. Wolof / وࣷلࣷفْ
258. Xhosa / Isixhosa / Xosa
259. Yiddish / ייִדיש / Yidiš / Judeo-German
260. Yiddish (abc)
261. Yoruba / èdè Yorùbá
262. Zhuang / Chuang / 話僮 / Vahcuengh
263. Zulu / Isizulu
</details>

## Gameplay Suggestions
- Dear Creators, please add `{Language: ${Select your (real) language or leave empty:}}` to your scenario Opening!
- Adventure quality varies between different AI models, so try multiple
- Quality also varies between different languages, especially rare ones
- Use a response length of 200 tokens for the best results
- Romanized language variants "(abc)" are not necessarily more coherent
- Try to remain consistent by using only your selected language
- Writing a custom opening in your language is helpful, though optional
- The "Retry" button is your friend, especially near the beginning of new adventures
- Muse, Dynamic Small, and Wayfarer Small (in that order) may struggle with non-English
- Among the free models, Madness is (seemingly) the best for multilingual writing
## Permission
LoLa is both free and open-source for anyone to use within their own scenarios or scripts, even including published works. You have my full permission to use, copy, or modify LoLa. Please enjoy! ❤️
## Scenario Script Installation Guide

### Recommended: Install via AI Dungeon Script Manager
1. Open your **Scenario** or **Adventure** on [AI Dungeon](https://aidungeon.com/) and go to **Gameplay → Scripts** (Script Manager / Script Loader).
2. Add **Loca-LoLa** and ensure it is toggled **ON**.
3. Place **`Loca-LoLa` last** in the run order (after `AID-Modules`, `Entity-Cards`, `Inner-Entity`, and any compatible third-party scripts such as `BONDS` or `Neme.sys`).
4. **Players:** Switch languages anytime in-game with `/lola <language>` (e.g., `/lola español`, `/lola ?`) or `{Language: <language>}`.
5. **Scenario Creators (the "Step 21" Tip):** Add `{Language: ${Select your (real) language or leave empty:}}` anywhere in your Scenario's **Opening** plot component so players get a built-in language prompt on adventure start (defaults to English if left blank).

<details>
<summary>Manual Copy-Paste Installation (Optional — Scenario Script Editor Tabs)</summary>

If you prefer embedding `Loca-LoLa` directly into a Scenario's script tabs instead of using the Script Manager:
1. Use the [AI Dungeon website](https://aidungeon.com/) on PC (or view as desktop if mobile-only)
2. [Create a new scenario](https://help.aidungeon.com/faq/what-are-scenarios) or edit one of your existing scenarios
3. Open the `DETAILS` tab at the top while editing your scenario
4. Scroll down to `Scripting` and toggle ON → `Scripts Enabled`
5. Select `EDIT SCRIPTS`
6. Copy [`src/input.js`](src/input.js) into the **`Input`** tab:
```javascript
const modifier = (text) => {
  text = LocaLoLa("input", text);
  return { text };
};
modifier(text);
```
7. Copy [`src/context.js`](src/context.js) into the **`Context`** tab:
```javascript
const modifier = (text) => {
  [text, stop] = LocaLoLa("context", text, typeof stop !== "undefined" ? stop : false);
  return { text, stop };
};
modifier(text);
```
8. Copy [`src/output.js`](src/output.js) into the **`Output`** tab:
```javascript
const modifier = (text) => {
  text = LocaLoLa("output", text);
  return { text };
};
modifier(text);
```
9. Copy the full contents of [`src/library.js`](src/library.js) into the **`Library`** tab and click **SAVE**.

</details>

<details>
<summary>Expand to learn why the Opening `{Language: ...}` placeholder ("Step 21") matters so much ℹ️</summary>
​

TL;DR - It's about effective communication, a seamless user experience, and good alignment between player expectations and actual scenario gameplay.

LoLa _relies_ on step 21 (or step 20) in order to correctly identify the requested language. If your scenario lacks this placeholder, then the script simply defaults to English every time, because it can't read the player's mind. Think of the {Language: ...} thingy like a command; it's how the script detects which language to engage, behind the scenes. Therefore, I _strongly_ recommend including `{Language: ${Select your (real) language or leave empty:}}` anywhere within your scenario's Opening plot component. At the top, bottom, or anywhere in-between. Your choice.

Players of published works aren't going to understand this on their own, so it's extremely helpful for Creators to follow this step. And, if there's one thing I've learned from AI Dungeon players, it's that virtually no one reads the description. And that may be especially true for the players we're trying to help the most here.

Anyway, including this placeholder _dramatically_ simplifies usage and prevents confusion. As a Creator myself, I strongly believe a seamless user experience is the _most important characteristic_ of highly successful AI Dungeon scenarios. That's my personal opinion.

Genuinely...and I mean this with kindness: __Assume players know nothing.__ So make things easy for them. Think of it as yet another dimension to accessibility. Simplicity and straightforwardness are key, because above all else, AI Dungeon players expect things to work on their own.

Thanks for listening, sorry about the excessive wall of text. 😅
</details>

## Useful Links

### Loca-LoLa (This Modular Fork — Issues & Support)
> Please direct any bug reports, CSCP/Optimized Context issues, or questions about **Loca-LoLa** here rather than to LewdLeah:
- **GitHub Repository & Issues:** [viosca/Loca-LoLa](https://github.com/viosca/Loca-LoLa)
- **Maintainer:** Randy Viosca ([@Random_Variable](https://play.aidungeon.com/profile/Random_Variable))
- **Related Ecosystem:** [AID-Modules](https://github.com/viosca/aid-modules) · [Entity-Cards](https://github.com/viosca/Entity-Cards) · [Inner-Entity](https://github.com/viosca/Inner-Entity)

### Original Creator & Gratitude (LewdLeah)
> Huge thanks and full credit to **LewdLeah** for creating **Localized Languages (LoLa)**, its 260+ language packs, and making it open-source for the AI Dungeon community! ❤️
- **Original LoLa Repository:** [LewdLeah/Localized-Languages](https://github.com/LewdLeah/Localized-Languages)
- **Original Demo Scenario:** [Localized Languages](https://play.aidungeon.com/scenario/AX2nXYIPzcKd/localized-languages)
- **LewdLeah's AI Dungeon Profile:** [LewdLeah](https://play.aidungeon.com/profile/LewdLeah)
- **Original LoLa Discussion Thread:** [Localized Languages - discussion](https://discord.com/channels/903327676884979802/1406127682365816852) ([AI Dungeon Discord invite](https://discord.gg/MXNqpSbuZT))
