#!/usr/bin/env node
/**
 * publish-stores.js
 *
 * Syncs store metadata, creative graphics, screenshots, and optional release binaries
 * for Heroes & Killers using:
 *   - Google Play Android Publisher API v3 (com.heroesandkillers.app)
 *   - Apple App Store Connect API v1 (App ID 6852757070)
 *
 * Usage:
 *   node scripts/publish-stores.js --dry-run
 *   node scripts/publish-stores.js --play
 *   node scripts/publish-stores.js --apple
 *   node scripts/publish-stores.js --play --apple
 *   node scripts/publish-stores.js --play --aab=/path/to/app-release.aab --track=internal
 *   node scripts/publish-stores.js --apple --ipa=/path/to/app.ipa --version=1.0 --build=1
 */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const MOBILE_DIR = path.resolve(__dirname, "..");
const STORE_ASSETS_DIR = path.join(MOBILE_DIR, "store-assets");
const METADATA_PATH = path.join(MOBILE_DIR, "store-listings", "metadata.json");

const DEFAULT_PLAY_KEY_PATH =
  process.env.PLAY_SERVICE_ACCOUNT_PATH ||
  "/media/oscar/disk3/var/www/html/RoutineHero/RoutineHeroApp/android/app/routinehero-138e35192a4c.json";

const DEFAULT_ASC_KEY_PATH =
  process.env.ASC_API_KEY_PATH ||
  "/media/oscar/disk3/var/www/html/RoutineHero/RoutineHeroApp/ios/AuthKey_R85FWDP766.p8";
const DEFAULT_ASC_KEY_ID = process.env.ASC_API_KEY_ID || "R85FWDP766";
const DEFAULT_ASC_ISSUER_ID =
  process.env.ASC_API_KEY_ISSUER_ID || "8f77e07c-8738-416d-9a4c-c4356158a549";
const REFERENCE_ASC_APP_ID = process.env.ASC_REFERENCE_APP_ID || "6844156315";

function parseArgs(argv) {
  const opts = {
    play: false,
    apple: false,
    dryRun: false,
    textOnly: false,
    aab: null,
    assignVersionCode: null,
    track: "internal",
    releaseStatus: "draft",
    ipa: null,
    version: "1.0",
    build: "1",
  };

  for (const arg of argv) {
    if (arg === "--play") opts.play = true;
    else if (arg === "--apple") opts.apple = true;
    else if (arg === "--dry-run") opts.dryRun = true;
    else if (arg === "--text-only") opts.textOnly = true;
    else if (arg.startsWith("--aab=")) opts.aab = arg.slice("--aab=".length);
    else if (arg.startsWith("--assign-version-code=")) opts.assignVersionCode = arg.slice("--assign-version-code=".length);
    else if (arg.startsWith("--track=")) opts.track = arg.slice("--track=".length);
    else if (arg.startsWith("--status=")) opts.releaseStatus = arg.slice("--status=".length);
    else if (arg.startsWith("--ipa=")) opts.ipa = arg.slice("--ipa=".length);
    else if (arg.startsWith("--version=")) opts.version = arg.slice("--version=".length);
    else if (arg.startsWith("--build=")) opts.build = arg.slice("--build=".length);
  }

  if (!opts.play && !opts.apple) {
    opts.play = true;
    opts.apple = true;
  }
  return opts;
}

function b64Url(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input, "utf8");
  return buf.toString("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function sha256File(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function md5File(filePath) {
  return crypto.createHash("md5").update(fs.readFileSync(filePath)).digest("hex");
}

async function fetchJson(url, options = {}) {
  const res = await fetch(url, options);
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch (_) {}
  if (!res.ok) {
    throw new Error(`${options.method || "GET"} ${url} -> HTTP ${res.status}: ${text.slice(0, 600)}`);
  }
  return json;
}

// ============================================================================
// GOOGLE PLAY ANDROID PUBLISHER API v3
// ============================================================================

