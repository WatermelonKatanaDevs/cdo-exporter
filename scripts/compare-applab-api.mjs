#!/usr/bin/env node
/**
 * Compare the webpack module factories in the split App Lab runtime against
 * applab/applab-api.js. Run from the repository root:
 *
 *   node scripts/compare-applab-api.mjs
 *
 * This compares module factory source by webpack module ID. It deliberately
 * reports bootstrap/chunk-loading differences separately; those are not
 * module-factory differences and still require runtime testing.
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = process.cwd();
const PARTS_DIR = path.join(ROOT, "applab/runtime");
const CANDIDATE_PATH = path.join(ROOT, "applab/applab-api.js");

function fail(message) {
  console.error(message);
  process.exitCode = 1;
}

function findClosing(source, start, open, close) {
  let depth = 0;
  let quote = null;
  let escaped = false;
  let lineComment = false;
  let blockComment = false;

  for (let i = start; i < source.length; i++) {
    const char = source[i];
    const next = source[i + 1];

    if (lineComment) {
      if (char === "\n") lineComment = false;
      continue;
    }
    if (blockComment) {
      if (char === "*" && next === "/") {
        blockComment = false;
        i++;
      }
      continue;
    }
    if (quote) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (char === "\\") {
        escaped = true;
        continue;
      }
      if (char === quote) quote = null;
      continue;
    }
    if (char === "/" && next === "/") {
      lineComment = true;
      i++;
      continue;
    }
    if (char === "/" && next === "*") {
      blockComment = true;
      i++;
      continue;
    }
    if (char === "'" || char === '"' || char === "`") {
      quote = char;
      continue;
    }
    if (char === open) depth++;
    if (char === close && --depth === 0) return i;
  }
  throw new Error("Unclosed " + open + " at offset " + start);
}

function splitTopLevel(source, delimiter = ",") {
  const parts = [];
  let start = 0;
  const stack = [];
  let quote = null;
  let escaped = false;
  let lineComment = false;
  let blockComment = false;

  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    const next = source[i + 1];

    if (lineComment) {
      if (char === "\n") lineComment = false;
      continue;
    }
    if (blockComment) {
      if (char === "*" && next === "/") {
        blockComment = false;
        i++;
      }
      continue;
    }
    if (quote) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (char === "\\") {
        escaped = true;
        continue;
      }
      if (char === quote) quote = null;
      continue;
    }
    if (char === "/" && next === "/") {
      lineComment = true;
      i++;
      continue;
    }
    if (char === "/" && next === "*") {
      blockComment = true;
      i++;
      continue;
    }
    if (char === "'" || char === '"' || char === "`") {
      quote = char;
      continue;
    }
    if (char === "(" || char === "[" || char === "{") {
      stack.push(char);
      continue;
    }
    if (char === ")" || char === "]" || char === "}") {
      stack.pop();
      continue;
    }
    if (char === delimiter && stack.length === 0) {
      parts.push(source.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(source.slice(start).trim());
  return parts;
}

function stripOuterParentheses(source) {
  let value = source.trim();
  while (value.startsWith("(")) {
    const end = findClosing(value, 0, "(", ")");
    if (end !== value.length - 1) break;
    value = value.slice(1, -1).trim();
  }
  return value;
}

function normalizeFactory(source) {
  // Remove whitespace and comments outside quoted strings. This preserves
  // literal contents, so whitespace inside strings remains significant.
  let result = "";
  let quote = null;
  let escaped = false;
  let lineComment = false;
  let blockComment = false;

  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    const next = source[i + 1];

    if (lineComment) {
      if (char === "\n") lineComment = false;
      continue;
    }
    if (blockComment) {
      if (char === "*" && next === "/") {
        blockComment = false;
        i++;
      }
      continue;
    }
    if (quote) {
      result += char;
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === "/" && next === "/") {
      lineComment = true;
      i++;
      continue;
    }
    if (char === "/" && next === "*") {
      blockComment = true;
      i++;
      continue;
    }
    if (char === "'" || char === '"' || char === "`") {
      quote = char;
      result += char;
      continue;
    }
    if (!/\s/.test(char)) result += char;
  }
  return result;
}

function getObjectKey(property) {
  const colonParts = splitTopLevel(property, ":");
  if (colonParts.length < 2) return null;
  const key = colonParts.shift().trim();
  if (/^\d+$/.test(key)) return key;
  if (/^["'][^"']+["']$/.test(key)) return key.slice(1, -1);
  return null;
}

function parseModuleContainer(containerSource) {
  const source = stripOuterParentheses(containerSource);
  const modules = new Map();

  if (source.startsWith("[") && source.endsWith("]")) {
    const body = source.slice(1, -1);
    const entries = splitTopLevel(body);
    for (let index = 0; index < entries.length; index++) {
      const factory = entries[index].trim();
      if (!factory) continue; // sparse array slot
      if (factory === "null" || factory === "0" || factory === "false") continue;
      modules.set(String(index), factory);
    }
    return modules;
  }

  if (source.startsWith("{") && source.endsWith("}")) {
    const body = source.slice(1, -1);
    for (const property of splitTopLevel(body)) {
      if (!property) continue;
      const key = getObjectKey(property);
      const colon = splitTopLevel(property, ":");
      if (key !== null && colon.length >= 2) {
        modules.set(key, colon.slice(1).join(":").trim());
      }
    }
    return modules;
  }

  throw new Error("Unsupported webpack module container: " + source.slice(0, 100));
}

function extractWebpackModules(source, label) {
  const modules = new Map();
  const marker = /\.push\s*\(/g;
  let match;
  let chunkCount = 0;

  while ((match = marker.exec(source))) {
    const open = source.indexOf("(", match.index);
    const close = findClosing(source, open, "(", ")");
    const callArguments = splitTopLevel(source.slice(open + 1, close));
    if (callArguments.length < 1) continue;

    const payload = stripOuterParentheses(callArguments[0]);
    if (!payload.startsWith("[") || !payload.endsWith("]")) continue;
    const payloadParts = splitTopLevel(payload.slice(1, -1));
    if (payloadParts.length < 2) continue;

    const moduleContainer = stripOuterParentheses(payloadParts[1]);
    if (!(moduleContainer.startsWith("[") || moduleContainer.startsWith("{"))) continue;
    const found = parseModuleContainer(moduleContainer);
    for (const [id, factory] of found) {
      if (modules.has(id) && normalizeFactory(modules.get(id)) !== normalizeFactory(factory)) {
        throw new Error(label + ": module " + id + " is defined differently in multiple chunks");
      }
      modules.set(id, factory);
    }
    chunkCount++;
    marker.lastIndex = close + 1;
  }

  return { modules, chunkCount };
}

function hash(source) {
  return crypto.createHash("sha256").update(source).digest("hex").slice(0, 16);
}

function firstDifference(left, right) {
  const limit = Math.min(left.length, right.length);
  let index = 0;
  while (index < limit && left[index] === right[index]) index++;
  return {
    offset: index,
    reference: left.slice(Math.max(0, index - 70), index + 150),
    candidate: right.slice(Math.max(0, index - 70), index + 150)
  };
}

function main() {
  if (!fs.existsSync(PARTS_DIR)) throw new Error("Missing " + PARTS_DIR);
  if (!fs.existsSync(CANDIDATE_PATH)) throw new Error("Missing " + CANDIDATE_PATH);

  const partNames = fs.readdirSync(PARTS_DIR)
    .filter(name => /^applab-api\.part-\d+\.js$/.test(name))
    .sort((a, b) => Number(a.match(/part-(\d+)/)[1]) - Number(b.match(/part-(\d+)/)[1]));

  if (partNames.length !== 32) {
    throw new Error("Expected 32 reference parts; found " + partNames.length);
  }

  const referenceSource = partNames
    .map(name => fs.readFileSync(path.join(PARTS_DIR, name), "utf8"))
    .join("");
  const candidateSource = fs.readFileSync(CANDIDATE_PATH, "utf8");

  const reference = extractWebpackModules(referenceSource, "reference");
  const candidate = extractWebpackModules(candidateSource, "candidate");

  if (reference.modules.size === 0 || candidate.modules.size === 0) {
    throw new Error("Module extraction failed: refusing to report an empty comparison (reference=" + reference.modules.size + ", candidate=" + candidate.modules.size + ").");
  }

  const referenceIds = new Set(reference.modules.keys());
  const candidateIds = new Set(candidate.modules.keys());
  const missing = [...referenceIds].filter(id => !candidateIds.has(id)).sort((a, b) => Number(a) - Number(b));
  const extra = [...candidateIds].filter(id => !referenceIds.has(id)).sort((a, b) => Number(a) - Number(b));
  const changed = [];

  for (const id of referenceIds) {
    if (!candidateIds.has(id)) continue;
    const referenceFactory = reference.modules.get(id);
    const candidateFactory = candidate.modules.get(id);
    const normalizedReference = normalizeFactory(referenceFactory);
    const normalizedCandidate = normalizeFactory(candidateFactory);
    if (normalizedReference !== normalizedCandidate) {
      changed.push({
        id,
        referenceLength: referenceFactory.length,
        candidateLength: candidateFactory.length,
        referenceHash: hash(normalizedReference),
        candidateHash: hash(normalizedCandidate),
        firstDifference: firstDifference(normalizedReference, normalizedCandidate)
      });
    }
  }

  const report = {
    reference: {
      parts: partNames.length,
      bytes: Buffer.byteLength(referenceSource),
      webpackChunkRegistrations: reference.chunkCount,
      moduleCount: reference.modules.size
    },
    candidate: {
      bytes: Buffer.byteLength(candidateSource),
      webpackChunkRegistrations: candidate.chunkCount,
      moduleCount: candidate.modules.size
    },
    missingModuleIds: missing,
    extraModuleIds: extra,
    changedModules: changed
  };

  console.log(JSON.stringify(report, null, 2));
  console.log("\nSummary:");
  console.log("  Reference modules: " + reference.modules.size);
  console.log("  Candidate modules: " + candidate.modules.size);
  console.log("  Missing: " + missing.length);
  console.log("  Extra: " + extra.length);
  console.log("  Changed: " + changed.length);

  if (missing.length || extra.length || changed.length) process.exitCode = 1;
}

try {
  main();
} catch (error) {
  fail(error && error.stack ? error.stack : String(error));
}
