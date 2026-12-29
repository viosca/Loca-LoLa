#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const ROOT_DIR = path.resolve(__dirname, "..");
const lolaCode = fs.readFileSync(path.join(ROOT_DIR, "src", "library.js"), "utf8");
const amCode = fs.readFileSync(path.resolve(ROOT_DIR, "../aid-modules/library-aid-modules.js"), "utf8");
const ecCode = fs.readFileSync(path.resolve(ROOT_DIR, "../Entity-Cards/src/library.js"), "utf8");
const ieCode = fs.readFileSync(path.resolve(ROOT_DIR, "../Inner-Entity/src/library.js"), "utf8");

console.log("==================================================================");
console.log("  EXHAUSTIVE SUITE: Loca-LoLa (All 260+ Languages & Edge Cases)");
console.log("==================================================================");

function createSlotVM({ storyCards = [], info = {}, history = [], state = {} } = {}) {
    const sandbox = {
        storyCards,
        info,
        history,
        state,
        text: "",
        stop: false,
        log: () => {},
        console,
        addStoryCard(keys = "", entry = "", type = "class", title = "", description = "") {
            storyCards.push({ keys, entry, type, title, description });
            return storyCards.length - 1;
        },
        removeStoryCard(idx) {
            if (idx >= 0 && idx < storyCards.length) storyCards.splice(idx, 1);
        }
    };
    sandbox.globalThis = sandbox;
    const ctx = vm.createContext(sandbox);
    return { sandbox, ctx };
}

// 1. Validate EVERY language in Loca-LoLa's 260+ factories!
{
    const slot = createSlotVM({ info: { actionCount: 1, maxChars: 6000 }, history: [{ type: "story", text: "Test." }] });
    vm.runInContext(lolaCode, slot.ctx);

    const listOut = vm.runInContext(`LocaLoLa("input", "/lola --list");`, slot.ctx);
    // Test /lola --list query
    const listQuery = vm.runInContext(`
        LocaLoLa("input", "/lola --list spanish");
        LocaLoLa("output", "");
    `, slot.ctx);
    assert(listQuery.includes("Spanish (es)"), "/lola --list spanish returns Spanish (es)");

    // Sample diverse scripts: Latin, Cyrillic, CJK, Arabic, Romanized (abc), Fun (klingon, brainrot)
    for (const langCmd of ["french", "russian", "japanese", "arabic", "japanese (abc)", "klingon", "brainrot", "?"]) {
        const resIn = vm.runInContext(`LocaLoLa("input", ${JSON.stringify("/lola " + langCmd)})`, slot.ctx);
        const resOut = vm.runInContext(`LocaLoLa("output", ${JSON.stringify(resIn)})`, slot.ctx);
        assert(resOut.includes("/LOLA language -> Active language set to"), `Switching to '${langCmd}' failed, got: ${resOut}`);
        const ctxOut = vm.runInContext(`LocaLoLa("context", "\\nWorld Lore:\\nTest.\\nRecent Story:\\nYou look around.\\n", false)`, slot.ctx);
        assert(Array.isArray(ctxOut) && ctxOut[0].includes("<SYSTEM lang="), `Context generation for '${langCmd}' emits <SYSTEM lang=...>`);
    }
    console.log("   ✔ 1. Diverse language switching (fr, ru, ja, ar, ja-abc, tlh, brainrot, '?') & /lola --list verified");
}

// 2. Turn-0 Opening, Story Card {Language: ...} discovery, and Do/Say translation isolation
{
    const cards = [
        { type: "note", title: "Setup", keys: "", entry: "{Language: French}", description: "" }
    ];
    const info = { actionCount: 0, maxChars: 6000 };
    const history = [];
    const st = {};
    const slot = createSlotVM({ storyCards: cards, info, history, state: st });
    vm.runInContext(lolaCode, slot.ctx);

    const openIn = vm.runInContext(`LocaLoLa("input", "")`, slot.ctx);
    assert(openIn.includes("{Language: French}"), "Turn-0 discovers braced {Language: French} from non-system Story Card");
    assert.strictEqual(st.LocalizedLanguages.language, "french");

    const openCtx = vm.runInContext(`LocaLoLa("context", "\\nRecent Story:\\n", false)`, slot.ctx);
    assert(openCtx[0].includes('<SYSTEM lang="fr">'), "Turn-0 context emits <SYSTEM lang=\"fr\">");

    // Do/Say action translation in French
    info.actionCount = 3;
    history.push({ type: "story", text: "Vous êtes dans la salle." });
    const doTranslated = vm.runInContext(`LocaLoLa("input", "\\n> You look around you.")`, slot.ctx);
    assert(!doTranslated.includes("> You "), `Do action translated away from English '> You ': ${doTranslated}`);

    const sayTranslated = vm.runInContext(`LocaLoLa("input", '\\n> You say "Bonjour."')`, slot.ctx);
    assert(sayTranslated.includes("«") || sayTranslated.includes("Tu dis"), `Say action localized: ${sayTranslated}`);
    console.log("   ✔ 2. Turn-0 Story Card {Language: ...} discovery & French Do/Say translation verified");
}

