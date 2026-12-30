#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { execSync } = require("child_process");

const ROOT_DIR = path.resolve(__dirname, "..");
const CORE_PATH = path.join(ROOT_DIR, "src", "core.js");
const OUTPUT_PATH = path.join(ROOT_DIR, "src", "library.js");
const PKG_PATH = path.join(ROOT_DIR, "package.json");

const GETOPT_CANDIDATES = [
    path.join(ROOT_DIR, "vendor", "aid-getopt", "library-aid-getopt.js"),
    path.resolve(ROOT_DIR, "..", "aid-getopt", "library-aid-getopt.js"),
    path.resolve(ROOT_DIR, "..", "Entity-Cards", "submodules", "aid-getopt", "library-aid-getopt.js"),
    path.resolve(ROOT_DIR, "..", "Inner-Entity", "submodules", "aid-getopt", "library-aid-getopt.js")
];

const STDIO_VENDOR_PATH = path.join(ROOT_DIR, "vendor", "aid-stdio", "library-aid-stdio.js");
const STDIO_SIBLING_PATH = path.resolve(ROOT_DIR, "..", "aid-stdio", "library-aid-stdio.js");

function getGitHash(dir) {
    try {
        return execSync("git rev-parse --short HEAD", { cwd: dir, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    } catch (_) {
        return "dev";
    }
}

function getTimestamp() {
    return new Date().toISOString().replace("T", " ").replace(/\..+/, "") + " UTC";
}

function loadBundledGetopt() {
    const found = GETOPT_CANDIDATES.find(p => fs.existsSync(p));
    if (!found) {
        throw new Error("Could not locate library-aid-getopt.js in vendor or sibling repositories.");
    }
    const vendorTarget = GETOPT_CANDIDATES[0];
    if (path.resolve(found) !== path.resolve(vendorTarget)) {
        fs.mkdirSync(path.dirname(vendorTarget), { recursive: true });
        fs.copyFileSync(found, vendorTarget);
    }
    let code = fs.readFileSync(vendorTarget, "utf8")
        .replace(/^\/\/\s*={60,}[\s\S]*?\/\/\s*={60,}\s*/, "")
        .trim();
    code = code.replace(
        /\n?\s*\/\/\s*Announce to Cross-Slot Coordination Protocol \(CSCP\) if available[\s\S]*?try\s*\{[\s\S]*?CSCP\.announce\([\s\S]*?\}\s*catch\s*\([^)]*\)\s*\{\s*\}/,
        ""
    );
    return [
        "// ============================================================================",
        "// BEGIN BUNDLED AID-GETOPT",
        "// ============================================================================",
        code,
        "// ============================================================================",
        "// END BUNDLED AID-GETOPT",
        "// ============================================================================"
    ].join("\n");
}

function loadBundledStdio() {
    if (fs.existsSync(STDIO_SIBLING_PATH)) {
        fs.mkdirSync(path.dirname(STDIO_VENDOR_PATH), { recursive: true });
        fs.copyFileSync(STDIO_SIBLING_PATH, STDIO_VENDOR_PATH);
    }
    if (!fs.existsSync(STDIO_VENDOR_PATH)) {
        throw new Error("Could not locate vendor/aid-stdio/library-aid-stdio.js or ../aid-stdio/library-aid-stdio.js");
    }
    const raw = fs.readFileSync(STDIO_VENDOR_PATH, "utf8")
        .replace(/^\/\/\s*={60,}[\s\S]*?\/\/\s*={60,}\s*/, "")
        .trim();
    return [
        "// ============================================================================",
        "// BEGIN BUNDLED AID-STDIO (WITH AID-DICT)",
        "// ============================================================================",
        raw,
        "// ============================================================================",
        "// END BUNDLED AID-STDIO",
        "// ============================================================================"
    ].join("\n");
}

const DICT_PACKS_DIR = path.join(ROOT_DIR, "src", "dict-packs");
const EXTERNAL_DICT_PACKS_DIR = path.resolve(ROOT_DIR, "..", "aid-dict-packs", "locales");

function loadEmbeddedLocalePacks() {
    const hasYaml = (dir) => fs.existsSync(dir) && fs.readdirSync(dir).some(f => f.endsWith(".yaml") || f.endsWith(".yml"));
    const sourceDir = hasYaml(EXTERNAL_DICT_PACKS_DIR) ? EXTERNAL_DICT_PACKS_DIR : DICT_PACKS_DIR;
    if (!fs.existsSync(sourceDir)) {
        throw new Error(`Could not locate dict-packs directory at ${EXTERNAL_DICT_PACKS_DIR} or ${DICT_PACKS_DIR}`);
    }
    const files = fs.readdirSync(sourceDir)
        .filter(f => f.endsWith(".yaml") || f.endsWith(".yml"))
        .sort();
    const packs = [];
    for (const file of files) {
        const raw = fs.readFileSync(path.join(sourceDir, file), "utf8");
        const sepIdx = raw.indexOf("\n---");
        if (sepIdx === -1) {
            throw new Error(`Missing '---' frontmatter separator in ${file}`);
        }
        const header = raw.slice(0, sepIdx).trim();
        const body = raw.slice(sepIdx + 4).replace(/^\r?\n/, "").trimEnd();
        const meta = {};
        const entryMeta = [];
        for (const line of header.split(/\r?\n/)) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith("#")) continue;
            const colon = trimmed.indexOf(":");
            if (colon === -1) continue;
            const key = trimmed.slice(0, colon).trim().toLowerCase();
            const val = trimmed.slice(colon + 1).trim();
            meta[key] = val;
            if (key !== "title") {
                entryMeta.push(`${key}: ${val}`);
            }
        }
        if (!meta.id || !meta.title) {
            throw new Error(`Pack ${file} requires 'id' and 'title' in frontmatter`);
        }
        packs.push({
            id: meta.id,
            title: meta.title,
            entry: [
                ...entryMeta,
                "# Auto-seeded by Loca-LoLa. Rename with [OFF] to disable.",
                "# Custom SysDict packs (priority: 20+) override these entries."
            ].join("\n"),
            description: body
        });
    }
    return packs;
}

