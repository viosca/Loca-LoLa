#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const ROOT_DIR = path.resolve(__dirname, "..");
const amCode = fs.readFileSync(path.resolve(ROOT_DIR, "../aid-modules/library-aid-modules.js"), "utf8");
const ecCode = fs.readFileSync(path.resolve(ROOT_DIR, "../Entity-Cards/src/library.js"), "utf8");
const ieCode = fs.readFileSync(path.resolve(ROOT_DIR, "../Inner-Entity/src/library.js"), "utf8");
const lolaCode = fs.readFileSync(path.join(ROOT_DIR, "src", "library.js"), "utf8");

function createSlotVM(storyCards, info, history, state = {}) {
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

console.log("==================================================================");
console.log("  TEST SUITE: Multi-VM Grouped Locale Packs Waterfall (AM+EC+IE+LoLa)");
console.log("==================================================================");

const cards = [];
const sharedInfo = { actionCount: 1, maxChars: 6000, useCacheEfficient: false };
const sharedHistory = [];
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

// 1. Turn 1: Loca-LoLa seeds all 5 Tier-1 SysDict cards with keys === ""
let slots = makeSlots();
runWaterfall(slots, "input", "You open the ancient gate.");
runWaterfall(slots, "output", "The gate groans open.");
const seeded = cards.filter(c => c.type === "SysDict");
const seededLocales = seeded.filter(c => /id:\s*locale-group-/.test(c.entry));
const seededIeFrames = seeded.filter(c => /id:\s*ie-frames-core/.test(c.entry));
assert.strictEqual(seededLocales.length, 5, `Expected 5 seeded Tier-1 locale SysDict cards, got ${seededLocales.length}`);
assert.strictEqual(seededIeFrames.length, 1, `Expected 1 auto-seeded IE Cognitive Frames SysDict card, got ${seededIeFrames.length}`);
assert.strictEqual(seeded.length, 6, `Expected 6 total auto-seeded SysDict cards (5 locale + 1 IE frames), got ${seeded.length}`);
for (const c of seeded) {
    assert.strictEqual(c.keys, "", `Card '${c.title}' must have empty keys`);
    assert(/priority:\s*15\b/.test(c.entry), `Card '${c.title}' must have priority 15`);
}
console.log("   ✔ 1. Turn-1 waterfall seeded 5 Tier-1 locale + 1 IE Cognitive Frames SysDict cards with empty keys");

// 2. /lola Spanish -> EC & IE resolve Spanish rules & UI strings, NOT French/German
sharedInfo.actionCount = 2;
slots = makeSlots();
runWaterfall(slots, "input", "/lola Spanish");
runWaterfall(slots, "output", "");

sharedInfo.actionCount = 3;
slots = makeSlots();
assert.strictEqual(vm.runInContext(`AIDDict.getActiveLang()`, slots[1].ctx), "es");
assert(vm.runInContext(`AIDDict.has("ec.minor_words", "del")`, slots[1].ctx), "EC should see Spanish 'del'");
assert(!vm.runInContext(`AIDDict.has("ec.minor_words", "der")`, slots[1].ctx), "EC must NOT leak German 'der'");
assert(!vm.runInContext(`AIDDict.has("ec.minor_words", "les")`, slots[1].ctx), "EC must NOT leak French 'les'");
const esEcBoot = vm.runInContext(`AIDDict.getMap("ec.ui", { lowercase: false }).boot_loaded`, slots[1].ctx);
const esIeOp = vm.runInContext(`AIDDict.getMap("ie.ui", { lowercase: false }).op_thought`, slots[2].ctx);
assert(esEcBoot && esEcBoot.includes("cargado"), `Expected Spanish EC boot_loaded, got: ${esEcBoot}`);
assert.strictEqual(esIeOp, "PENSAMIENTO", `Expected Spanish IE op_thought='PENSAMIENTO', got: ${esIeOp}`);
console.log("   ✔ 2. /lola Spanish isolated Spanish rules & UI strings in EC/IE");

// 3. /lola German -> EC & IE switch cleanly to German
sharedInfo.actionCount = 4;
slots = makeSlots();
runWaterfall(slots, "input", "/lola German");
runWaterfall(slots, "output", "");

sharedInfo.actionCount = 5;
slots = makeSlots();
assert.strictEqual(vm.runInContext(`AIDDict.getActiveLang()`, slots[1].ctx), "de");
assert(vm.runInContext(`AIDDict.has("ec.minor_words", "der")`, slots[1].ctx), "EC should see German 'der'");
assert(!vm.runInContext(`AIDDict.has("ec.minor_words", "del")`, slots[1].ctx), "EC must NOT leak Spanish 'del'");
const deIeOp = vm.runInContext(`AIDDict.getMap("ie.ui", { lowercase: false }).op_thought`, slots[2].ctx);
assert.strictEqual(deIeOp, "GEDANKE", `Expected German IE op_thought='GEDANKE', got: ${deIeOp}`);
console.log("   ✔ 3. /lola German switched EC/IE cleanly to German");

// 4. /lola French -> EC & IE switch cleanly to French
sharedInfo.actionCount = 6;
slots = makeSlots();
runWaterfall(slots, "input", "/lola French");
runWaterfall(slots, "output", "");

sharedInfo.actionCount = 7;
slots = makeSlots();
assert.strictEqual(vm.runInContext(`AIDDict.getActiveLang()`, slots[1].ctx), "fr");
assert(vm.runInContext(`AIDDict.has("ec.minor_words", "les")`, slots[1].ctx), "EC should see French 'les'");
assert(!vm.runInContext(`AIDDict.has("ec.minor_words", "der")`, slots[1].ctx), "EC must NOT leak German 'der'");
const frIeOp = vm.runInContext(`AIDDict.getMap("ie.ui", { lowercase: false }).op_thought`, slots[2].ctx);
assert.strictEqual(frIeOp, "PENSÉE", `Expected French IE op_thought='PENSÉE', got: ${frIeOp}`);
console.log("   ✔ 4. /lola French switched EC/IE cleanly to French");

// 5. Custom priority: 20 SysDict card deterministically overrides seeded priority: 15 term
cards.push({
    type: "SysDict",
    title: "Dict: Custom French Override",
    keys: "",
    entry: "id: custom-fr-override\nlang: fr\npriority: 20\nmode: merge",
    description: [
        "ec.minor_words [fr]:",
        "  - les",
        "  + chez",
        "ie.ui [fr]:",
        '  op_thought: "SONGE"'
    ].join("\n")
});
sharedInfo.actionCount = 8;
slots = makeSlots();
assert(!vm.runInContext(`AIDDict.has("ec.minor_words", "les")`, slots[1].ctx), "priority: 20 override must remove 'les'");
assert(vm.runInContext(`AIDDict.has("ec.minor_words", "chez")`, slots[1].ctx), "priority: 20 override must add 'chez'");
assert.strictEqual(vm.runInContext(`AIDDict.getMap("ie.ui", { lowercase: false }).op_thought`, slots[2].ctx), "SONGE");
console.log("   ✔ 5. Custom priority: 20 SysDict override beats seeded priority: 15 pack");

console.log("\n==================================================================");
console.log("  🎉 ALL MULTI-VM GROUPED LOCALE PACK WATERFALL TESTS PASSED!");
console.log("==================================================================");
