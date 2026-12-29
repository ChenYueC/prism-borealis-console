(function (root) {
  'use strict';

  if (!root) return;
  const mods = root.__agPrismBorealisModules = root.__agPrismBorealisModules || {};
  const SAFE_IMG_RE = /^(?:https?:\/\/|data:image\/(?:png|jpeg|jpg|webp|gif|svg\+xml);(?:base64|utf8),|blob:)/i;
  const PRIVACY_RE = /(?:hide\s+name\s+and\s+email|隐藏姓名和邮箱|隱藏姓名與電子郵件|名前とメールを非表示|이름\s*및\s*이메일\s*숨기기)/i;
  const AVATAR_TONES = Object.freeze(['#1a73e8', '#0b8043', '#d93025', '#f29900', '#8e24aa', '#00897b']);
  let cachedStore = null;
  let cachedStoreDoc = null;
  const safe = fn => {
    try {
      return fn();
    } catch {
      return null;
    }
  };
  const OP_STEP_STATUS = new Set([1, 2, 8, 9, 11]);
  const QUESTION_TOOL_RE = /^(?:ask_question|ask_user_question|request_user_input)$/i,
    RUN_ST_MAP = {
      IDLE: 1,
      RUNNING: 2,
      CANCELING: 3,
      CANCELLING: 3,
      BUSY: 4
    },
    STEP_ST_MAP = {
      PENDING: 1,
      RUNNING: 2,
      DONE: 3,
      INVALID: 4,
      CLEARED: 5,
      CANCELED: 6,
      CANCELLED: 6,
      ERROR: 7,
      GENERATING: 8,
      WAITING: 9,
      QUEUED: 11,
      INTERRUPTED: 12
    },
    TERM_MAP = {
      ERROR: 1,
      USER_CANCELED: 2,
      USER_CANCELLED: 2,
      MAX_INVOCATIONS: 3,
      NO_TOOL_CALL: 4
    };
  const isF = v => typeof v === 'function',
    isO = v => !!(v && typeof v === 'object'),
    isA = Array.isArray,
    nE = (v, p, m) => typeof v === 'number' ? v : m[String(v || '').trim().toUpperCase().replace(p, '')] || 0,
    T = s => `[data-testid="${s}"]`,
    Ts = (...a) => a.map(T).join(','),
    ga = (e, k) => e?.getAttribute?.(k),
    qs = (e, s) => e?.querySelector?.(s),
    qa = (e, s) => e?.querySelectorAll?.(s) || [],
    RF = '__reactFiber$',
    RI = '__reactInternalInstance$';
  const normRunStatus = v => nE(v, /^CASCADE_RUN_STATUS_/, RUN_ST_MAP),
    normStepStatus = v => nE(v, /^CORTEX_STEP_STATUS_/, STEP_ST_MAP),
    normTermReason = v => nE(v, /^EXECUTOR_TERMINATION_REASON_/, TERM_MAP);
  const TK_RE = /^(?:openbrowserurl|executebrowserjavascript|capturebrowserscreenshot|clickbrowserpixel|browseraction|openbrowsersetup|confirmbrowsersetup)$/,
    AP_RE = /^(?:permission|filepermission|approvalinteraction|elicitation|mcp|deploy|runcommand|runextensioncode|sendcommandinput|readurlcontent)$/;
  const CS_KEY = 'ag-br:conv-state-cache.v1',
    CS_CAP = 96,
    csC = new Map(),
    lvM = new Map(),
    cwM = new Map(),
    bwS = new Set(),
    advM = new Map();
  let csR = null,
    lvD = null,
    lvE = null,
    lvT = 0,
    lvP = 0,
    lvPD = null,
    lvPS = null,
    exFC = new WeakMap();
  const WL_RE = /^(?:(?:waiting|awaiting|needs|pending)\s+(?:for\s+)?(?:approval|reply|answer|input|action|takeover)|等待(?:你的)?(?:批准|审批|回复|确认|输入|接管|提问)|待(?:审批|处理|确认)|需要接管|承認待[ち機]|返信待ち|入力待ち|確認待ち|승인\s*대기|응답\s*대기|입력\s*대기)$/i,
    WQ_RE = /(?:reply|answer|input|回复|提问|输入|返信|入力|응답|입력)/i,
    WT_RE = /(?:takeover|接管)/i;
  const SUBAGENT_CASE_RE = /^(?:invokeSubagent|browserSubagent|computerSubagent|swarm|swarmAdd|manageSwarm|spawnWorker)$/i,
    SUBAGENT_TOOL_RE = /^(?:invoke_subagent|browser_subagent|computer_subagent|subagent|swarm)$/i,
    BROWSER_STEP_RE = /^(?:browserSubagent|computerSubagent|openBrowserUrl|clickBrowserPixel|captureBrowserScreenshot|browser_subagent|computer_subagent|open_browser_url|click_browser_pixel|capture_browser_screenshot)$/i,
    BOARD_POST_RE = /^(?:postMessage|sendMessage|swarmBoardPost|boardPost|sendBoardMessage|post_message|send_message|board_post)$/i,
    BOARD_READ_RE = /^(?:readBoard|readSwarmBoard|getBoardMessages|boardRead|read_board|board_read)$/i,
    TIMER_STEP_RE = /^(?:schedule|swarmWait|timer|timed|waitTimer|sleep|cron|delay|swarm_wait|wait_timer)$/i,
    PLAN_STEP_RE = /^(?:updateSteps|updateFocus|askQuestion|taskBoundary|stepPlan|todoList|update_steps|update_focus|ask_question|ask_user_question|request_user_input|task_boundary|step_plan|todo_list)$/i,
    AGENT_STEP_RE = /^(?:invokeSubagent|defineSubagent|manageSubagents|mcpTool|generateImage|listResources|runWorkflow|swarm|swarmAdd|manageSwarm|spawnWorker|invoke_subagent|define_subagent|manage_subagents|mcp_tool|generate_image|list_resources|run_workflow)$/i,
    EDIT_STEP_RE = /^(?:codeAction|writeToFile|replaceFileContent|multiReplaceFileContent|editFile|writeFile|createFile|deleteFile|patchFile|applyPatch|updateArtifact|editNotebook|write_to_file|replace_file_content|multi_replace_file_content|edit_file|write_file|create_file|delete_file|patch_file|apply_patch|code_action)$/i,
    EXEC_STEP_RE = /^(?:runCommand|sendCommandInput|executeCommand|commandStatus|backgroundTask|runShell|runTests|manageTask|run_command|send_command_input|execute_command|command_status|background_task|manage_task|terminal|bash|powershell|shell)$/i,
    SEARCH_STEP_RE = /^(?:grepSearch|findByName|find|codeSearch|listDirectory|listDir|searchWeb|webSearch|searchMarketplace|geminiSearchDocs|searchDocuments|glob|grep_search|find_by_name|code_search|list_dir|list_directory|search_web|web_search|search_marketplace|gemini_search_docs|search_documents)$/i,
    READ_STEP_RE = /^(?:viewFile|viewFileOutline|viewCodeItem|viewContentChunk|readFile|readDocument|readTerminal|readUrlContent|readResource|view_file|view_file_outline|view_code_item|view_content_chunk|read_file|read_document|read_terminal|read_url_content|read_resource)$/i,
    KIND_RANK = Object.freeze({
      edit: 10,
      exec: 9,
      browser: 8,
      board_post: 7,
      board_read: 6,
      timer: 5,
      plan: 4,
      agent: 3,
      search: 2,
      read: 1
    });
  const SH_A = 'M32,7C39.8,7 46.1,9.3 49.9,11.4C51.6,12.3 52.5,14 52.5,16V30.5C52.5,43.8 42.6,52.5 34.4,56.5C32.9,57.2 31.1,57.2 29.6,56.5C21.4,52.5 11.5,43.8 11.5,30.5V16C11.5,14 12.4,12.3 14.1,11.4C17.9,9.3 24.2,7 32,7Z';
  const CI_A = 'M57,32A25,25 0 1,1 7,32A25,25 0 1,1 57,32Z';
  const SCULPT_SPECS = Object.freeze({
    read: {
      a: 'M18.5,7H35.5C37.2,7 38.8,7.7 40,8.9L50.1,19C51.3,20.2 52,21.8 52,23.5V50.5C52,54.1 49.1,57 45.5,57H18.5C14.9,57 12,54.1 12,50.5V13.5C12,9.9 14.9,7 18.5,7Z',
      cut: 'M35,4V18.5C35,21.5 37.5,24 40.5,24H55M20.5,35H43.5M20.5,45.5H36',
      cw: 4.8
    },
    search: {
      a: 'M48,27.5A20.5,20.5 0 1,1 7,27.5A20.5,20.5 0 1,1 48,27.5ZM42.2,35.7L55.8,49.2A4.6,4.6 0 0,1 49.2,55.8L35.7,42.2Z',
      cf: [[27.5, 27.5, 12]]
    },
    edit: {
      a: 'M42.8,7.2A7.4,7.4 0 0,1 53.2,17.6L28.6,42.2C27.5,43.3 26.2,44.2 24.8,44.8L13.5,49.8C10.9,50.9 8.5,48.5 9.6,45.9L14.6,34.6C15.2,33.2 16.1,31.9 17.2,30.8Z',
      p: 'M23,51.5H51A2.8,2.8 0 0,1 51,57.1H23A2.8,2.8 0 0,1 23,51.5Z',
      cut: 'M13.5,29.5L30.5,46.5',
      cw: 4.6
    },
    exec: {
      a: 'M17,10H47C53.1,10 58,14.9 58,21V43C58,49.1 53.1,54 47,54H17C10.9,54 6,49.1 6,43V21C6,14.9 10.9,10 17,10Z',
      cut: 'M17.5,23.5L27.5,32L17.5,40.5',
      cw: 5.4,
      mp: 'M34.5,40.5H47.5',
      mw: 5.4
    },
    browser: {
      a: CI_A,
      cut: 'M5,32H59M32,5V59M32,7A13.2,25 0 0,0 32,57A13.2,25 0 0,0 32,7',
      cw: 4.1
    },
    board_post: {
      a: 'M51.2,8.4C54.4,7.3 56.7,9.6 55.6,12.8L42.8,52.4C41.7,55.8 37.1,56.3 35.3,53.1L27.2,36.8L10.9,28.7C7.7,26.9 8.2,22.3 11.6,21.2Z',
      cut: 'M25.5,38.5L44.5,19.5',
      cw: 4.8
    },
    board_read: {
      a: 'M21,9H43C50.7,9 57,15.3 57,23V33C57,40.7 50.7,47 43,47H25.2L15.4,54.8C12.7,56.9 8.8,54.8 9.2,51.4L10.4,42.8C8.2,40.1 7,36.7 7,33V23C7,15.3 13.3,9 21,9Z',
      md: [[20.5, 28, 3.6], [32, 28, 3.6], [43.5, 28, 3.6]]
    },
    timer: {
      a: CI_A,
      cut: 'M32,32L43.5,39.5',
      cw: 5,
      cf: [[32, 32, 3.3]],
      mp: 'M32,32V13.5',
      mw: 4.8
    },
    plan: {
      a: 'M26,6H38C40.8,6 43,8.2 43,11V14H45.5C50.2,14 54,17.8 54,22.5V48.5C54,53.2 50.2,57 45.5,57H18.5C13.8,57 10,53.2 10,48.5V22.5C10,17.8 13.8,14 18.5,14H21V11C21,8.2 23.2,6 26,6Z',
      cut: 'M29,30.5H44.5M29,43.5H41.5',
      cw: 5,
      cf: [[32, 13, 2.8], [20.5, 30.5, 3.2], [20.5, 43.5, 3.2]]
    },
    agent: {
      a: 'M27,13.5C29.4,24.8 38.2,33.6 49.5,36C38.2,38.4 29.4,47.2 27,58.5C24.6,47.2 15.8,38.4 4.5,36C15.8,33.6 24.6,24.8 27,13.5Z',
      p: 'M48.5,4.5C49.9,10.3 54.2,14.6 60,16C54.2,17.4 49.9,21.7 48.5,27.5C47.1,21.7 42.8,17.4 37,16C42.8,14.6 47.1,10.3 48.5,4.5Z'
    },
    waiting: {
      a: SH_A,
      md: [[21.5, 31, 3.3], [32, 31, 3.3], [42.5, 31, 3.3]]
    },
    'approval-confirmed': {
      a: SH_A,
      cut: 'M21.5,32.5L28.8,39.8L43,24.8',
      cw: 5.4
    },
    error: {
      a: CI_A,
      cut: 'M32,17.5V35',
      cw: 5.8,
      cf: [[32, 45.5, 3.4]]
    }
  });
  const SCALLOP_8 = 'M12 1.8C13.6 1.8 14.5 3.3 15.4 3.7 16.4 4.1 18.1 3.7 19.3 4.8 20.4 5.9 19.9 7.6 20.3 8.6 20.7 9.6 22.3 10.4 22.3 12 22.3 13.6 20.7 14.5 20.3 15.4 19.9 16.4 20.4 18.1 19.3 19.3 18.1 20.4 16.4 19.9 15.4 20.3 14.5 20.7 13.6 22.3 12 22.3 10.4 22.3 9.6 20.7 8.6 20.3 7.6 19.9 5.9 20.4 4.8 19.3 3.7 18.1 4.1 16.4 3.7 15.4 3.3 14.5 1.8 13.6 1.8 12 1.8 10.4 3.3 9.6 3.7 8.6 4.1 7.6 3.7 5.9 4.8 4.8 5.9 3.7 7.6 4.1 8.6 3.7 9.6 3.3 10.4 1.8 12 1.8Z',
    CC = 'currentColor',
    SW = 'stroke-width',
    SL = 'stroke-linecap';
  const TODO_SHAPES = Object.freeze({
    done: [['p', SCALLOP_8, {
      fill: CC
    }], ['p', 'M8.1 12.2L10.8 14.9 16.1 9.4', {
      stroke: '#fff',
      [SW]: 2.35,
      [SL]: 'round',
      'stroke-linejoin': 'round'
    }]],
    failed: [['r', 2, 2, 20, 20, 7.2, {
      fill: CC
    }], ['p', 'M12 7.2V13', {
      stroke: '#fff',
      [SW]: 2.2,
      [SL]: 'round'
    }], ['c', 12, 16.2, 1.25, {
      fill: '#fff'
    }]],
    in_progress: [['c', 12, 12, 8.4, {
      stroke: CC,
      [SW]: 1.85,
      opacity: 0.2
    }], ['p', 'M12 3.6A8.4 8.4 0 0 1 20.4 12', {
      stroke: CC,
      [SW]: 2.2,
      [SL]: 'round'
    }], ['p', 'M12 9.2C12.4 10.9 13.1 11.6 14.8 12 13.1 12.4 12.4 13.1 12 14.8 11.6 13.1 10.9 12.4 9.2 12 10.9 11.6 11.6 10.9 12 9.2Z', {
      fill: CC,
      opacity: 0.85
    }]],
    pending: [['r', 2.9, 2.9, 18.2, 18.2, 6, {
      stroke: CC,
      [SW]: 1.85,
      fill: CC,
      'fill-opacity': 0.06,
      opacity: 0.95
    }]],
    skipped: [['r', 2.9, 2.9, 18.2, 18.2, 6, {
      stroke: CC,
      [SW]: 1.85,
      opacity: 0.58,
      'stroke-dasharray': '4.2 3.5'
    }]]
  });
  const ERR_ST_RE = /^(?:error|failed|cancell?ed)$/i,
    ACT_ST_RE = /^(?:running|active|pending|in_progress|streaming)$/i,
    DONE_ST_RE = /^(?:done|completed|finished|skipped)$/i;
  function pickTone(s) {
    let h = 0;
    const str = String(s || 'U').toLowerCase();
    for (let i = 0; i < str.length; i++) h = h * 31 + str.charCodeAt(i) >>> 0;
    return AVATAR_TONES[h % AVATAR_TONES.length];
  }
  function computeInitials(n, e) {
    const c = String(n || '').trim(),
      p = c.split(/\s+/).filter(Boolean),
      ch = Array.from(c || String(e || 'U').trim())[0] || 'U',
      initial1 = /[a-z]/i.test(ch) ? ch.toUpperCase() : ch;
    let initials = initial1;
    if (p.length >= 2) {
      const a = Array.from(p[0])[0] || '',
        b = Array.from(p[p.length - 1])[0] || '';
      if (a && b) initials = `${a}${b}`.toUpperCase();
    } else if (c.length >= 2 && /^[a-z0-9]/i.test(c)) initials = c.slice(0, 2).toUpperCase();
    return {
      initials,
      initial1
    };
  }
  function getCachedStore(doc) {
    const d = doc || root.document;
    if (cachedStore && (!d || cachedStoreDoc === d) && isF(cachedStore.getState)) return cachedStore;
    cachedStore = cachedStoreDoc = null;
    if (!d) return null;
    const anchors = [],
      sels = [...['conversation-list-sidebar', 'overview-panel', 'settings-main-scroller', 'settings-sidebar', 'conversation-view', 'agent-input-box', 'new-conversation-button'].map(T), '[role="dialog"]', '.agy-home', '#root'];
    for (const s of sels) {
      const ls = safe(() => qa(d, s));
      if (ls) for (let j = 0; j < ls.length && anchors.length < 18; j++) anchors.push(ls[j]);
    }
    if (d.body?.firstElementChild) anchors.push(d.body.firstElementChild);
    for (const el of anchors) {
      if (!el) continue;
      const fk = (safe(() => Object.keys(el)) || []).find(s => s.startsWith(RF) || s.startsWith('__reactContainer$'));
      let f = fk ? el[fk] : null;
      if (fk?.startsWith('__reactContainer$') && f?.stateNode?.current) f = f.stateNode.current;
      for (let k = 0; f && k < 80; f = f.return, k++) {
        const st = f.memoizedProps?.store || f.memoizedProps?.value?.store;
        if (isF(st?.getState)) {
          cachedStore = st;
          cachedStoreDoc = d;
          return st;
        }
        for (let dep = f.dependencies?.firstContext; dep; dep = dep.next) {
          const ds = dep.memoizedValue?.store;
          if (isF(ds?.getState)) {
            cachedStore = ds;
            cachedStoreDoc = d;
            return ds;
          }
        }
      }
      if (el.id === 'root' && fk && el[fk]) {
        const q = [el[fk]];
        for (let v = 0; q.length && v < 120; v++) {
          const n = q.shift();
          if (!n) continue;
          const st = n.memoizedProps?.store || n.memoizedProps?.value?.store;
          if (isF(st?.getState)) {
            cachedStore = st;
            cachedStoreDoc = d;
            return st;
          }
          if (n.child) q.push(n.child);
          if (n.sibling) q.push(n.sibling);
        }
      }
    }
    return null;
  }
  function detectDomPrivacy(doc) {
    const sc = qs(doc, `${T('settings-main-scroller')},div[role="dialog"][data-ag-cs-settings-dlg="1"]`);
    if (!sc) return null;
    for (const sw of qa(sc, '[role="switch"],input[type="checkbox"]')) {
      const t = [ga(sw, 'aria-label'), ga(sw, 'title'), sw.parentElement?.textContent, sw.parentElement?.parentElement?.textContent].filter(Boolean).join(' ');
      if (PRIVACY_RE.test(t)) return !!(sw.checked === true || ga(sw, 'aria-checked') === 'true' || ga(sw, 'data-state') === 'checked' || sw.hasAttribute?.('data-checked') && ga(sw, 'data-checked') !== 'false');
    }
    return null;
  }
  function getProfile(doc) {
    const d = doc || root.document,
      st = safe(() => getCachedStore(d)?.getState?.()),
      us = isO(st?.userStatus) && st.userStatus || {};
    const rawAv = String(us.avatarUrl || us.photoUrl || us.picture || us.pictureUrl || us.profilePictureUrl || us.profileImageUrl || '').trim(),
      avatarUrl = SAFE_IMG_RE.test(rawAv) ? rawAv : '';
    const privacyHidden = !!(detectDomPrivacy(d) || us.hideNameAndEmail || us.privacyMode || st?.settings?.hideNameAndEmail || st?.preferences?.hideNameAndEmail);
    let name = String(us.name || us.displayName || us.fullName || '').trim(),
      email = String(us.email || us.userEmail || '').trim();
    if (!name && d?.querySelector) {
      const m = safe(() => String(qs(d, `${T('home-greeting')}:not(.ag-prism-hero-h1)`)?.textContent || '').trim().match(/[，,]\s*([^\s？?!！。]{1,32})[？?!！。]?$/));
      if (m?.[1]) name = m[1];
    }
    const plans = [us.userTier?.name, us.userTier?.displayName, us.planStatus?.planInfo?.displayName, us.planInfo?.displayName, us.subscriptionDisplayName, us.planStatus?.planInfo?.planName, us.planInfo?.planName, us.planName, us.tierName, us.subscriptionTier].map(v => String(v || '').trim()).filter(Boolean);
    if (privacyHidden) return {
      name: '',
      email: '',
      initials: 'U',
      initial1: 'U',
      tone: pickTone('U'),
      avatarUrl: '',
      effectiveAvatarUrl: '',
      plans,
      privacyHidden
    };
    const {
      initials,
      initial1
    } = computeInitials(name, email);
    return {
      name,
      email,
      initials,
      initial1,
      tone: pickTone(email || name || initial1),
      avatarUrl,
      effectiveAvatarUrl: avatarUrl,
      plans,
      privacyHidden
    };
  }
  function isBgSummary(s) {
    if (!isO(s)) return false;
    if (s.isBackgroundTask === true || s.kind === 'background_task') return true;
    return /background.?task/i.test(String(s.trajectoryType || s.trajectoryMetadata?.trajectoryType || ''));
  }
  const nN = v => typeof v === 'bigint' ? Number(v) : Number(v) || 0,
    isBgOnlySummary = s => {
      if (!isO(s)) return false;
      const rs = normRunStatus(s.status),
        wc = isA(s.waitingSteps) ? s.waitingSteps.length : nN(s.waitingSteps);
      return nN(s.backgroundTaskCount) > 0 && rs !== 2 && rs !== 4 && wc === 0 && !s.hasRunningSubagents && !s.hasActiveChildren;
    };
  function isSubSummaryRunning(s, aM, id) {
    if (isBgSummary(s)) return false;
    if (isO(s)) {
      if (s.killed === true || isBgOnlySummary(s)) return false;
      const rs = normRunStatus(s.status),
        wc = isA(s.waitingSteps) ? s.waitingSteps.length : nN(s.waitingSteps);
      if (rs === 2 || rs === 4 || wc > 0 || s.hasRunningSubagents || s.hasActiveChildren || s.notFullyIdle === true) return true;
    }
    return !!(aM && aM[id]);
  }
  function getSwarmLiveStats(doc) {
    const st = safe(() => getCachedStore(doc || root.document)?.getState?.());
    if (!isO(st)) return {
      cascadeId: '',
      activeCount: 0,
      totalCount: 0,
      hasRunning: false,
      activeIds: [],
      hasStore: false
    };
    const cid = String(st.conversation?.convoState?.cascadeId || st.conversation?.cascadeId || '').trim(),
      ts = isO(st.trajectorySummaries) ? st.trajectorySummaries : {},
      ix = isO(ts.indexes) ? ts.indexes : {},
      sums = isO(ts.summaries) ? ts.summaries : {};
    const aM = isO(ix.active) ? ix.active : {},
      bpA = isO(ix.byParent) ? ix.byParent : {},
      abA = isO(ix.activeSubagentsByParent) ? ix.activeSubagentsByParent : {},
      aS = new Set(),
      tS = new Set();
    const col = p => {
      const am = abA[p],
        all = bpA[p];
      if (isO(am)) for (const [k, v] of Object.entries(am)) if (v && k && k !== p && !isBgSummary(sums[k])) {
        tS.add(k);
        if (!sums[k]?.killed && !isBgOnlySummary(sums[k])) aS.add(k);
      }
      if (isO(all)) for (const [k, v] of Object.entries(all)) if (v && k && k !== p && !isBgSummary(sums[k])) {
        tS.add(k);
        if (isSubSummaryRunning(sums[k], aM, k)) aS.add(k);
      }
    };
    if (cid) col(cid);else for (const p of Object.keys(abA)) col(p);
    const pS = cid && isO(sums[cid]) ? sums[cid] : null,
      ck = cid && isO(bpA[cid]) ? Object.keys(bpA[cid]) : [],
      ak = ck.length > 0 && ck.every(k => !!sums[k]),
      pR = !!(pS && (pS.hasRunningSubagents || !ak && pS.hasActiveChildren));
    const activeCount = Math.max(aS.size, pR ? 1 : 0),
      totalCount = Math.max(tS.size, activeCount);
    return {
      cascadeId: cid,
      activeCount,
      totalCount,
      hasRunning: activeCount > 0 || pR,
      activeIds: [...aS],
      hasStore: true
    };
  }
  const {
    classifyInteractionCase,
    fFb,
    setViewPass,
    resolveCascadeStatus
  } = root.__agPrismBorealisModules.createCascadeStateUnit({
    root,
    safe,
    QUESTION_TOOL_RE,
    isF,
    isO,
    isA,
    T,
    Ts,
    ga,
    qs,
    qa,
    RF,
    RI,
    normRunStatus,
    normStepStatus,
    normTermReason,
    TK_RE,
    AP_RE,
    CS_KEY,
    CS_CAP,
    csC,
    lvM,
    cwM,
    bwS,
    advM,
    getCachedStore,
    isBgSummary,
    nN,
    isBgOnlySummary
  }, {
    get csR() {
      return csR;
    },
    set csR(nextValue) {
      csR = nextValue;
    },
    get lvD() {
      return lvD;
    },
    set lvD(nextValue) {
      lvD = nextValue;
    },
    get lvE() {
      return lvE;
    },
    set lvE(nextValue) {
      lvE = nextValue;
    },
    get lvT() {
      return lvT;
    },
    set lvT(nextValue) {
      lvT = nextValue;
    },
    get lvP() {
      return lvP;
    },
    set lvP(nextValue) {
      lvP = nextValue;
    },
    get lvPD() {
      return lvPD;
    },
    set lvPD(nextValue) {
      lvPD = nextValue;
    },
    get lvPS() {
      return lvPS;
    },
    set lvPS(nextValue) {
      lvPS = nextValue;
    },
    get exFC() {
      return exFC;
    }
  });
  const isWaitLabel = t => WL_RE.test(String(t || '').trim()),
    waitLabelKind = t => WQ_RE.test(String(t || '')) ? 'question' : WT_RE.test(String(t || '')) ? 'takeover' : 'approval';
  const resetConvStateCache = () => {
    csC.clear();
    lvM.clear();
    cwM.clear();
    bwS.clear();
    advM.clear();
    lvD = lvE = lvPD = lvPS = null;
    lvT = lvP = 0;
    csR = null;
    exFC = new WeakMap();
  };
  function classifyStepActionKind(stepCase, toolName) {
    const sc = String(stepCase || '').trim(),
      tn = String(toolName || '').trim(),
      pr = `${sc === 'generic' ? '' : sc} ${tn}`.trim();
    if (BROWSER_STEP_RE.test(sc) || BROWSER_STEP_RE.test(tn) || /^(?:browser|computer)/i.test(sc) || /^(?:browser|computer)/i.test(tn) || /(?:browser|playwright|screenshot|cdp)/i.test(pr)) return 'browser';
    if (BOARD_POST_RE.test(sc) || BOARD_POST_RE.test(tn) || /(?:post.?message|send.?message|board.?post)/i.test(pr)) return 'board_post';
    if (BOARD_READ_RE.test(sc) || BOARD_READ_RE.test(tn) || /(?:read.?board|board.?read|board.?message|swarm.?board)/i.test(pr)) return 'board_read';
    if (TIMER_STEP_RE.test(sc) || TIMER_STEP_RE.test(tn) || /(?:schedule|swarm.?wait|wait.?timer|\btimer\b|\btimed\b|\bsleep\b|\bcron\b)/i.test(pr)) return 'timer';
    if (PLAN_STEP_RE.test(sc) || PLAN_STEP_RE.test(tn) || /(?:update.?steps|update.?focus|ask.?question|ask.?user|request.?user.?input|task.?boundary|step.?plan|todo.?list)/i.test(pr)) return 'plan';
    if (READ_STEP_RE.test(sc) || READ_STEP_RE.test(tn)) return 'read';
    if (AGENT_STEP_RE.test(sc) || AGENT_STEP_RE.test(tn) || /(?:swarm|subagent|workflow|generate.?image|\bmcp[_:-]?)/i.test(pr)) return 'agent';
    if (EDIT_STEP_RE.test(sc) || EDIT_STEP_RE.test(tn) || /(?:edit|write|patch|replace|create_file|delete_file|code.?action)/i.test(pr)) return 'edit';
    if (EXEC_STEP_RE.test(sc) || EXEC_STEP_RE.test(tn) || /(?:command|terminal|shell|exec|background.?task|manage.?task|run.?tests)/i.test(pr)) return 'exec';
    if (SEARCH_STEP_RE.test(sc) || SEARCH_STEP_RE.test(tn) || /(?:grep|find|search|list.?dir|glob)/i.test(pr)) return 'search';
    return 'read';
  }
  const stepToolName = s => String(s?.metadata?.toolCall?.name || s?.toolCall?.name || s?.step?.value?.toolName || s?.step?.value?.name || s?.step?.value?.toolCall?.name || '').trim(),
    stepCaseOf = s => String(s?.step?.case || s?.case || '').trim();
  function mergeStepsActionKind(arr, fb) {
    let b = '',
      br = 0;
    for (const st of arr) {
      if (!isO(st)) continue;
      const sc = stepCaseOf(st);
      if (NON_ACT_CASE.has(sc)) continue;
      const k = classifyStepActionKind(sc, stepToolName(st)),
        rk = KIND_RANK[k] || 0;
      if (rk > br) {
        br = rk;
        b = k;
      }
    }
    return b || fb || 'read';
  }
  const groupFromActionKind = k => k === 'edit' ? 'edit' : k === 'exec' ? 'exec' : k === 'read' || k === 'search' ? 'explore' : 'agent',
    classifyStepActionGroup = (sc, tn) => groupFromActionKind(classifyStepActionKind(sc, tn));
  const isStepEnv = o => {
    if (!isO(o)) return false;
    const tn = String(o.$typeName || '');
    return tn.startsWith('exa.cortex_pb.') ? false : tn === 'gemini_coder.Step' || !!(o.metadata || o.toolCall || o.step || o.case || o.status !== void 0);
  };
  function extractStepFromProps(p) {
    if (!isO(p)) return null;
    if (isO(p.step) && isStepEnv(p.step)) return {
      step: p.step,
      groupIsRunning: !!p.isRunning
    };
    if (String(p.$typeName || '') === 'gemini_coder.Step' && (p.metadata || p.toolCall)) return {
      step: p,
      groupIsRunning: false
    };
    const a = isA(p.steps) ? p.steps : isA(p.group?.steps) ? p.group.steps : null;
    if (!a?.length) return null;
    let ch = a[a.length - 1];
    for (let i = a.length - 1; i >= 0; i--) if (OP_STEP_STATUS.has(normStepStatus(a[i]?.status))) {
      ch = a[i];
      break;
    }
    return {
      step: ch,
      steps: a,
      groupIsRunning: !!(p.isRunning || p.group?.isRunning || a.some(s => OP_STEP_STATUS.has(normStepStatus(s?.status))))
    };
  }
  function readStepFiber(el) {
    if (!isO(el)) return null;
    const an = [el],
      sa = safe(() => el.closest?.('[data-step-index]'));
    if (sa && sa !== el) an.push(sa);
    if (el.parentElement && el.parentElement !== sa) an.push(el.parentElement);
    let hit = null;
    for (let a = 0; a < an.length && !hit; a++) {
      const nd = an[a];
      if (!isO(nd)) continue;
      const ks = safe(() => Object.keys(nd)) || [];
      let f = null,
        pk = '';
      for (const k of ks) {
        if (!f && (k.startsWith(RF) || k.startsWith(RI))) f = nd[k];else if (!pk && k.startsWith('__reactProps$')) pk = k;
      }
      if (pk) hit = extractStepFromProps(nd[pk]) || extractStepFromProps(nd[pk]?.children?.props);
      for (let d = 0; !hit && f && d < 14; d++, f = f.return) hit = extractStepFromProps(f.memoizedProps) || extractStepFromProps(f.alternate?.memoizedProps);
    }
    if (!hit?.step) return null;
    const s = hit.step,
      statusCode = normStepStatus(s.status),
      rawSt = typeof s.status === 'string' ? s.status.trim() : String(s.state || '').trim();
    const isError = statusCode === 7 || statusCode === 6 || !!(s.error || s.step?.value?.error || s.metadata?.error) || ERR_ST_RE.test(rawSt),
      isWaiting = !isError && (statusCode === 9 || /^waiting$/i.test(rawSt) || !!s.isWaiting),
      isActive = !isError && !!(hit.groupIsRunning || OP_STEP_STATUS.has(statusCode) || ACT_ST_RE.test(rawSt)),
      isDone = !isActive && !isError && !isWaiting && (statusCode === 3 || statusCode === 4 || statusCode === 5 || statusCode === 12 || DONE_ST_RE.test(rawSt));
    const stepCase = stepCaseOf(s),
      toolName = stepToolName(s),
      isSubagent = SUBAGENT_CASE_RE.test(stepCase) || SUBAGENT_TOOL_RE.test(toolName),
      sk = classifyStepActionKind(stepCase, toolName),
      actionKind = hit.steps?.length > 1 ? mergeStepsActionKind(hit.steps, sk) : sk,
      actionGroup = groupFromActionKind(actionKind),
      subagentCascadeId = String(s.step?.value?.cascadeId || s.step?.value?.subagentCascadeId || s.metadata?.subagentCascadeId || '').trim();
    return {
      statusCode,
      isActive,
      isWaiting,
      isDone,
      isError,
      groupIsRunning: hit.groupIsRunning,
      stepCase,
      toolName,
      actionKind,
      group: actionGroup,
      actionGroup,
      isSubagent,
      subagentCascadeId
    };
  }
  const TL_IN = Ts('tool-group-collapsible', 'subagent-group-collapsible', 'ephemeral-tool-status', 'view-file-step', 'run-command-step', 'mcp-tool-step', 'browser-subagent-row', 'browser-subagent-step', 'computer-subagent-row', 'running-row', 'background-task-row', 'tool-call-row'),
    NON_ACT_CASE = new Set(['userInput', 'plannerResponse', 'thought', 'thinking', 'taskBoundary', 'stepPlan', 'todoList', 'notifyUser', 'ephemeralMessage', 'checkpoint', 'conversationHistory', 'errorMessage']),
    SKIP_STEP_S = Ts('user-message', 'user-input-step', 'planner-response-text', 'agent-media-slot', 'agent-inline-card-slot', 'thinking-collapsible-trigger', 'worked-for-collapsible', 'step-plan', 'step-plan-card', 'changed-files-card', 'interaction-takeover-card', 'inline-permission-card', 'computer-permissions-card'),
    TERM_SUB_S = Ts('agent-status-done', 'agent-status-killed', 'agent-status-canceled'),
    SW_SKIP_S = `[data-ag-br-swarm-glyph="1"],${Ts('subagent-node', 'subagent-row', 'subagent-call-row')}`,
    OW_EXCL_S = `[data-ag-prism-theme-pack-owned="1"],${Ts('overview-panel', 'step-plan', 'step-plan-card')},pre,code`,
    PROSE_EXCL_S = Ts('user-message', 'user-input-step', 'planner-response-text', 'agent-media-slot', 'agent-inline-card-slot', 'changed-files-card', 'cascade-system-message-toolbar');
  const hasShimmer = el => !!(el && (el.classList?.contains?.('animate-shimmer-text') || qs(el, '.animate-shimmer-text')));
  function l0RowOf(box) {
    if (!box) return null;
    if (box.classList?.contains?.('flex-col')) {
      const f = box.firstElementChild;
      if (f && (f.tagName === 'DIV' || f.tagName === 'BUTTON') && !f.classList?.contains?.('flex-col') && (f.tagName === 'BUTTON' || f.classList?.contains?.('items-center') || f.classList?.contains?.('min-h-8') || ga(f, 'role') === 'button')) return f;
    }
    return box;
  }
  function findL0Hdr(st) {
    const c1 = st?.firstElementChild,
      c2 = c1?.firstElementChild,
      box = c1?.classList?.contains?.('flex-col') ? c1 : c2?.classList?.contains?.('flex-col') ? c2 : null;
    if (!box) return null;
    const h = l0RowOf(box);
    return h && h !== box ? h : null;
  }
  function actionKindOf(r, fb) {
    if (fb?.actionKind) return fb.actionKind;
    const tid = String(ga(r, 'data-testid') || ga(r?.parentElement, 'data-testid') || '').toLowerCase();
    if (tid === 'view-file-step') return 'read';
    if (tid === 'run-command-step' || tid === 'background-task-row' || tid === 'running-row') return 'exec';
    if (tid === 'browser-subagent-row' || tid === 'browser-subagent-step' || tid === 'computer-subagent-row') return 'browser';
    if (tid === 'mcp-tool-step' || tid === 'subagent-group-collapsible' || tid.includes('subagent') || r?.classList?.contains?.('group/agent-ref') || qs(r, TERM_SUB_S)) return 'agent';
    const at = ga(r, 'data-tool-name') || ga(r, 'data-tool-kind') || '';
    if (at) return classifyStepActionKind('', at);
    if (tid === 'tool-group-collapsible') {
      const ks = qa(r?.nextElementSibling, '[data-step-action],[data-tool-kind]');
      let b = '',
        br = 0;
      for (let i = 0; i < ks.length; i++) {
        const k = ga(ks[i], 'data-step-action') || ga(ks[i], 'data-tool-kind') || '',
          rk = KIND_RANK[k] || 0;
        if (rk > br) {
          br = rk;
          b = k;
        }
      }
      if (b) return b;
    }
    return 'read';
  }
  const actionGroupOf = (r, fb) => fb?.actionGroup || groupFromActionKind(actionKindOf(r, fb));
  function stepStateOf(r, fb, hasSpinFn) {
    if (!r) return 'done';
    if (qs(r, T('agent-status-error'))) return 'error';
    if (qs(r, TERM_SUB_S)) return 'done';
    if (fb) {
      if (fb.isError) return 'error';
      if (fb.isWaiting) return 'waiting';
      if (fb.statusCode > 0 || fb.isActive || fb.isDone) return fb.isActive ? 'active' : 'done';
    }
    const ds = String(ga(r, 'data-status') || '').trim();
    if (ERR_ST_RE.test(ds)) return 'error';
    if (/^waiting$/i.test(ds) || qs(r, T('attention-dot'))) return 'waiting';
    const busy = ga(r, 'aria-busy') === 'true' || ga(r, 'data-running') === 'true';
    return hasShimmer(r) || qs(r, '.image-gen-title-running') || isF(hasSpinFn) && hasSpinFn(r) || busy || ga(r, 'data-testid') === 'ephemeral-tool-status' ? 'active' : 'done';
  }
  function collectActionRows(scopes) {
    const out = [],
      seen = new Set(),
      add = raw => {
        const r = l0RowOf(raw);
        if (!r || seen.has(r) || r.closest?.(OW_EXCL_S) || r.matches?.(`${Ts('worked-for-collapsible', 'thinking-collapsible-trigger', 'step-plan-item')},${SW_SKIP_S}`) || qs(r, '.ag-br-swarm-glyph-slot') || mods.swarmGlyphs?.isSubagentLaunchRow?.(r) || r.closest?.(PROSE_EXCL_S)) return;
        seen.add(r);
        out.push(r);
      };
    for (let s = 0; s < (scopes?.length || 0); s++) {
      const sc = scopes[s];
      if (!sc?.querySelectorAll) continue;
      for (const x of qa(sc, TL_IN)) add(x);
      for (const st of qa(sc, '[data-step-index]')) {
        if (!st || st.closest?.(`[data-ag-prism-theme-pack-owned="1"],${T('overview-panel')}`) || st.matches?.(SKIP_STEP_S) || qs(st, SKIP_STEP_S) || qs(st, TL_IN)) continue;
        const hdr = findL0Hdr(st);
        if (!hdr) continue;
        const fb = readStepFiber(st) || readStepFiber(hdr);
        if (fb && NON_ACT_CASE.has(fb.stepCase)) continue;
        if (fb || hdr.classList?.contains?.('min-h-8') || hdr.tagName === 'BUTTON' || hasShimmer(hdr)) add(hdr);
      }
    }
    return out;
  }
  function readModelMap(doc) {
    const mp = new Map(),
      ls = safe(() => getCachedStore(doc)?.getState?.()?.userStatus?.cascadeModelConfigData?.clientModelConfigs);
    if (isA(ls)) for (const c of ls) {
      const ch = c?.modelOrAlias?.choice;
      if (ch?.case === 'model' && ch.value > 0 && c.label) mp.set(ch.value, {
        l: String(c.label).trim(),
        id: String(c.modelId || '')
      });
    }
    return mp;
  }
  function fiberStepsOf(el) {
    for (let f = fFb(el), d = 0; f && d < 10; d++, f = f.return) {
      const s = f.memoizedProps?.steps || f.alternate?.memoizedProps?.steps;
      if (isA(s) && s.length) return s;
    }
    return null;
  }
  function turnGmOf(sb, rp) {
    const ss = fiberStepsOf(sb) || fiberStepsOf(rp);
    if (!ss) return 0;
    let fb = 0;
    for (let i = ss.length - 1; i >= 0; i--) {
      const st = ss[i],
        m = st?.metadata,
        g = m?.generatorModel > 0 ? +m.generatorModel : m?.modelUsage?.model > 0 ? +m.modelUsage.model : 0;
      if (!g) continue;
      if (st?.step?.case === 'plannerResponse') return g;
      if (!fb) fb = g;
    }
    return fb;
  }
  mods.resolveCascadeStatus = resolveCascadeStatus;
  mods.readStepFiber = readStepFiber;
  mods.sculptSpecs = SCULPT_SPECS;
  mods.todoShapes = TODO_SHAPES;
  mods.userProfile = {
    getProfile,
    getCachedStore,
    getSwarmLiveStats,
    isBgOnlySummary,
    resolveCascadeStatus,
    setViewPass,
    readStepFiber,
    classifyStepActionKind,
    groupFromActionKind,
    classifyStepActionGroup,
    hasShimmer,
    actionKindOf,
    actionGroupOf,
    stepStateOf,
    collectActionRows,
    readModelMap,
    turnGmOf,
    classifyInteractionCase,
    normRunStatus,
    normStepStatus,
    normTermReason,
    isWaitLabel,
    waitLabelKind,
    resetConvStateCache
  };
})(typeof window !== 'undefined' ? window : globalThis);
