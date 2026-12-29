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

const BONDS_DIR = "C:/git/yapper-reference/bonds";
const bondsLib = fs.readFileSync(path.join(BONDS_DIR, "sharedLibrary.js"), "utf8");
const bondsIn = fs.readFileSync(path.join(BONDS_DIR, "onInput.js"), "utf8");
const bondsCtx = fs.readFileSync(path.join(BONDS_DIR, "onModelContext.js"), "utf8");
const bondsOut = fs.readFileSync(path.join(BONDS_DIR, "onOutput.js"), "utf8");

console.log("==================================================================");
console.log("  TEST SUITE: Collisions & 5-Slot Waterfall (+ Real BONDS Script)");
console.log("==================================================================");

function createSlotVM({ storyCards = [], info = {}, history = [], state = {}, log = () => {} } = {}) {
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

function runSlot(slot, phase, text, stop = false) {
    if (slot.kind === "am") {
        if (phase === "context") {
            const res = vm.runInContext(`AID.hook("context", ${JSON.stringify(text)}, ${Boolean(stop)})`, slot.ctx);
            return { text: res[0], stop: res[1] };
        }
        return { text: vm.runInContext(`AID.hook(${JSON.stringify(phase)}, ${JSON.stringify(text)})`, slot.ctx), stop };
    }
    if (slot.kind === "ec") {
        if (phase === "context") {
            const res = vm.runInContext(`AutoCards("context", ${JSON.stringify(text)}, ${Boolean(stop)})`, slot.ctx);
            return { text: res[0], stop: res[1] };
        }
        return { text: vm.runInContext(`AutoCards(${JSON.stringify(phase)}, ${JSON.stringify(text)})`, slot.ctx), stop };
    }
    if (slot.kind === "ie") {
        slot.sandbox.text = text;
        slot.sandbox.stop = stop;
        slot.sandbox.InnerEntity(phase);
        return { text: slot.sandbox.text, stop: slot.sandbox.stop };
    }
    if (slot.kind === "lola") {
        if (phase === "context") {
            const res = vm.runInContext(`LocaLoLa("context", ${JSON.stringify(text)}, ${Boolean(stop)})`, slot.ctx);
            return { text: res[0], stop: res[1] };
        }
        return { text: vm.runInContext(`LocaLoLa(${JSON.stringify(phase)}, ${JSON.stringify(text)})`, slot.ctx), stop };
    }
    if (slot.kind === "bonds") {
        slot.sandbox.text = text;
        slot.sandbox.stop = stop;
        const hookScript = phase === "input" ? bondsIn : (phase === "context" ? bondsCtx : bondsOut);
        vm.runInContext(`(() => {\n${hookScript}\n})();`, slot.ctx);
        return { text: slot.sandbox.text, stop: slot.sandbox.stop };
    }
    return { text, stop };
}

function runWaterfall(slots, phase, text, stop = false) {
    let cur = { text, stop };
    for (const s of slots) {
        cur = runSlot(s, phase, cur.text, cur.stop);
    }
    return cur;
}

// ----------------------------------------------------------------------------
// 1. Duplicate Loca-LoLa Collision Test
// ----------------------------------------------------------------------------
{
    const cards = [];
    const info = { actionCount: 1, maxChars: 6000, useCacheEfficient: false };
    const history = [{ type: "story", text: "You walk into the plaza." }];
    const st1 = {}, st2 = {}, st3 = {}, st4a = {}, st4b = {};

    const makeSlots = () => {
        const s1 = { kind: "am", ...createSlotVM({ storyCards: cards, info, history, state: st1 }) };
        const s2 = { kind: "ec", ...createSlotVM({ storyCards: cards, info, history, state: st2 }) };
        const s3 = { kind: "ie", ...createSlotVM({ storyCards: cards, info, history, state: st3 }) };
        const s4a = { kind: "lola", ...createSlotVM({ storyCards: cards, info, history, state: st4a }) };
        const s4b = { kind: "lola", ...createSlotVM({ storyCards: cards, info, history, state: st4b }) };
        vm.runInContext(amCode, s1.ctx);
        vm.runInContext(ecCode, s2.ctx);
        vm.runInContext(ieCode, s3.ctx);
        vm.runInContext(lolaCode, s4a.ctx);
        vm.runInContext(lolaCode, s4b.ctx);
        return [s1, s2, s3, s4a, s4b];
    };

    let slots = makeSlots();
    runWaterfall(slots, "input", "/lola spanish");
    runWaterfall(slots, "output", "");

    info.actionCount = 2;
    slots = makeSlots();
    const ctxRes = runWaterfall(slots, "context", "\nRecent Story:\nYou walk into the plaza.\n", false);
    const pkt = vm.runInContext("AID.cscp.read()", slots[0].ctx);
    assert(pkt.collisions.some(c => c.capability === "localization"), "CSCP records 'localization' collision when two Loca-LoLa slots run");
    assert.strictEqual(st4a.LocalizedLanguages.language, "spanish", "Primary Loca-LoLa owns Spanish");
    assert.strictEqual(st4b.LocalizedLanguages.language, "english", "Yielded duplicate Loca-LoLa does not hijack or mutate state");
    const sysTagCount = (ctxRes.text.match(/<SYSTEM lang=/g) || []).length;
    assert.strictEqual(sysTagCount, 1, "Only ONE <SYSTEM lang=...> block injected despite duplicate Loca-LoLa slot");

    console.log("   ✔ 1. Duplicate Loca-LoLa capability collision & yielding verified (1 <SYSTEM lang> block, CSCP collision logged)");
}

// ----------------------------------------------------------------------------
// 2. 5-Slot Waterfall: AM -> EC -> IE -> BONDS -> Loca-LoLa + SysDict
// ----------------------------------------------------------------------------
{
    const cards = [
        {
            type: "SysDict",
            title: "Dict Pack: locale-es [ON]",
            keys: "",
            entry: "id: locale-es\nlang: es\npriority: 20",
            description: "ec.banned_entities:\n  + lunes"
        },
        {
            type: "SysDict",
            title: "Dict Pack: genre-fantasy [ON]",
            keys: "",
            entry: "id: genre-fantasy\nlang: *\npriority: 50",
            description: "common.venues:\n  + guildhall\nec.banned_entities:\n  - dragon"
        }
    ];
    const info = { actionCount: 1, maxChars: 6000, useCacheEfficient: false };
    const history = [{ type: "story", text: "Vance greets you warmly in the guildhall." }];
    const stAm = {}, stEc = {}, stIe = {}, stBonds = {}, stLola = {};

    const make5 = () => {
        const s1 = { kind: "am", ...createSlotVM({ storyCards: cards, info, history, state: stAm }) };
        const s2 = { kind: "ec", ...createSlotVM({ storyCards: cards, info, history, state: stEc }) };
        const s3 = { kind: "ie", ...createSlotVM({ storyCards: cards, info, history, state: stIe }) };
        const s4 = { kind: "bonds", ...createSlotVM({ storyCards: cards, info, history, state: stBonds }) };
        const s5 = { kind: "lola", ...createSlotVM({ storyCards: cards, info, history, state: stLola }) };
        vm.runInContext(amCode, s1.ctx);
        vm.runInContext(ecCode, s2.ctx);
        vm.runInContext(ieCode, s3.ctx);
        vm.runInContext(bondsLib, s4.ctx);
        vm.runInContext(lolaCode, s5.ctx);
        return [s1, s2, s3, s4, s5];
    };

    // Turn 1: switch to Spanish and run normal turn so BONDS initializes its settings/handover cards
    let slots = make5();
    runWaterfall(slots, "input", "/lola español");
    runWaterfall(slots, "output", "");

    info.actionCount = 2;
    slots = make5();
    runWaterfall(slots, "input", "You talk with Vance about the guildhall.");
    const ctx2 = runWaterfall(slots, "context", "\nRecent Story:\nVance greets you warmly in the guildhall.\n", false);
    assert(ctx2.text.includes('<SYSTEM lang="es">'), "5-slot waterfall with BONDS still injects <SYSTEM lang=\"es\">");

    // Verify BONDS Settings card exists and was NOT hijacked by Loca-LoLa or converted by EC
    const hasBondsCard = cards.some(c => /Bonds/i.test(c.title || ""));
    assert(hasBondsCard, "Real BONDS script created its Bonds card(s) in 5-slot waterfall");
    assert.strictEqual(vm.runInContext("AIDDict.getActiveLang()", slots[1].ctx), "es", "EC sees lang='es' alongside BONDS");
    assert.strictEqual(vm.runInContext(`AIDDict.has("ec.banned_entities", "lunes", { includeEn: true })`, slots[1].ctx), true, "EC uses locale-es alongside BONDS");
    assert.strictEqual(vm.runInContext(`AIDDict.has("ec.banned_entities", "dragon", { includeEn: true })`, slots[1].ctx), false, "EC uses genre-fantasy '- dragon' alongside BONDS");

    // Output preservation: (bond = Vance: +1) + prose survives EC/IE/Loca-LoLa
    const outRes = runWaterfall(slots, "output", "(bond = Vance: +1)\nVance nods slowly.");
    assert(outRes.text.includes("Vance nods slowly"), "Narrative prose preserved in 5-slot output");

    console.log("   ✔ 2. 5-Slot Waterfall (AM -> EC -> IE -> BONDS -> Loca-LoLa + SysDict) verified");
}

console.log("\n==================================================================");
console.log("  🎉 ALL COLLISION & 5-SLOT BONDS WATERFALL TESTS PASSED!");
console.log("==================================================================");