function main() {
    console.log("==================================================================");
    console.log("  BUILDING Loca-LoLa Modular Artifact (src/library.js)");
    console.log("==================================================================");

    if (!fs.existsSync(CORE_PATH)) {
        console.error(`Error: Source file not found at ${CORE_PATH}`);
        process.exit(1);
    }

    const pkg = JSON.parse(fs.readFileSync(PKG_PATH, "utf8"));
    const version = pkg.version || "1.1.0";
    const verUnderscore = version.replace(/\./g, "_");
    const gitHash = getGitHash(ROOT_DIR);
    const timestamp = getTimestamp();

    const getoptSection = loadBundledGetopt();
    const stdioSection = loadBundledStdio();

    const embeddedLocalePacks = loadEmbeddedLocalePacks();
    let coreCode = fs.readFileSync(CORE_PATH, "utf8").trimEnd();
    coreCode = coreCode
        .replace(/var LOCA_LOLA_VERSION = "[^"]*";/, `var LOCA_LOLA_VERSION = "${version}";`)
        .replace(/var LOCA_LOLA_GIT_HASH = "[^"]*";/, `var LOCA_LOLA_GIT_HASH = "${gitHash}";`)
        .replace(/var LOCA_LOLA_BUILD_TIME = "[^"]*";/, `var LOCA_LOLA_BUILD_TIME = "${timestamp}";`)
        .replace(
            /\/\* __EMBED_TIER1_LOCALE_PACKS__ \*\/\s*Object\.freeze\(\[\]\)/,
            `Object.freeze(${JSON.stringify(embeddedLocalePacks)}.map(p => Object.freeze(p)))`
        );

    const banner = [
        "// ============================================================================",
        "//",
        "//                             USE THIS VERSION",
        "//",
        `//                         Loca-LoLa (Ver.${verUnderscore})`,
        "//",
        `//   Build Generation: ${timestamp}`,
        `//   Git Commit:       ${gitHash}`,
        "//   Engine Flavor:    Pure Modular Localization (CSCP v1.2 + Optimized Context)",
        "//",
        "//   Paste this whole file as your ENTIRE \"Library\" tab in AI Dungeon.",
        "//   Recommended Waterfall Order: AID-Modules -> Entity-Cards / Inner-Entity -> Loca-LoLa",
        "//",
        "//   Originally created as Localized Languages (LoLa) v1.0.2 by LewdLeah.",
        "//   Modularized with CSCP, Optimized Context, and AIDDict by Randy Viosca.",
        "//",
        "// ============================================================================"
    ].join("\n");

    const rawBundle = `${banner}\n\n${getoptSection}\n\n${stdioSection}\n\n${coreCode}\n`;
    const finalCode = rawBundle
        .split(/\r?\n/)
        .map(l => l.trimStart())
        .filter(l => l.length > 0 && !l.startsWith("//"))
        .join("\n") + "\n";

    new vm.Script(finalCode, { filename: "src/library.js" });
    fs.writeFileSync(OUTPUT_PATH, finalCode, "utf8");

    const lines = finalCode.split(/\r?\n/).length;
    const kb = (Buffer.byteLength(finalCode, "utf8") / 1024).toFixed(1);
    console.log(`   ✔ Wrote src/library.js (${lines.toLocaleString()} lines, ${kb} KB) — Ver.${version} (${gitHash})`);
    console.log("==================================================================");
    console.log("  🎉 BUILD COMPLETE!");
    console.log("==================================================================");
}

main();
