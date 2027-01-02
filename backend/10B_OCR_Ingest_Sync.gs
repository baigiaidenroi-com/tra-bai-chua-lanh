// =========================================================================
// FILE: 10B_OCR_Ingest_Sync.gs | S16 v3.65 — GD3 OCR INGEST & DRIVE SYNC
// MO TA: 1. Luu MANIFEST.json tung job vao Drive S16_INGEST_JOBS/<JobID>/.
//        2. Duy tri S16_INGEST_JOBS/INDEX.json (40 job gan nhat, Zero-DOM-Text).
//        3. Luu S16_INGEST_JOBS/MANIFEST_SYNC.json doi chieu kho TS10.
//        4. 100% chi Admin T11, co Mutex lock, khong doi COL_MAP Sheet.
// =========================================================================

var OcrIngestS16 = (function () {
  var ROOT_INGEST_DIR = 'S16_INGEST_JOBS';
  var INDEX_FILE = 'INDEX.json';
  var MANIFEST_SYNC_FILE = 'MANIFEST_SYNC.json';
  var KEY_HUB_FILE = 'KEY_HUB_STATUS.json';
  var MAX_INDEX_JOBS = 40;

  function getIngestRoot_() {
    return CoreHub.getOrCreateFolder(CoreHub.getRootFolder(), ROOT_INGEST_DIR);
  }

  function readJsonFile_(folder, name, fallback) {
    try {
      var it = folder.getFilesByName(name);
      if (!it.hasNext()) return fallback;
      var txt = it.next().getBlob().getDataAsString('UTF-8');
      return CoreHub.safeJsonParse(txt, fallback);
    } catch (e) {
      return fallback;
    }
  }

  function writeJsonFile_(folder, name, obj) {
    var it = folder.getFilesByName(name);
    while (it.hasNext()) {
      try { it.next().setTrashed(true); } catch (e) {}
    }
    var raw = JSON.stringify(obj || {}, null, 2);
    return folder.createFile(name, raw);
  }

  function safeJobId_(raw) {
    var clean = String(raw || '').trim().replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 64);
    if (clean.length < 3) clean = 'JOB_' + CoreHub.todayKeyCompact() + '_' + String(Date.now()).slice(-4);
    return clean;
  }

  function clampNum_(v, lo, hi, defVal) {
    var n = Number(v);
    if (!isFinite(n)) return defVal;
    return Math.max(lo, Math.min(hi, Math.round(n)));
  }

  function sanitizeJobRecord_(rawJob, jobId, driveUrl) {
    var j = (rawJob && typeof rawJob === 'object') ? rawJob : {};
    var aud = (j.audit5Gates && typeof j.audit5Gates === 'object') ? j.audit5Gates : {};
    var cst = (j.citationStats && typeof j.citationStats === 'object') ? j.citationStats : {};
    var qst = (j.qualityStats && typeof j.qualityStats === 'object') ? j.qualityStats : {};
    var spx = (j.splitDocx && typeof j.splitDocx === 'object') ? j.splitDocx : {};
    var statusRaw = String(j.status || 'DONE').toUpperCase();
    var okStatuses = { QUEUED: 1, RUNNING: 1, DONE: 1, PARTIAL: 1, ERROR: 1 };
    return {
      jobId: jobId,
      sourceName: String(j.sourceName || 'benchmark_input').slice(0, 120),
      mode: String(j.mode || 'HYBRID').slice(0, 64),
      status: okStatuses[statusRaw] ? statusRaw : 'DONE',
      phase: clampNum_(j.phase, 1, 4, 4),
      step: String(j.step || 'Hoàn tất đồng bộ').slice(0, 100),
      pct: (statusRaw === 'DONE') ? 100 : (statusRaw === 'ERROR' ? 0 : Math.min(99, clampNum_(j.pct, 0, 99, 50))),
      batchesDone: clampNum_(j.batchesDone, 0, 9999, 0),
      batchesTotal: clampNum_(j.batchesTotal, 0, 9999, 0),
      pagesDone: clampNum_(j.pagesDone, 0, 99999, 0),
      pagesTotal: clampNum_(j.pagesTotal, 0, 99999, 0),
      etaSec: clampNum_(j.etaSec, 0, 86400, 0),
      filesCount: clampNum_(j.filesCount, 0, 500, 0),
      uniqueQuestions: clampNum_(j.uniqueQuestions, 0, 50000, 0),
      underlineCount: clampNum_(j.underlineCount, 0, 50000, 0),
      ts10Ready: clampNum_(j.ts10Ready, 0, 50000, 0),
      ts10Review: clampNum_(j.ts10Review, 0, 50000, 0),
      audit5Gates: {
        passed: clampNum_(aud.passed, 0, 50000, 0),
        failed: clampNum_(aud.failed, 0, 50000, 0),
        passRatePct: clampNum_(aud.passRatePct, 0, 100, 0)
      },
      citationStats: {
        officialCited: clampNum_(cst.officialCited, 0, 50000, 0),
        unofficialBlank: clampNum_(cst.unofficialBlank, 0, 50000, 0),
        listeningFlagged: clampNum_(cst.listeningFlagged, 0, 50000, 0),
        occludedFlagged: clampNum_(cst.occludedFlagged, 0, 50000, 0)
      },
      qualityStats: {
        edFixed: clampNum_(qst.edFixed, 0, 50000, 0),
        stressFixed: clampNum_(qst.stressFixed, 0, 50000, 0),
        vowelFixed: clampNum_(qst.vowelFixed, 0, 50000, 0),
        crosscheckFixed: clampNum_(qst.crosscheckFixed, 0, 50000, 0)
      },
      splitDocx: {
        byTopic: clampNum_(spx.byTopic, 0, 100, 0),
        bySource: clampNum_(spx.bySource, 0, 500, 0)
      },
      failedCount: clampNum_(j.failedCount, 0, 500, 0),
      errorSummary: CoreHub.scrubSecrets(String(j.errorSummary || '')).slice(0, 360),
      driveUrl: String(driveUrl || ''),
      artifactsDriveUrl: String(j.artifactsDriveUrl || '').slice(0, 300),
      artifacts: Array.isArray(j.artifacts) ? j.artifacts.slice(0, 40) : [],
      updatedAtVN: CoreHub.formatDateVN(new Date(), true)
    };
  }

  function saveJobSnapshot(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) {
      return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị để đồng bộ Xưởng OCR!' };
    }
    var lockGrade = CoreHub.normalizeGrade(grade || 'SANDBOX');
    return CoreHub.withGradeLock(lockGrade, function () {
      var rootDir = getIngestRoot_();
      var rawJob = params.job || params.manifest || {};
      var jobId = safeJobId_(params.jobId || rawJob.jobId);
      var jobDir = CoreHub.getOrCreateFolder(rootDir, jobId);
      var driveUrl = jobDir.getUrl ? jobDir.getUrl() : '';
      var rec = sanitizeJobRecord_(rawJob, jobId, driveUrl);

      writeJsonFile_(jobDir, 'MANIFEST.json', rec);

      var idxObj = readJsonFile_(rootDir, INDEX_FILE, { version: 'S16_INGEST_INDEX_V1', jobs: [] });
      var list = Array.isArray(idxObj.jobs) ? idxObj.jobs : [];
      var filtered = list.filter(function (x) { return x && x.jobId !== jobId; });
      filtered.unshift(rec);
      if (filtered.length > MAX_INDEX_JOBS) filtered = filtered.slice(0, MAX_INDEX_JOBS);

      var newIdx = {
        version: 'S16_INGEST_INDEX_V1',
        updatedAtVN: rec.updatedAtVN,
        totalJobs: filtered.length,
        jobs: filtered
      };
      writeJsonFile_(rootDir, INDEX_FILE, newIdx);
      return {
        status: 'ok',
        jobId: jobId,
        driveUrl: driveUrl,
        rootDriveUrl: rootDir.getUrl ? rootDir.getUrl() : '',
        totalJobs: filtered.length,
        job: rec
      };
    });
  }

  function syncManifestSnapshot(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) {
      return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị để đồng bộ Manifest TS10!' };
    }
    var lockGrade = CoreHub.normalizeGrade(grade || 'SANDBOX');
    return CoreHub.withGradeLock(lockGrade, function () {
      var rootDir = getIngestRoot_();
      var mf = (params.manifest && typeof params.manifest === 'object') ? params.manifest : {};
      var rawM9 = (mf.matrix_9x3 && typeof mf.matrix_9x3 === 'object') ? mf.matrix_9x3 : {};
      var m9 = {};
      ['01', '02', '03', '04', '05', '06', '07', '08', '09'].forEach(function (tid) {
        var r = rawM9[tid];
        if (r && typeof r === 'object') {
          m9[tid] = {
            lv1: clampNum_(r.lv1, 0, 50000, 0),
            lv2: clampNum_(r.lv2, 0, 50000, 0),
            lv3: clampNum_(r.lv3, 0, 50000, 0),
            total: clampNum_(r.total, 0, 150000, 0)
          };
        }
      });
      var led = Array.isArray(mf.files_ledger) ? mf.files_ledger.slice(-20) : [];
      var snap = {
        version: String(mf.version || 'TS10_MANIFEST_V1').slice(0, 40),
        updated_at: String(mf.updated_at || CoreHub.formatDateVN(new Date(), true)).slice(0, 40),
        syncedAtVN: CoreHub.formatDateVN(new Date(), true),
        source: String(params.source || 'LOCAL_OCR_STUDIO').slice(0, 60),
        total_questions: clampNum_(mf.total_questions, 0, 500000, 0),
        q_hashes_count: clampNum_(mf.q_hashes_count, 0, 500000, 0),
        matrix_9x3: m9,
        recentLedger: led.map(function (r) {
          return {
            file: String((r && r.file) || '').slice(0, 120),
            status: String((r && r.status) || '').slice(0, 24),
            added: clampNum_(r && r.added, 0, 50000, 0),
            duplicates: clampNum_(r && r.duplicates, 0, 50000, 0),
            errors: clampNum_(r && r.errors, 0, 50000, 0),
            time: String((r && r.time) || '').slice(0, 24)
          };
        })
      };
      var f = writeJsonFile_(rootDir, MANIFEST_SYNC_FILE, snap);
      return {
        status: 'ok',
        rootDriveUrl: rootDir.getUrl ? rootDir.getUrl() : '',
        fileUrl: f && f.getUrl ? f.getUrl() : '',
        manifestSync: snap
      };
    });
  }


  function syncKeyHubSummary(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) {
      return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị để đồng bộ trạng thái Key Hub!' };
    }
    var lockGrade = CoreHub.normalizeGrade(grade || 'SANDBOX');
    return CoreHub.withGradeLock(lockGrade, function () {
      var rootDir = getIngestRoot_();
      var raw = (params.summary && typeof params.summary === 'object') ? params.summary : {};
      var inKeys = Array.isArray(raw.keys) ? raw.keys.slice(0, 60) : [];
      var inMods = Array.isArray(raw.models) ? raw.models.slice(0, 12) : [];
      var snap = {
        schema: 'S16_KEY_HUB_CLOUD_SUMMARY_V1',
        syncedAtVN: CoreHub.formatDateVN(new Date(), true),
        last_probe_at: String(raw.last_probe_at || '').slice(0, 40),
        total_keys: clampNum_(raw.total_keys, 0, 200, inKeys.length),
        enabled_keys: clampNum_(raw.enabled_keys, 0, 200, 0),
        gemini_enabled: clampNum_(raw.gemini_enabled, 0, 200, 0),
        groq_enabled: clampNum_(raw.groq_enabled, 0, 200, 0),
        groq_alive: clampNum_(raw.groq_alive, 0, 200, 0),
        models: inMods.map(function (m) {
          return {
            id: String((m && m.id) || '').slice(0, 64),
            label: String((m && m.label) || '').slice(0, 24),
            tier: String((m && m.tier) || '').slice(0, 16),
            alive: clampNum_(m && m.alive, 0, 200, 0),
            total: clampNum_(m && m.total, 0, 200, 0)
          };
        }),
        keys: inKeys.map(function (k, idx) {
          var mk = String((k && k.masked_key) || '').slice(0, 24);
          if (/^(AIza|gsk_|AQ\.)/.test(mk) && mk.indexOf('...') === -1) mk = mk.slice(0, 6) + '...' + mk.slice(-4);
          return {
            index: clampNum_(k && k.index, 1, 200, idx + 1),
            email: String((k && k.email) || '').slice(0, 80),
            masked_key: mk,
            kind: String((k && k.kind) || 'OTHER').slice(0, 20),
            enabled: !(k && k.enabled === false),
            uses: clampNum_(k && k.uses, 0, 999999, 0),
            alive_count: clampNum_(k && k.alive_count, 0, 20, 0),
            total_models: clampNum_(k && k.total_models, 1, 20, 1)
          };
        })
      };
      writeJsonFile_(rootDir, KEY_HUB_FILE, snap);
      return { status: 'ok', keyHubSummary: snap };
    });
  }

  function listJobs(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) {
      return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị để xem Xưởng OCR!' };
    }
    var rootDir = getIngestRoot_();
    var idxObj = readJsonFile_(rootDir, INDEX_FILE, { version: 'S16_INGEST_INDEX_V1', jobs: [] });
    var syncObj = readJsonFile_(rootDir, MANIFEST_SYNC_FILE, null);
    var khObj = readJsonFile_(rootDir, KEY_HUB_FILE, null);
    var jobs = Array.isArray(idxObj.jobs) ? idxObj.jobs : [];
    return {
      status: 'ok',
      rootDriveUrl: rootDir.getUrl ? rootDir.getUrl() : '',
      updatedAtVN: idxObj.updatedAtVN || '',
      totalJobs: jobs.length,
      jobs: jobs,
      manifestSync: syncObj,
      keyHubSummary: khObj
    };
  }

  var ROOT_CP_VAULT_DIR = 'S16_OCR_CHECKPOINTS_VAULT';
  var MAX_CP_B64_CHARS = 260000;
  var SAFE_KEY_RX = /^[A-Za-z0-9_.-]{4,80}$/;
  var SAFE_DELTA_RX = /^delta_(ocr|ext)_[0-9]{4}_[0-9a-f]{8}\.jsonl\.gz\.b64$/;

  function getCpVaultRoot_() {
    return CoreHub.getOrCreateFolder(CoreHub.getRootFolder(), ROOT_CP_VAULT_DIR);
  }

  function pushCpDelta(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị để đồng bộ Checkpoint Vault!' };
    var fk = String(params.fileKey || '').trim(), dn = String(params.deltaName || '').trim();
    var b64 = String(params.gzipB64 || '').trim(), sha = String(params.sha256 || '').trim().toLowerCase();
    if (!SAFE_KEY_RX.test(fk) || !SAFE_DELTA_RX.test(dn)) return { status: 'error', message: 'Tên fileKey hoặc deltaName không hợp lệ!' };
    if (!b64 || b64.length > MAX_CP_B64_CHARS || !/^[A-Za-z0-9+/=\r\n]+$/.test(b64)) return { status: 'error', message: 'Lát Delta vượt trần 180KB Gzip hoặc sai Base64!' };
    if (!/^[0-9a-f]{16,64}$/.test(sha)) return { status: 'error', message: 'Thiếu checksum SHA-256 hợp lệ!' };
    var lockGrade = CoreHub.normalizeGrade(grade || 'SANDBOX');
    return CoreHub.withGradeLock(lockGrade, function () {
      var vRoot = getCpVaultRoot_(), fDir = CoreHub.getOrCreateFolder(vRoot, fk);
      var it = fDir.getFilesByName(dn);
      var already = it.hasNext();
      if (!already) fDir.createFile(dn, b64);
      var meta = (params.meta && typeof params.meta === 'object') ? params.meta : {};
      var mf = readJsonFile_(fDir, 'MANIFEST.json', { version: 'S16_CP_VAULT_V1', fileKey: fk, deltas: [] });
      if (!Array.isArray(mf.deltas)) mf.deltas = [];
      if (!mf.deltas.some(function (x) { return x && x.deltaName === dn; })) {
        mf.deltas.push({
          deltaName: dn, kind: String(meta.kind || 'ocr').slice(0, 8),
          sha256: sha, lineCount: clampNum_(meta.lineCount, 0, 50000, 0),
          b64Bytes: b64.length, uploadedAtVN: CoreHub.formatDateVN(new Date(), true)
        });
      }
      if (meta.fileName) mf.fileName = String(meta.fileName).slice(0, 120);
      if (meta.fileSha256) mf.fileSha256 = String(meta.fileSha256).slice(0, 64);
      if (meta.chunkingSig) mf.chunkingSig = String(meta.chunkingSig).slice(0, 48);
      mf.updatedAtVN = CoreHub.formatDateVN(new Date(), true);
      mf.totalDeltas = mf.deltas.length;
      writeJsonFile_(fDir, 'MANIFEST.json', mf);
      return { status: 'ok', fileKey: fk, deltaName: dn, alreadyExists: already, totalDeltas: mf.totalDeltas, driveUrl: fDir.getUrl ? fDir.getUrl() : '' };
    });
  }

  function getCpManifest(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị để đọc Checkpoint Vault!' };
    var fk = String(params.fileKey || '').trim(), vRoot = getCpVaultRoot_();
    if (!fk) return { status: 'ok', rootDriveUrl: vRoot.getUrl ? vRoot.getUrl() : '', vaultDir: ROOT_CP_VAULT_DIR };
    if (!SAFE_KEY_RX.test(fk)) return { status: 'error', message: 'fileKey không hợp lệ!' };
    var itDir = vRoot.getFoldersByName(fk);
    if (!itDir.hasNext()) return { status: 'ok', exists: false, fileKey: fk, manifest: { fileKey: fk, deltas: [] } };
    var fDir = itDir.next();
    var mf = readJsonFile_(fDir, 'MANIFEST.json', { version: 'S16_CP_VAULT_V1', fileKey: fk, deltas: [] });
    return { status: 'ok', exists: true, fileKey: fk, manifest: mf, driveUrl: fDir.getUrl ? fDir.getUrl() : '' };
  }

  function pullCpDelta(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị để tải lát Checkpoint!' };
    var fk = String(params.fileKey || '').trim(), dn = String(params.deltaName || '').trim();
    if (!SAFE_KEY_RX.test(fk) || !SAFE_DELTA_RX.test(dn)) return { status: 'error', message: 'fileKey hoặc deltaName không hợp lệ!' };
    var vRoot = getCpVaultRoot_(), itDir = vRoot.getFoldersByName(fk);
    if (!itDir.hasNext()) return { status: 'error', message: 'Không thấy thư mục Checkpoint trên Drive.' };
    var fDir = itDir.next(), itF = fDir.getFilesByName(dn);
    if (!itF.hasNext()) return { status: 'error', message: 'Không thấy lát Delta trên Drive.' };
    var b64 = itF.next().getBlob().getDataAsString('UTF-8');
    var mf = readJsonFile_(fDir, 'MANIFEST.json', { deltas: [] });
    var rec = (mf.deltas || []).find(function (x) { return x && x.deltaName === dn; }) || {};
    return { status: 'ok', fileKey: fk, deltaName: dn, gzipB64: b64, sha256: rec.sha256 || '' };
  }


  function pushOcrArtifact(grade, params) {
    if (!S16Security.isAdmin(params.adminToken)) return { status: 'error', authRequired: true, message: 'Cần quyền Quản trị để tải file hoàn thiện lên Drive!' };
    var jobId = safeJobId_(params.jobId), rawName = String(params.fileName || '').trim();
    var safeName = rawName.replace(/[^A-Za-z0-9_.\-\u00C0-\u024F\u1E00-\u1EFF ]+/g, '_').trim().slice(0, 96);
    var b64 = String(params.contentB64 || '').trim(), kind = String(params.kind || 'DOCX').toUpperCase().slice(0, 12);
    if (!safeName || !/\.(docx|md|pdf|json|txt)$/i.test(safeName)) return { status: 'error', message: 'Định dạng file không hỗ trợ (.docx/.md/.pdf/.json/.txt)!' };
    if (!b64 || b64.length > 1400000 || !/^[A-Za-z0-9+/=\r\n]+$/.test(b64)) return { status: 'error', message: 'File vượt giới hạn 1MB Base64/lần đẩy!' };
    var mimeMap = { '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.pdf': 'application/pdf', '.md': 'text/markdown', '.json': 'application/json', '.txt': 'text/plain' };
    var extM = (safeName.match(/\.[a-z0-9]+$/i) || ['.txt'])[0].toLowerCase();
    var lockGrade = CoreHub.normalizeGrade(grade || 'SANDBOX');
    return CoreHub.withGradeLock(lockGrade, function () {
      var root = getIngestRoot_(), jobDir = CoreHub.getOrCreateFolder(root, jobId);
      var artDir = CoreHub.getOrCreateFolder(jobDir, 'HOAN_THIEN');
      var oldIt = artDir.getFilesByName(safeName);
      while (oldIt.hasNext()) { try { oldIt.next().setTrashed(true); } catch (e) {} }
      var bytes = Utilities.base64Decode(b64);
      var blob = Utilities.newBlob(bytes, mimeMap[extM] || 'application/octet-stream', safeName);
      var f = artDir.createFile(blob);
      var fUrl = f.getUrl ? f.getUrl() : '', dirUrl = artDir.getUrl ? artDir.getUrl() : '';
      var sizeKb = Math.max(1, Math.round((bytes.length || b64.length * 0.75) / 1024));
      var entry = { name: safeName, kind: kind, sizeKb: sizeKb, url: fUrl, uploadedAtVN: CoreHub.formatDateVN(new Date(), true) };
      var mf = readJsonFile_(jobDir, 'MANIFEST.json', { jobId: jobId, artifacts: [] });
      mf.artifactsDriveUrl = dirUrl;
      mf.artifacts = (Array.isArray(mf.artifacts) ? mf.artifacts : []).filter(function (x) { return x && x.name !== safeName; });
      mf.artifacts.push(entry); mf.artifacts = mf.artifacts.slice(-40);
      writeJsonFile_(jobDir, 'MANIFEST.json', mf);
      var idxObj = readJsonFile_(root, INDEX_FILE, { version: 'S16_INGEST_V1', jobs: [] });
      (idxObj.jobs || []).forEach(function (j) {
        if (j && j.jobId === jobId) { j.artifactsDriveUrl = dirUrl; j.artifacts = mf.artifacts; }
      });
      idxObj.updatedAtVN = CoreHub.formatDateVN(new Date(), true);
      writeJsonFile_(root, INDEX_FILE, idxObj);
      return { status: 'ok', jobId: jobId, fileName: safeName, fileUrl: fUrl, artifactsDriveUrl: dirUrl, sizeKb: sizeKb };
    });
  }

  return {
    ROOT_INGEST_DIR: ROOT_INGEST_DIR,
    ROOT_CP_VAULT_DIR: ROOT_CP_VAULT_DIR,
    saveJobSnapshot: saveJobSnapshot,
    syncManifestSnapshot: syncManifestSnapshot,
    syncKeyHubSummary: syncKeyHubSummary,
    listJobs: listJobs,
    pushCpDelta: pushCpDelta,
    getCpManifest: getCpManifest,
    pullCpDelta: pullCpDelta,
    pushOcrArtifact: pushOcrArtifact
  };
})();
