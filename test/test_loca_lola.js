#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

function createAidSlotVM({ storyCards = [], info = {}, history = [], state = {}, log = () => {} } = {}) {
    const sandbox = {
        storyCards,
        info,
        history,
        state,
        text: "",
        stop: false,
        log,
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

const ROOT_DIR = path.resolve(__dirname, "..");
const LOLA_LIB_PATH = path.join(ROOT_DIR, "src", "library.js");
const AM_LIB_PATH = path.resolve(ROOT_DIR, "../aid-modules/library-aid-modules.js");
const EC_LIB_PATH = path.resolve(ROOT_DIR, "../Entity-Cards/src/library.js");
const IE_LIB_PATH = path.resolve(ROOT_DIR, "../Inner-Entity/src/library.js");

const lolaCode = fs.readFileSync(LOLA_LIB_PATH, "utf8");
const amCode = fs.readFileSync(AM_LIB_PATH, "utf8");
const ecCode = fs.readFileSync(EC_LIB_PATH, "utf8");
const ieCode = fs.readFileSync(IE_LIB_PATH, "utf8");

console.log("==================================================================");
console.log("  TEST SUITE: Loca-LoLa (CSCP v1.2, OC Card, & 4-Slot Waterfall)");
console.log("==================================================================");

const createSlotVM = (storyCards, info, history, state = {}) =>
    createAidSlotVM({ storyCards, info, history, state, log: () => {} });

function runWaterfall(slots, phase, text, stop = false) {
    let curText = text;
    let curStop = stop;
    for (const s of slots) {
        if (s.kind === "am") {
            if (phase === "context") {
                const res = vm.runInContext(`AID.hook("context", ${JSON.stringify(curText)}, ${Boolean(curStop)})`, s.ctx);
                curText = res[0];
                curStop = res[1];
            } else {
                curText = vm.runInContext(`AID.hook(${JSON.stringify(phase)}, ${JSON.stringify(curText)})`, s.ctx);
            }
        } else if (s.kind === "ec") {
            if (phase === "context") {
                const res = vm.runInContext(`AutoCards("context", ${JSON.stringify(curText)}, ${Boolean(curStop)})`, s.ctx);
                curText = res[0];
                curStop = res[1];
            } else {
                curText = vm.runInContext(`AutoCards(${JSON.stringify(phase)}, ${JSON.stringify(curText)})`, s.ctx);
            }
        } else if (s.kind === "ie") {
            s.sandbox.text = curText;
            s.sandbox.stop = curStop;
            s.sandbox.InnerEntity(phase);
            curText = s.sandbox.text;
            curStop = s.sandbox.stop;
        } else if (s.kind === "lola") {
            if (phase === "context") {
                const res = vm.runInContext(`LocaLoLa("context", ${JSON.stringify(curText)}, ${Boolean(curStop)})`, s.ctx);
                curText = res[0];
                curStop = res[1];
            } else {
                curText = vm.runInContext(`LocaLoLa(${JSON.stringify(phase)}, ${JSON.stringify(curText)})`, s.ctx);
            }
        }
    }
    return { text: curText, stop: curStop };
}

// ----------------------------------------------------------------------------
// 1. Standalone Loca-LoLa: No SysDict 'lang: *' false hijack + Legacy Context Signature
// ----------------------------------------------------------------------------
{
    const cards = [
        {
            type: "SysDict",
            title: "Dict Pack: genre-fantasy [ON]",
            keys: "",
            entry: "id: genre-fantasy\nlang: *\npriority: 50",
            description: "common.venues:\n  + guildhall"
        },
        {
            type: "character",
            title: "Elven Ranger",
            keys: "ranger",
            entry: "Languages: Common, Elvish, Sylvan.",
            description: ""
        }
    ];
    const info = { actionCount: 0, maxChars: 4000, useCacheEfficient: false };
    const history = [];
    const slot = createSlotVM(cards, info, history, {});
    vm.runInContext(lolaCode, slot.ctx);

    const outIn = vm.runInContext(`LocaLoLa("input", "You step into the forest.")`, slot.ctx);
    assert(!outIn.includes("{Language:"), "Turn-0 card scan must NOT false-match SysDict 'lang: *' or unbraced 'Languages: Common'");
    assert.strictEqual(slot.sandbox.state.LocalizedLanguages.language, "english");

    // Legacy 2-arg LocalizedLanguages("context", text) returns string
    const legacyCtx = vm.runInContext(`LocalizedLanguages("context", "Recent Story:\\nYou step into the forest.")`, slot.ctx);
    assert.strictEqual(typeof legacyCtx, "string", "Legacy 2-arg LocalizedLanguages('context', text) must return a string");
    console.log("   ✔ 1. SysDict 'lang: *' & unbraced 'Languages:' immunity + legacy 2-arg signature verified");
}

// ----------------------------------------------------------------------------
// 2. 4-Slot Waterfall (AM -> EC -> IE -> Loca-LoLa): /lola CLI, Locale Broadcast, SysDict 'es' Pack
// ----------------------------------------------------------------------------
{
    const cards = [
        {
            type: "SysDict",
            title: "Dict Pack: locale-es [ON]",
            keys: "",
            entry: "id: locale-es\nlang: es\npriority: 20",
            description: [
                "ec.banned_entities:",
                "  + lunes",
                "ie.filler_inputs:",
                "  + vale",
                "ie.scene_depart_verbs:",
                "  + se marcha"
            ].join("\n")
        },
        {
            type: "SysDict",
            title: "Dict Pack: locale-de [ON]",
            keys: "",
            entry: "id: locale-de\nlang: de\npriority: 20",
            description: "ec.banned_entities:\n  + montag"
        }
    ];
    const sharedInfo = { actionCount: 1, maxChars: 6000, useCacheEfficient: false };
    const sharedHistory = [{ type: "story", text: "Elena te mira en silencio." }];

    const stAm = {}, stEc = {}, stIe = {}, stLola = {};
    const makeSlots = () => {
        const s1 = { kind: "am", ...createSlotVM(cards, sharedInfo, sharedHistory, stAm) };
        const s2 = { kind: "ec", ...createSlotVM(cards, sharedInfo, sharedHistory, stEc) };
        const s3 = { kind: "ie", ...createSlotVM(cards, sharedInfo, sharedHistory, stIe) };
        const s4 = { kind: "lola", ...createSlotVM(cards, sharedInfo, sharedHistory, stLola) };
        vm.runInContext(amCode, s1.ctx);
        vm.runInContext(ecCode, s2.ctx);
        vm.runInContext(ieCode, s3.ctx);
        vm.runInContext(lolaCode, s4.ctx);
        return [s1, s2, s3, s4];
    };

    // Switch language via /lola español >-toast (FD redirection + endonym resolution!)
    let slots = makeSlots();
    let rIn = runWaterfall(slots, "input", "/lola español >-toast");
    assert.strictEqual(rIn.text, "\u200B", "/lola español >-toast suppresses input echo via FD 0>null");
    let rOut = runWaterfall(slots, "output", "");
    assert(String(slots[3].sandbox.state.message || "").includes("Spanish (es)"), "Toast receives '/LOLA language -> Active language set to Spanish (es)'");

    // Next turn: verify CSCP broadcasts lang='es' to EC and IE!
    sharedInfo.actionCount = 2;
    slots = makeSlots();
    const rCtx = runWaterfall(slots, "context", "\nWorld Lore:\nElena is a mage.\nRecent Story:\nElena te mira en silencio.\n", false);
    assert(rCtx.text.includes('<SYSTEM lang="es">'), "Standard context injects <SYSTEM lang=\"es\">");

    // Verify EC sees lang='es' (bans 'Lunes' from locale-es, does NOT ban 'Montag' from locale-de!)
    sharedInfo.actionCount = 3;
    slots = makeSlots();
    runWaterfall(slots, "context", "\nRecent Story:\nElena te mira en silencio.\n", false);
    const ecLang = vm.runInContext(`AIDDict.getActiveLang()`, slots[1].ctx);
    assert.strictEqual(ecLang, "es", "EC VM automatically resolves activeLang === 'es' from Loca-LoLa CSCP broadcast");
    assert.strictEqual(vm.runInContext(`AIDDict.has("ec.banned_entities", "lunes", { includeEn: true })`, slots[1].ctx), true, "EC activates Spanish 'lunes' ban");
    assert.strictEqual(vm.runInContext(`AIDDict.has("ec.banned_entities", "montag", { includeEn: true })`, slots[1].ctx), false, "EC excludes German 'montag' ban while in Spanish");
    assert.strictEqual(vm.runInContext(`AIDDict.has("common.abbreviations", "Dr", { lowercase: false, includeEn: true })`, slots[1].ctx), true, "EC retains English baseline abbreviations via includeEn");

    // Verify peer command (/ec -i) is NEVER translated or hijacked by Loca-LoLa!
    sharedInfo.actionCount = 4;
    slots = makeSlots();
    let ecCmd = runWaterfall(slots, "input", '\n> You say "/ec -i"');
    ecCmd = runWaterfall(slots, "output", "");
    assert(ecCmd.text.includes("ENTITY CARDS DIAGNOSTICS"), "/ec -i succeeds cleanly in Spanish adventure without LoLa translating command");
    assert(ecCmd.text.includes("lang=es"), "/ec -i reports lang=es");

    console.log("   ✔ 2. 4-Slot Waterfall (/lola español >-toast, CSCP lang='es' broadcast, locale-es vs locale-de isolation, /ec -i safety) verified");
}

// ----------------------------------------------------------------------------
// 3. Optimized Context (useCacheEfficient: true) + Foreign Task Yielding (EC & IE)
// ----------------------------------------------------------------------------
{
    const cards = [];
    const sharedInfo = { actionCount: 1, maxChars: 8000, useCacheEfficient: true };
    const sharedHistory = [{ type: "story", text: "Elena camina por la taberna oscura." }];
    const stAm = {}, stEc = {}, stIe = {}, stLola = {};

    const makeSlots = () => {
        const s1 = { kind: "am", ...createSlotVM(cards, sharedInfo, sharedHistory, stAm) };
        const s2 = { kind: "ec", ...createSlotVM(cards, sharedInfo, sharedHistory, stEc) };
        const s3 = { kind: "ie", ...createSlotVM(cards, sharedInfo, sharedHistory, stIe) };
        const s4 = { kind: "lola", ...createSlotVM(cards, sharedInfo, sharedHistory, stLola) };
        vm.runInContext(amCode, s1.ctx);
        vm.runInContext(ecCode, s2.ctx);
        vm.runInContext(ieCode, s3.ctx);
        vm.runInContext(lolaCode, s4.ctx);
        return [s1, s2, s3, s4];
    };

    // Set Spanish via {Language: Spanish}
    let slots = makeSlots();
    runWaterfall(slots, "input", "{Language: Spanish}\nElena camina por la taberna.");
    runWaterfall(slots, "context", "Recent Story:\nElena camina por la taberna.", false);

    const ocCard = cards.find(c => c.title === "Loca-LoLa OC Directive — do not edit");
    assert(ocCard, "Loca-LoLa creates OC Directive card when useCacheEfficient === true");
    assert.strictEqual(ocCard.type, "SysConfig", "OC Directive card uses SysConfig (never triggers foreign SysTask yield in EC/IE!)");
    assert(ocCard.entry.includes('<SYSTEM lang="es">'), "OC Directive card contains <SYSTEM lang=\"es\">");
    assert(ocCard.keys.includes("camina") || ocCard.keys.includes("taberna"), "OC Directive card dynamically samples recent target-language words for guaranteed matching");

    // Verify IE does NOT falsely yieldTurn because of Loca-LoLa's OC Directive card!
    sharedInfo.actionCount = 2;
    slots = makeSlots();
    runWaterfall(slots, "input", "/ie -a Elena -t -f");
    runWaterfall(slots, "output", "");

    // Turn 3: IE cues an active npc-thought task -> Loca-LoLa must deactivate OC Directive card during IE's structured thought turn!
    sharedInfo.actionCount = 3;
    slots = makeSlots();
    runWaterfall(slots, "context", "Recent Story:\nElena camina por la taberna.", false);
    const ieThoughtCard = cards.find(c => /Inner (?:Entity|Self) Task/i.test(c.title || ""));
    assert(ieThoughtCard && ieThoughtCard.entry.includes("THOUGHT-WRITING FORMAT"), "IE schedules thought turn under Optimized Context alongside Loca-LoLa");
    assert.strictEqual(ocCard.entry, "", "Loca-LoLa cleanly deactivates OC Directive card during IE's structured '(' first-char thought task");

    // Turn 4: Normal narrative turn again -> Loca-LoLa automatically reactivates OC Directive card!
    sharedInfo.actionCount = 4;
    stIe.InnerSelf.forceAgent = "";
    stIe.InnerSelf.pendingForce = null;
    stIe.InnerSelf.chance = 0; // force narrative turn (no IE task)
    slots = makeSlots();
    // Set IE chance 0 on SysConfig card so IE doesn't claim a thought task
    const ieCfg = cards.find(c => /^Inner Entity\b/i.test(c.title || ""));
    if (ieCfg) ieCfg.entry = ieCfg.entry.replace(/Thought formation chance[^:\n]*:\s*\d+%?/i, "Thought formation chance per turn: 0%");
    runWaterfall(slots, "context", "Recent Story:\nElena camina por la taberna.", false);
    assert(ocCard.entry.includes('<SYSTEM lang="es">'), "Loca-LoLa reactivates OC Directive card on normal narrative turns");

    // Turn 5: Toggle Optimized Context OFF -> Loca-LoLa deactivates OC Directive card automatically!
    sharedInfo.useCacheEfficient = false;
    sharedInfo.actionCount = 5;
    slots = makeSlots();
    const stdCtx = runWaterfall(slots, "context", "\nRecent Story:\nElena camina por la taberna.\n", false);
    assert.strictEqual(ocCard.keys, "", "Toggling Optimized Context OFF clears OC Directive card keys");
    assert.strictEqual(ocCard.entry, "", "Toggling Optimized Context OFF clears OC Directive card entry");
    assert(stdCtx.text.includes('<SYSTEM lang="es">'), "Standard context resumes inline <SYSTEM lang=\"es\">");

    // Turn 6: Remove Loca-LoLa slot -> AM marks Loca-LoLa [Disabled] and EC/IE activeLang self-heals to 'en'!
    sharedInfo.actionCount = 6;
    let threeSlots = makeSlots().slice(0, 3); // AM, EC, IE only
    runWaterfall(threeSlots, "input", "You look around.");
    runWaterfall(threeSlots, "context", "\nRecent Story:\nYou look around.\n", false);
    runWaterfall(threeSlots, "output", "The tavern is quiet.");
    threeSlots = makeSlots().slice(0, 3);
    const lolaCfg = cards.find(c => /^Loca-LoLa\b/i.test(c.title || "") && c.title !== "Loca-LoLa OC Directive — do not edit");
    assert(lolaCfg && lolaCfg.title === "Loca-LoLa [Disabled]", "AM reconciles Loca-LoLa SysConfig card to [Disabled] when slot is removed");
    assert.strictEqual(vm.runInContext(`AIDDict.getActiveLang()`, threeSlots[1].ctx), "en", "EC activeLang self-heals back to 'en' when Loca-LoLa slot is removed");

    console.log("   ✔ 3. Optimized Context SysConfig card, IE task coordination, OC toggle, and slot-removal self-healing verified");
}

// ----------------------------------------------------------------------------
// 4. Reversed Entity Order (AM -> IE -> EC -> Loca-LoLa) + AM-Less Mode + EC Card-Gen Task Yield
// ----------------------------------------------------------------------------
{
    // 4a. AM -> IE -> EC -> Loca-LoLa with EC active card-generation task under Optimized Context
    const cards = [
        {
            type: "SysDict",
            title: "Dict Pack: locale-de [ON]",
            keys: "",
            entry: "id: locale-de\nlang: de\npriority: 20",
            description: "ie.filler_inputs:\n  + ja\n  + weiter"
        }
    ];
    const sharedInfo = { actionCount: 1, maxChars: 8000, useCacheEfficient: true };
    const sharedHistory = [{ type: "story", text: "Klaus wartet am Tor der Burg." }];
    const stAm = {}, stIe = {}, stEc = {}, stLola = {};

    const makeReversed = () => {
        const s1 = { kind: "am", ...createSlotVM(cards, sharedInfo, sharedHistory, stAm) };
        const s2 = { kind: "ie", ...createSlotVM(cards, sharedInfo, sharedHistory, stIe) };
        const s3 = { kind: "ec", ...createSlotVM(cards, sharedInfo, sharedHistory, stEc) };
        const s4 = { kind: "lola", ...createSlotVM(cards, sharedInfo, sharedHistory, stLola) };
        vm.runInContext(amCode, s1.ctx);
        vm.runInContext(ieCode, s2.ctx);
        vm.runInContext(ecCode, s3.ctx);
        vm.runInContext(lolaCode, s4.ctx);
        return [s1, s2, s3, s4];
    };

    let slots = makeReversed();
    runWaterfall(slots, "input", "/lola deutsch");
    runWaterfall(slots, "output", "");

    // Normal narrative OC turn -> OC Directive card active in German
    sharedInfo.actionCount = 2;
    slots = makeReversed();
    runWaterfall(slots, "context", "Recent Story:\nKlaus wartet am Tor der Burg.", false);
    const ocCard = cards.find(c => c.title === "Loca-LoLa OC Directive — do not edit");
    assert(ocCard && ocCard.entry.includes('<SYSTEM lang="de">'), "German OC Directive card active on narrative turn");

    // Manual /ec Klaus -p card generation -> Loca-LoLa yields OC Directive card so English YAML schema keys stay intact!
    sharedInfo.actionCount = 3;
    slots = makeReversed();
    runWaterfall(slots, "input", '/ec "Klaus" -p');
    runWaterfall(slots, "context", "Recent Story:\nKlaus wartet am Tor der Burg.", false);
    assert.strictEqual(ocCard.entry, "", "Loca-LoLa deactivates OC Directive card during EC YAML card-generation task");

    // 4b. AM-less 3-slot mode (EC -> IE -> Loca-LoLa without AID-Modules): activeLang discovered via Loca-LoLa [ON] SysConfig card!
    const cardsNoAm = [
        {
            type: "SysDict",
            title: "Dict Pack: locale-de [ON]",
            keys: "",
            entry: "id: locale-de\nlang: de\npriority: 20",
            description: "ec.banned_entities:\n  + montag"
        }
    ];
    const infoNoAm = { actionCount: 1, maxChars: 6000, useCacheEfficient: false };
    const histNoAm = [{ type: "story", text: "Klaus wartet am Tor." }];
    const stE = {}, stI = {}, stL = {};
    const makeNoAm = () => {
        const sE = { kind: "ec", ...createSlotVM(cardsNoAm, infoNoAm, histNoAm, stE) };
        const sI = { kind: "ie", ...createSlotVM(cardsNoAm, infoNoAm, histNoAm, stI) };
        const sL = { kind: "lola", ...createSlotVM(cardsNoAm, infoNoAm, histNoAm, stL) };
        vm.runInContext(ecCode, sE.ctx);
        vm.runInContext(ieCode, sI.ctx);
        vm.runInContext(lolaCode, sL.ctx);
        return [sE, sI, sL];
    };
    let noAmSlots = makeNoAm();
    runWaterfall(noAmSlots, "input", "{Language: German}\nKlaus wartet am Tor.");
    infoNoAm.actionCount = 2;
    noAmSlots = makeNoAm();
    assert.strictEqual(vm.runInContext(`AIDDict.getActiveLang()`, noAmSlots[0].ctx), "de", "EC discovers lang='de' via Loca-LoLa [ON] SysConfig card even without AID-Modules");
    assert.strictEqual(vm.runInContext(`AIDDict.has("ec.banned_entities", "montag", { includeEn: true })`, noAmSlots[0].ctx), true, "EC activates German SysDict pack in AM-less waterfall");

    console.log("   ✔ 4. Reversed waterfall (AM -> IE -> EC -> Loca-LoLa), EC card-gen task yield, and AM-less SysConfig discovery verified");
}

// ----------------------------------------------------------------------------
// 5. Tier-1 Grouped SysDict Startup Seeding, [OFF] Preservation, /lola --packs & Conlang Hook
// ----------------------------------------------------------------------------
{
    const expectedIds = [
        "locale-group-romance",
        "locale-group-germanic",
        "locale-group-slavic",
        "locale-group-cjk",
        "locale-group-south-se-asia"
    ];

    // 5a. Turn-1 seeding creates all 5 Tier-1 SysDict cards with keys === "" and priority: 15
    const cards = [];
    const info = { actionCount: 1, maxChars: 4000, useCacheEfficient: false };
    const st = {};
    const slot = createSlotVM(cards, info, [], st);
    vm.runInContext(lolaCode, slot.ctx);
    vm.runInContext(`LocaLoLa("input", "Hello world.")`, slot.ctx);
    const seeded = cards.filter(c => c.type === "SysDict");
    assert.strictEqual(seeded.length, 5, `Expected 5 seeded Tier-1 SysDict cards, got ${seeded.length}`);
    for (const c of seeded) {
        assert.strictEqual(c.keys, "", `Seeded SysDict '${c.title}' must have empty keys`);
        assert(/priority:\s*15\b/.test(c.entry), `Seeded SysDict '${c.title}' must have priority: 15`);
    }
    for (const id of expectedIds) {
        assert(seeded.some(c => c.entry.includes(`id: ${id}`)), `Missing seeded pack id: ${id}`);
    }

    // 5b. Idempotency + [OFF] preservation + /lola --packs re-seeding
    vm.runInContext(`LocaLoLa("input", "Next turn.")`, slot.ctx);
    assert.strictEqual(cards.filter(c => c.type === "SysDict").length, 5, "Second turn must not duplicate seeded packs");

    const rom = cards.find(c => c.entry.includes("id: locale-group-romance"));
    rom.title = "Dict: Romance Languages [OFF]";
    st.LocalizedLanguages.packsSeeded = false;
    vm.runInContext(`LocaLoLa("input", "Third turn.")`, slot.ctx);
    assert.strictEqual(cards.filter(c => c.type === "SysDict").length, 5, "[OFF] pack must not be duplicated");

    // Delete germanic card and re-seed via /lola --packs
    const germIdx = cards.findIndex(c => c.entry.includes("id: locale-group-germanic"));
    cards.splice(germIdx, 1);
    assert.strictEqual(cards.filter(c => c.type === "SysDict").length, 4);
    vm.runInContext(`LocaLoLa("input", "/lola --packs")`, slot.ctx);
    const packsOut = vm.runInContext(`LocaLoLa("output", "")`, slot.ctx);
    assert(packsOut.includes("Seeded 1 missing"), `/lola --packs should report 1 re-seeded pack, got: ${packsOut}`);
    assert.strictEqual(cards.filter(c => c.type === "SysDict").length, 5);

    // 5c. Continue / onContext-only seeding & foreign stop===true guard
    const cardsCtx = [];
    const stCtx = {};
    const slotCtx = createSlotVM(cardsCtx, { actionCount: 1, maxChars: 4000, useCacheEfficient: false }, [], stCtx);
    vm.runInContext(lolaCode, slotCtx.ctx);
    vm.runInContext(`LocaLoLa("context", "Recent Story:\\nContinue...", true)`, slotCtx.ctx);
    assert.strictEqual(cardsCtx.filter(c => c.type === "SysDict").length, 0, "stop===true must skip seeding");
    vm.runInContext(`LocaLoLa("context", "Recent Story:\\nContinue...", false)`, slotCtx.ctx);
    assert.strictEqual(cardsCtx.filter(c => c.type === "SysDict").length, 5, "onContext must seed on Continue turns");

    // 5d. Custom / Conlang language hook (lola.language) + persistence + Language Code emission
    const cardsConlang = [
        {
            type: "SysDict",
            title: "Dict: High Elvish",
            keys: "",
            entry: "id: conlang-high-elvish\nlang: *\npriority: 20",
            description: [
                "lola.language:",
                "  name: High Elvish",
                "  code: x-elvish",
                "  directives: \"Write all prose and dialogue in High Elvish.\"",
                "  reminder: \"Respond in High Elvish.\""
            ].join("\n")
        }
    ];
    const stCon = {};
    const infoCon = { actionCount: 1, maxChars: 4000, useCacheEfficient: false };
    let slotCon = createSlotVM(cardsConlang, infoCon, [], stCon);
    vm.runInContext(lolaCode, slotCon.ctx);
    vm.runInContext(`LocaLoLa("input", "/lola High Elvish")`, slotCon.ctx);
    const conOut = vm.runInContext(`LocaLoLa("output", "")`, slotCon.ctx);
    assert(conOut.includes("High Elvish (x-elvish)"), `Expected High Elvish (x-elvish), got: ${conOut}`);
    const cfgCon = cardsConlang.find(c => c.title.startsWith("Loca-LoLa"));
    assert(cfgCon && cfgCon.entry.includes("> Language Code: x-elvish"), "SysConfig must emit '> Language Code: x-elvish'");

    // Simulate next VM turn: persisted custom language must NOT be wiped back to english!
    slotCon = createSlotVM(cardsConlang, { actionCount: 2, maxChars: 4000, useCacheEfficient: false }, [], stCon);
    vm.runInContext(lolaCode, slotCon.ctx);
    assert.strictEqual(stCon.LocalizedLanguages.language, "high elvish", "Custom conlang must persist across turns");
    assert.strictEqual(vm.runInContext(`AIDDict.getActiveLang()`, slotCon.ctx), "x-elvish", "AIDDict detects x-elvish via Language Code");

    // 5e. Help hook override via lola.ui.help
    cardsConlang.push({
        type: "SysDict",
        title: "Dict: LoLa Help Override",
        keys: "",
        entry: "id: lola-help-test\nlang: *\npriority: 30",
        description: "lola.ui:\n  help: |\n    Custom Help Line 1\n    Custom Help Line 2"
    });
    vm.runInContext(`AIDDict.clearCache()`, slotCon.ctx);
    vm.runInContext(`LocaLoLa("input", "/lola -h")`, slotCon.ctx);
    const helpOut = vm.runInContext(`LocaLoLa("output", "")`, slotCon.ctx);
    assert(helpOut.includes("Custom Help Line 1") && helpOut.includes("Custom Help Line 2"), `Expected custom lola.ui.help, got: ${helpOut}`);

    console.log("   ✔ 5. Tier-1 startup seeding, [OFF] preservation, /lola --packs, conlang hook & help override verified");
}

// =========================================================================
// TEST 6: --disable/--enable aliases, per-lang honorifics isolation & foreign command safety
// =========================================================================
{
    const cards6 = [];
    const st6 = {};
    const slot6 = createSlotVM(cards6, { actionCount: 1, maxChars: 8000, useCacheEfficient: false }, [], st6);
    vm.runInContext(lolaCode, slot6.ctx);

    // Switch to Spanish -> verify es honorifics active, de honorifics inactive
    vm.runInContext(`LocaLoLa("input", "/lola es")`, slot6.ctx);
    vm.runInContext(`LocaLoLa("context", "Story", false)`, slot6.ctx);
    vm.runInContext(`LocaLoLa("output", "")`, slot6.ctx);
    assert(vm.runInContext(`AIDDict.has("common.honorifics", "don")`, slot6.ctx), "Expected Spanish honorific 'don' active in es");
    assert(!vm.runInContext(`AIDDict.has("common.honorifics", "herr")`, slot6.ctx), "German honorific 'herr' must NOT be active in es");

    // Foreign slash command while in es mode must pass through untouched without translating
    const foreignIn = vm.runInContext(`LocaLoLa("input", "> You /et list.")`, slot6.ctx);
    assert.strictEqual(foreignIn, "> You /et list.", "Foreign slash command must pass through LocaLoLa input untouched in es mode");

    // --disable pauses LocaLoLa, --enable resumes it
    vm.runInContext(`LocaLoLa("input", "/lola --disable")`, slot6.ctx);
    const disOut = vm.runInContext(`LocaLoLa("output", "")`, slot6.ctx);
    assert(disOut.includes("[OFF]") || /disabled|paused/i.test(disOut), `Expected disable confirmation, got: ${disOut}`);
    assert.strictEqual(st6.LocalizedLanguages.enabled, false, "Expected LocaLoLa disabled after --disable");

    vm.runInContext(`LocaLoLa("input", "/lola --enable")`, slot6.ctx);
    const enOut = vm.runInContext(`LocaLoLa("output", "")`, slot6.ctx);
    assert(enOut.includes("[ON]") || /enabled|resumed/i.test(enOut), `Expected enable confirmation, got: ${enOut}`);
    assert.strictEqual(st6.LocalizedLanguages.enabled, true, "Expected LocaLoLa enabled after --enable");

    console.log("   ✔ 6. --disable/--enable aliases, per-lang honorifics isolation & foreign command safety verified");
}

// =========================================================================
// TEST 7: Canonical /loca-lola, /ll default alias, and runtime --alias <name|reset>
// =========================================================================
{
    const cards7 = [];
    const st7 = {};
    const slot7 = createSlotVM(cards7, { actionCount: 1, maxChars: 8000, useCacheEfficient: false }, [], st7);
    vm.runInContext(lolaCode, slot7.ctx);

    vm.runInContext(`LocaLoLa("input", "/ll -i")`, slot7.ctx);
    const llOut = vm.runInContext(`LocaLoLa("output", "")`, slot7.ctx);
    assert(llOut.includes("Loca-LoLa Diagnostics:"), `Expected /ll -i diagnostics, got: ${llOut}`);

    vm.runInContext(`LocaLoLa("input", "/loca-lola --alias lang")`, slot7.ctx);
    const setOut = vm.runInContext(`LocaLoLa("output", "")`, slot7.ctx);
    assert(setOut.includes("Active alias set to /lang"), `Expected /lang confirmation, got: ${setOut}`);

    vm.runInContext(`LocaLoLa("input", "/lang -i")`, slot7.ctx);
    const langOut = vm.runInContext(`LocaLoLa("output", "")`, slot7.ctx);
    assert(langOut.includes("Loca-LoLa Diagnostics:"), `Expected /lang -i diagnostics, got: ${langOut}`);

    vm.runInContext(`LocaLoLa("input", "/loca-lola --alias reset")`, slot7.ctx);
    const rstOut = vm.runInContext(`LocaLoLa("output", "")`, slot7.ctx);
    assert(rstOut.includes("Reset aliases to default: /lola, /ll, /localized-languages"), `Expected reset confirmation, got: ${rstOut}`);

    console.log("   ✔ 7. Canonical /loca-lola, /ll default alias & runtime --alias <name|reset> verified");
}

console.log("\n==================================================================");
console.log("  🎉 ALL LOCA-LOLA & 4-SLOT WATERFALL TESTS PASSED (100% SUCCESS)");
console.log("==================================================================");