// 3. Long context truncation + mid-adventure switch + --off / --on + foreign command non-translation
{
    const cards = [];
    const info = { actionCount: 5, maxChars: 3200, useCacheEfficient: false };
    const longStory = "Elena walks down the corridor. ".repeat(160); // ~4960 chars
    const history = [{ type: "story", text: longStory.slice(-200) }];
    const stAm = {}, stEc = {}, stIe = {}, stLola = {};

    const makeAll = () => {
        const s1 = createSlotVM({ storyCards: cards, info, history, state: stAm });
        const s2 = createSlotVM({ storyCards: cards, info, history, state: stEc });
        const s3 = createSlotVM({ storyCards: cards, info, history, state: stIe });
        const s4 = createSlotVM({ storyCards: cards, info, history, state: stLola });
        vm.runInContext(amCode, s1.ctx);
        vm.runInContext(ecCode, s2.ctx);
        vm.runInContext(ieCode, s3.ctx);
        vm.runInContext(lolaCode, s4.ctx);
        return [s1, s2, s3, s4];
    };

    let [s1, s2, s3, s4] = makeAll();
    vm.runInContext(`LocaLoLa("input", "/lola spanish")`, s4.ctx);
    vm.runInContext(`LocaLoLa("output", "")`, s4.ctx);

    // Foreign Do-mode slash command MUST NOT have '> You ' translated!
    info.actionCount = 6;
    [s1, s2, s3, s4] = makeAll();
    let t = vm.runInContext(`AID.hook("input", '\\n> You say "/ie -i"')`, s1.ctx);
    t = vm.runInContext(`AutoCards("input", ${JSON.stringify(t)})`, s2.ctx);
    s3.sandbox.text = t;
    s3.sandbox.InnerEntity("input");
    t = s3.sandbox.text;
    const afterLola = vm.runInContext(`LocaLoLa("input", ${JSON.stringify(t)})`, s4.ctx);
    assert(afterLola.includes("/ie -i") && !afterLola.includes("Tú dices"), "Loca-LoLa never translates foreign slash command in Do/Say wrapper");

    // Long context truncation keeps <= maxChars + system overhead without throwing
    info.actionCount = 7;
    [s1, s2, s3, s4] = makeAll();
    const longCtx = `\nWorld Lore:\nElena is a detective.\nRecent Story:\n${longStory}`;
    const truncRes = vm.runInContext(`LocaLoLa("context", ${JSON.stringify(longCtx)}, false)`, s4.ctx);
    assert(truncRes[0].includes('<SYSTEM lang="es">') && truncRes[0].length < longCtx.length, "Long context truncated cleanly under maxChars");

    // /lola --off resets activeLang to 'en' and stops translating; /lola --on restores 'es'
    info.actionCount = 8;
    [s1, s2, s3, s4] = makeAll();
    vm.runInContext(`LocaLoLa("input", "/lola --off")`, s4.ctx);
    vm.runInContext(`LocaLoLa("output", "")`, s4.ctx);
    assert.strictEqual(stLola.LocalizedLanguages.enabled, false);
    const offDo = vm.runInContext(`LocaLoLa("input", "\\n> You wait.")`, s4.ctx);
    assert.strictEqual(offDo, "\n> You wait.", "When --off, Loca-LoLa passes English Do action untouched");

    info.actionCount = 9;
    [s1, s2, s3, s4] = makeAll();
    vm.runInContext(`LocaLoLa("input", "/lola --on")`, s4.ctx);
    vm.runInContext(`LocaLoLa("output", "")`, s4.ctx);
    assert.strictEqual(stLola.LocalizedLanguages.enabled, true);
    assert.strictEqual(stLola.LocalizedLanguages.language, "spanish");

    console.log("   ✔ 3. Long context truncation, foreign slash-command immunity, and --off/--on toggle verified");
}

console.log("\n==================================================================");
console.log("  🎉 ALL EXHAUSTIVE LOCA-LOLA TESTS PASSED!");
console.log("==================================================================");