async function getPlayAccessToken(keyPath) {
  if (!fs.existsSync(keyPath)) {
    throw new Error(`Google Play Service Account JSON not found: ${keyPath}`);
  }
  const creds = JSON.parse(fs.readFileSync(keyPath, "utf8"));
  const now = Math.floor(Date.now() / 1000);
  const header = b64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = b64Url(
    JSON.stringify({
      iss: creds.client_email,
      scope: "https://www.googleapis.com/auth/androidpublisher",
      aud: creds.token_uri || "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    })
  );
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(`${header}.${payload}`);
  const sig = b64Url(signer.sign(creds.private_key));
  const body = new URLSearchParams({
    grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
    assertion: `${header}.${payload}.${sig}`,
  });

  const tok = await fetchJson(creds.token_uri || "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  return { token: tok.access_token, clientEmail: creds.client_email };
}

async function syncGooglePlay(meta, opts) {
  console.log("\n=== GOOGLE PLAY ANDROID PUBLISHER API ===");
  const { token, clientEmail } = await getPlayAccessToken(DEFAULT_PLAY_KEY_PATH);
  console.log(`Authenticated as ${clientEmail}`);

  const pkg = meta.packageName;
  const apiBase = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${pkg}`;
  const uploadBase = `https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/${pkg}`;
  const authHeaders = { Authorization: `Bearer ${token}` };

  const edit = await fetchJson(`${apiBase}/edits`, {
    method: "POST",
    headers: { ...authHeaders, "Content-Type": "application/json" },
    body: "{}",
  });
  const editId = edit.id;
  console.log(`Opened Play Edit ${editId}`);

  try {
    // 1. Update app details
    await fetchJson(`${apiBase}/edits/${editId}/details`, {
      method: "PATCH",
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify({
        defaultLanguage: "es-ES",
        contactEmail: meta.contactEmail,
        contactWebsite: meta.marketingUrl,
      }),
    });
    console.log("  ✓ App details synced (defaultLanguage=es-ES)");

    // 2. Sync localized listings (es-ES, en-US)
    for (const [locale, loc] of Object.entries(meta.locales)) {
      await fetchJson(`${apiBase}/edits/${editId}/listings/${encodeURIComponent(locale)}`, {
        method: "PUT",
        headers: { ...authHeaders, "Content-Type": "application/json" },
        body: JSON.stringify({
          language: locale,
          title: loc.title,
          shortDescription: loc.shortDescription,
          fullDescription: loc.fullDescription,
        }),
      });
      console.log(`  ✓ Listing text synced [${locale}]`);

      if (!opts.textOnly) {
        const assetGroups = [
          {
            imageType: "icon",
            files: [path.join(STORE_ASSETS_DIR, "hk-icon-512.png")],
          },
          {
            imageType: "featureGraphic",
            files: [path.join(STORE_ASSETS_DIR, "hk-feature-1024x500.png")],
          },
          {
            imageType: "phoneScreenshots",
            files: [
              path.join(STORE_ASSETS_DIR, "gp-screen-1-liga.png"),
              path.join(STORE_ASSETS_DIR, "gp-screen-2-equipo.png"),
              path.join(STORE_ASSETS_DIR, "gp-screen-3-alineacion.png"),
            ],
          },
        ];

        for (const group of assetGroups) {
          const validFiles = group.files.filter((f) => fs.existsSync(f));
          if (!validFiles.length) continue;

          const imagesUrl = `${apiBase}/edits/${editId}/listings/${encodeURIComponent(locale)}/${group.imageType}`;
          let remoteImages = [];
          try {
            const existing = await fetchJson(imagesUrl, { headers: authHeaders });
            remoteImages = (existing && existing.images) || [];
          } catch (_) {}

          const unchanged =
            remoteImages.length === validFiles.length &&
            validFiles.every((f, idx) => sha256File(f) === remoteImages[idx].sha256);

          if (unchanged) {
            console.log(`  = Graphics [${locale}/${group.imageType}] unchanged (${validFiles.length})`);
            continue;
          }

          if (remoteImages.length > 0) {
            await fetchJson(imagesUrl, { method: "DELETE", headers: authHeaders });
          }

          for (const filePath of validFiles) {
            const buf = fs.readFileSync(filePath);
            await fetchJson(`${uploadBase}/edits/${editId}/listings/${encodeURIComponent(locale)}/${group.imageType}?uploadType=media`, {
              method: "POST",
              headers: { ...authHeaders, "Content-Type": "image/png" },
              body: buf,
            });
          }
          console.log(`  ✓ Uploaded ${validFiles.length} image(s) [${locale}/${group.imageType}]`);
        }
      }
    }

    // 3. Optional AAB binary upload or existing versionCode track assignment
    let targetVersionCode = opts.assignVersionCode ? String(opts.assignVersionCode) : null;
    if (opts.aab) {
      if (!fs.existsSync(opts.aab)) {
        throw new Error(`AAB file not found: ${opts.aab}`);
      }
      const aabBuf = fs.readFileSync(opts.aab);
      console.log(`  ↑ Uploading AAB (${(aabBuf.length / 1024 / 1024).toFixed(2)} MB)...`);
      const bundle = await fetchJson(`${uploadBase}/edits/${editId}/bundles?uploadType=media`, {
        method: "POST",
        headers: { ...authHeaders, "Content-Type": "application/octet-stream" },
        body: aabBuf,
      });
      targetVersionCode = String(bundle.versionCode);
      console.log(`  ✓ Uploaded bundle versionCode=${targetVersionCode}`);
    }

    if (targetVersionCode) {
      const releaseStatus = ["draft", "completed", "inProgress", "halted"].includes(opts.releaseStatus)
        ? opts.releaseStatus
        : "draft";
      await fetchJson(`${apiBase}/edits/${editId}/tracks/${encodeURIComponent(opts.track)}`, {
        method: "PUT",
        headers: { ...authHeaders, "Content-Type": "application/json" },
        body: JSON.stringify({
          track: opts.track,
          releases: [
            {
              versionCodes: [targetVersionCode],
              status: releaseStatus,
            },
          ],
        }),
      });
      console.log(`  ✓ Assigned versionCode=${targetVersionCode} to track "${opts.track}" (status=${releaseStatus})`);
    }

    if (opts.dryRun) {
      await fetchJson(`${apiBase}/edits/${editId}`, { method: "DELETE", headers: authHeaders });
      console.log("Dry run complete; discarded Play edit.");
      return;
    }

    try {
      await fetchJson(`${apiBase}/edits/${editId}:commit`, {
        method: "POST",
        headers: authHeaders,
      });
    } catch (err) {
      if (String(err.message).includes("changesNotSentForReview")) {
        await fetchJson(`${apiBase}/edits/${editId}:commit?changesNotSentForReview=true`, {
          method: "POST",
          headers: authHeaders,
        });
      } else {
        throw err;
      }
    }
    console.log("✓ Google Play edit committed!");
  } catch (err) {
    try {
      await fetchJson(`${apiBase}/edits/${editId}`, { method: "DELETE", headers: authHeaders });
    } catch (_) {}
    throw err;
  }
}

// ============================================================================
// APPLE APP STORE CONNECT API v1
// ============================================================================

function makeAscJwt() {
  if (!fs.existsSync(DEFAULT_ASC_KEY_PATH)) {
    throw new Error(`App Store Connect .p8 key not found: ${DEFAULT_ASC_KEY_PATH}`);
  }
  const key = fs.readFileSync(DEFAULT_ASC_KEY_PATH, "utf8");
  const now = Math.floor(Date.now() / 1000);
  const header = b64Url(JSON.stringify({ alg: "ES256", kid: DEFAULT_ASC_KEY_ID, typ: "JWT" }));
  const payload = b64Url(
    JSON.stringify({ iss: DEFAULT_ASC_ISSUER_ID, iat: now, exp: now + 900, aud: "appstoreconnect-v1" })
  );
  const sig = crypto
    .createSign("SHA256")
    .update(`${header}.${payload}`)
    .sign({ key, dsaEncoding: "ieee-p1363" })
    .toString("base64url");
  return `${header}.${payload}.${sig}`;
}

async function ascRequest(method, urlOrPath, bodyObj = undefined) {
  const url = urlOrPath.startsWith("http")
    ? urlOrPath
    : `https://api.appstoreconnect.apple.com/v1${urlOrPath}`;
  const jwt = makeAscJwt();
  const headers = { Authorization: `Bearer ${jwt}` };
  let body;
  if (bodyObj !== undefined) {
    if (Buffer.isBuffer(bodyObj)) {
      body = bodyObj;
    } else {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(bodyObj);
    }
  }
  return fetchJson(url, { method, headers, body });
}

async function syncAscScreenshots(versionLocId, locale, opts) {
  const displaySets = [
    {
      displayType: "APP_IPHONE_67",
      files: [
        path.join(STORE_ASSETS_DIR, "ios-iphone-1-liga.png"),
        path.join(STORE_ASSETS_DIR, "ios-iphone-2-equipo.png"),
        path.join(STORE_ASSETS_DIR, "ios-iphone-3-alineacion.png"),
      ],
    },
    {
      displayType: "APP_IPHONE_65",
      files: [
        path.join(STORE_ASSETS_DIR, "ios-iphone65-1-liga.png"),
        path.join(STORE_ASSETS_DIR, "ios-iphone65-2-equipo.png"),
        path.join(STORE_ASSETS_DIR, "ios-iphone65-3-alineacion.png"),
      ],
    },
    {
      displayType: "APP_IPAD_PRO_3GEN_129",
      files: [
        path.join(STORE_ASSETS_DIR, "ios-ipad-1-liga.png"),
        path.join(STORE_ASSETS_DIR, "ios-ipad-2-equipo.png"),
        path.join(STORE_ASSETS_DIR, "ios-ipad-3-alineacion.png"),
      ],
    },
    {
      displayType: "APP_IPAD_PRO_129",
      files: [
        path.join(STORE_ASSETS_DIR, "ios-ipad-1-liga.png"),
        path.join(STORE_ASSETS_DIR, "ios-ipad-2-equipo.png"),
        path.join(STORE_ASSETS_DIR, "ios-ipad-3-alineacion.png"),
      ],
    },
  ];

  const setsRes = await ascRequest(
    "GET",
    `/appStoreVersionLocalizations/${versionLocId}/appScreenshotSets?include=appScreenshots&limit=50`
  );
  const setsByType = new Map((setsRes.data || []).map((s) => [s.attributes.screenshotDisplayType, s]));
  const shotsById = new Map((setsRes.included || []).map((i) => [i.id, i]));

  for (const group of displaySets) {
    const validFiles = group.files.filter((f) => fs.existsSync(f));
    if (!validFiles.length) continue;

    let setObj = setsByType.get(group.displayType);
    if (!setObj) {
      if (opts.dryRun) {
        console.log(`  [dry-run] Would create screenshot set ${locale}/${group.displayType}`);
        continue;
      }
      try {
        const created = await ascRequest("POST", "/appScreenshotSets", {
          data: {
            type: "appScreenshotSets",
            attributes: { screenshotDisplayType: group.displayType },
            relationships: {
              appStoreVersionLocalization: {
                data: { type: "appStoreVersionLocalizations", id: versionLocId },
              },
            },
          },
        });
        setObj = created.data;
      } catch (err) {
        console.warn(`  ! Skipped ${locale}/${group.displayType}: ${err.message}`);
        continue;
      }
    }

    const existingIds = ((setObj.relationships && setObj.relationships.appScreenshots && setObj.relationships.appScreenshots.data) || []).map((d) => d.id);
    const existingShots = existingIds.map((id) => shotsById.get(id)).filter(Boolean);
    const localChecksums = validFiles.map((f) => md5File(f));

    const unchanged =
      existingShots.length === validFiles.length &&
      existingShots.every((s, idx) => s.attributes && s.attributes.sourceFileChecksum === localChecksums[idx]);

    if (unchanged) {
      console.log(`  = Screenshots [${locale}/${group.displayType}] unchanged (${validFiles.length})`);
      continue;
    }

    if (opts.dryRun) {
      console.log(`  [dry-run] Would upload ${validFiles.length} screenshots to [${locale}/${group.displayType}]`);
      continue;
    }

    for (const oldId of existingIds) {
      await ascRequest("DELETE", `/appScreenshots/${oldId}`);
    }

    for (let i = 0; i < validFiles.length; i++) {
      const filePath = validFiles[i];
      const buf = fs.readFileSync(filePath);
      const reserve = await ascRequest("POST", "/appScreenshots", {
        data: {
          type: "appScreenshots",
          attributes: {
            fileName: path.basename(filePath),
            fileSize: buf.length,
          },
          relationships: {
            appScreenshotSet: { data: { type: "appScreenshotSets", id: setObj.id } },
          },
        },
      });
      const shotId = reserve.data.id;
      for (const op of reserve.data.attributes.uploadOperations || []) {
        const chunk = buf.subarray(op.offset, op.offset + op.length);
        const opHeaders = {};
        for (const h of op.requestHeaders || []) opHeaders[h.name] = h.value;
        const putRes = await fetch(op.url, { method: op.method || "PUT", headers: opHeaders, body: chunk });
        if (!putRes.ok) {
          throw new Error(`Screenshot chunk upload failed HTTP ${putRes.status}`);
        }
      }
      await ascRequest("PATCH", `/appScreenshots/${shotId}`, {
        data: {
          type: "appScreenshots",
          id: shotId,
          attributes: {
            uploaded: true,
            sourceFileChecksum: localChecksums[i],
          },
        },
      });
    }
    console.log(`  ✓ Uploaded ${validFiles.length} screenshots [${locale}/${group.displayType}]`);
  }
}

async function uploadIpaToAsc(appId, ipaPath, versionString, buildString) {
  const buf = fs.readFileSync(ipaPath);
  const uploadRes = await ascRequest("POST", "/buildUploads", {
    data: {
      type: "buildUploads",
      attributes: {
        cfBundleShortVersionString: String(versionString),
        cfBundleVersion: String(buildString),
        platform: "IOS",
      },
      relationships: {
        app: { data: { type: "apps", id: appId } },
      },
    },
  });
  const buildUploadId = uploadRes.data.id;
  const fileRes = await ascRequest("POST", "/buildUploadFiles", {
    data: {
      type: "buildUploadFiles",
      attributes: {
        assetType: "ASSET",
        fileName: path.basename(ipaPath),
        fileSize: buf.length,
        uti: "com.apple.ipa",
      },
      relationships: {
        buildUpload: { data: { type: "buildUploads", id: buildUploadId } },
      },
    },
  });
  const fileId = fileRes.data.id;
  for (const op of fileRes.data.attributes.uploadOperations || []) {
    const chunk = buf.subarray(op.offset, op.offset + op.length);
    const headers = {};
    for (const h of op.requestHeaders || []) headers[h.name] = h.value;
    const putRes = await fetch(op.url, { method: op.method || "PUT", headers, body: chunk });
    if (!putRes.ok) {
      throw new Error(`IPA chunk upload failed HTTP ${putRes.status}`);
    }
  }
  await ascRequest("PATCH", `/buildUploadFiles/${fileId}`, {
    data: {
      type: "buildUploadFiles",
      id: fileId,
      attributes: { uploaded: true },
    },
  });
  console.log(`  ✓ IPA uploaded to App Store Connect (buildUploadId=${buildUploadId})`);
}

async function syncAppStoreConnect(meta, opts) {
  console.log("\n=== APPLE APP STORE CONNECT API ===");
  const appId = meta.ascAppId;
  const appData = await ascRequest("GET", `/apps/${appId}?include=appInfos,appStoreVersions`);
  const included = appData.included || [];
  const EDITABLE_STATES = new Set([
    "PREPARE_FOR_SUBMISSION",
    "DEVELOPER_REJECTED",
    "REJECTED",
    "METADATA_REJECTED",
    "WAITING_FOR_REVIEW",
    "INVALID_BINARY",
  ]);
  const appInfos = included.filter((x) => x.type === "appInfos");
  const appInfo =
    appInfos.find((x) => x.attributes && EDITABLE_STATES.has(x.attributes.appStoreState)) ||
    appInfos.find((x) => x.attributes && x.attributes.appStoreState !== "READY_FOR_SALE") ||
    appInfos[0];
  const versionObj = included.find(
    (x) => x.type === "appStoreVersions" && x.attributes && EDITABLE_STATES.has(x.attributes.appStoreState)
  );

  if (!appInfo || !versionObj) {
    throw new Error("Missing editable appInfo or appStoreVersion in App Store Connect");
  }
  console.log(`App ${appId} | Version ${versionObj.attributes.versionString} (${versionObj.id})`);

  // 1. Sync AppInfoLocalizations (es-ES, en-US)
  const infoLocsRes = await ascRequest("GET", `/appInfos/${appInfo.id}/appInfoLocalizations?limit=50`);
  const infoLocsByLocale = new Map((infoLocsRes.data || []).map((l) => [l.attributes.locale, l]));
  for (const [locale, loc] of Object.entries(meta.locales)) {
    const attrs = {
      name: loc.title,
      subtitle: loc.subtitle,
      privacyPolicyUrl: meta.privacyPolicyUrl,
    };
    const existing = infoLocsByLocale.get(locale);
    if (opts.dryRun) {
      console.log(`  [dry-run] AppInfoLocalization [${locale}]`);
      continue;
    }
    if (existing) {
      await ascRequest("PATCH", `/appInfoLocalizations/${existing.id}`, {
        data: { type: "appInfoLocalizations", id: existing.id, attributes: attrs },
      });
    } else {
      await ascRequest("POST", "/appInfoLocalizations", {
        data: {
          type: "appInfoLocalizations",
          attributes: { locale, ...attrs },
          relationships: { appInfo: { data: { type: "appInfos", id: appInfo.id } } },
        },
      });
    }
    console.log(`  ✓ AppInfoLocalization synced [${locale}]`);
  }

  // 2. Sync AppStoreVersionLocalizations + Screenshots
  const vLocsRes = await ascRequest("GET", `/appStoreVersions/${versionObj.id}/appStoreVersionLocalizations?limit=50`);
  const vLocsByLocale = new Map((vLocsRes.data || []).map((l) => [l.attributes.locale, l]));
  for (const [locale, loc] of Object.entries(meta.locales)) {
    const attrs = {
      description: loc.fullDescription,
      promotionalText: loc.promotionalText,
      keywords: loc.keywords,
      supportUrl: meta.supportUrl,
      marketingUrl: meta.marketingUrl,
    };
    let vLoc = vLocsByLocale.get(locale);
    if (opts.dryRun) {
      console.log(`  [dry-run] VersionLocalization [${locale}]`);
    } else if (vLoc) {
      await ascRequest("PATCH", `/appStoreVersionLocalizations/${vLoc.id}`, {
        data: { type: "appStoreVersionLocalizations", id: vLoc.id, attributes: attrs },
      });
      console.log(`  ✓ VersionLocalization updated [${locale}]`);
    } else {
      const created = await ascRequest("POST", "/appStoreVersionLocalizations", {
        data: {
          type: "appStoreVersionLocalizations",
          attributes: { locale, ...attrs },
          relationships: { appStoreVersion: { data: { type: "appStoreVersions", id: versionObj.id } } },
        },
      });
      vLoc = created.data;
      console.log(`  ✓ VersionLocalization created [${locale}]`);
    }

    if (vLoc && !opts.textOnly) {
      await syncAscScreenshots(vLoc.id, locale, opts);
    }
  }

  // 3. Sync App Review Details using contact details from existing ASC app if needed
  let contact = {
    contactFirstName: "Oscar",
    contactLastName: "Gardiazabal",
    contactEmail: meta.contactEmail,
    contactPhone: process.env.ASC_CONTACT_PHONE || "",
  };
  if (!contact.contactPhone) {
    try {
      const refRes = await ascRequest(
        "GET",
        `/apps/${REFERENCE_ASC_APP_ID}/appStoreVersions?limit=5&include=appStoreReviewDetail`
      );
      const refDetail = (refRes.included || []).find((x) => x.type === "appStoreReviewDetails");
      if (refDetail && refDetail.attributes) {
        contact = {
          contactFirstName: refDetail.attributes.contactFirstName || contact.contactFirstName,
          contactLastName: refDetail.attributes.contactLastName || contact.contactLastName,
          contactEmail: meta.contactEmail || refDetail.attributes.contactEmail,
          contactPhone: refDetail.attributes.contactPhone || "",
        };
      }
    } catch (_) {}
  }

  if (contact.contactPhone && !opts.dryRun) {
    let reviewDetail = null;
    try {
      const rdRes = await ascRequest("GET", `/appStoreVersions/${versionObj.id}/appStoreReviewDetail`);
      reviewDetail = rdRes && rdRes.data;
    } catch (_) {}

    const rdAttrs = {
      contactFirstName: contact.contactFirstName,
      contactLastName: contact.contactLastName,
      contactPhone: contact.contactPhone,
      contactEmail: contact.contactEmail,
      demoAccountRequired: false,
      notes: meta.reviewNotes,
    };

    if (reviewDetail && reviewDetail.id) {
      await ascRequest("PATCH", `/appStoreReviewDetails/${reviewDetail.id}`, {
        data: { type: "appStoreReviewDetails", id: reviewDetail.id, attributes: rdAttrs },
      });
    } else {
      await ascRequest("POST", "/appStoreReviewDetails", {
        data: {
          type: "appStoreReviewDetails",
          attributes: rdAttrs,
          relationships: { appStoreVersion: { data: { type: "appStoreVersions", id: versionObj.id } } },
        },
      });
    }
    console.log("  ✓ AppStoreReviewDetail synced");
  } else if (!contact.contactPhone) {
    console.warn("  ! Skipped AppStoreReviewDetail: contactPhone not set");
  }

  // 4. Optional IPA upload
  if (opts.ipa && !opts.dryRun) {
    if (!fs.existsSync(opts.ipa)) {
      throw new Error(`IPA file not found: ${opts.ipa}`);
    }
    await uploadIpaToAsc(appId, opts.ipa, opts.version, opts.build);
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const meta = JSON.parse(fs.readFileSync(METADATA_PATH, "utf8"));

  if (opts.play) {
    await syncGooglePlay(meta, opts);
  }
  if (opts.apple) {
    await syncAppStoreConnect(meta, opts);
  }
  console.log("\nAll requested store API sync tasks finished.");
}

main().catch((err) => {
  console.error("\nStore sync failed:", err.message || err);
  process.exit(1);
});
