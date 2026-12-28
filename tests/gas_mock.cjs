'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
function createRuntime(sourceRoot) {
  const state = { now: Date.parse('2026-12-26T04:00:00Z'), values: {}, cache: new Map(), sheets: new Map(), lock: false, locks: 0, releases: 0, flushes: 0, fault: null };
  class Clock extends Date { constructor(...a) { super(...(a.length ? a : [state.now])); } static now() { return state.now; } }
  function clone(value) { return structuredClone(value); }
  class Range {
    constructor(sheet, row, col, height = 1, width = 1) { Object.assign(this, {sheet, row, col, height, width}); }
    getValues() { return Array.from({length:this.height}, (_,r)=>Array.from({length:this.width},(_,c)=>{const row=this.sheet.rows[this.row+r-1]||[];return row[this.col+c-1]===undefined?'':clone(row[this.col+c-1]);})); }
    getDisplayValues() { return this.getValues().map(r=>r.map(String)); }
    getValue() { return this.getValues()[0][0]; }
    setValue(value) { return this.setValues([[value]]); }
    setValues(values) {
      if(values.length!==this.height || values.some(r=>r.length!==this.width)) throw new Error('Range size mismatch');
      const info={sheet:this.sheet.name,row:this.row,col:this.col,values,phase:'before'};
      if(state.fault) state.fault(info);
      for(let r=0;r<this.height;r++) { const row=this.sheet.rows[this.row+r-1] ||= []; for(let c=0;c<this.width;c++) {let x=values[r][c]; if(typeof x==='string'&&x.startsWith("'")) x=x.slice(1); row[this.col+c-1]=clone(x); } }
      if(state.fault) state.fault({...info,phase:'after'});
      return this;
    }
    clearContent() { return this.setValues(Array.from({length:this.height},()=>Array(this.width).fill(''))); }
    clearContents() { return this.clearContent(); }
    getSheet() { return this.sheet; }
    getRow() { return this.row; }
    getColumn() { return this.col; }
    getNumRows() { return this.height; }
    getNumColumns() { return this.width; }
  }
  for(const name of ['setFontColor','setNumberFormat','insertCheckboxes','setBackground','setFontWeight','setWrap','setNote','setNotes','setDataValidation','setHorizontalAlignment','setVerticalAlignment','setFontSize','setBorder','setValues']) if(!Range.prototype[name]) Range.prototype[name]=function(){return this;};
  class Sheet {
    constructor(name, rows, parent) { this.name=name;this.rows=clone(rows);this.parent=parent; }
    getName(){return this.name;}
    getParent(){return this.parent;}
    getSheetId(){return this.parent.names.indexOf(this.name)+1;}
    getLastRow(){let n=this.rows.length;while(n&&this.rows[n-1].every(x=>x===''||x==null))n--;return n;}
    getLastColumn(){return Math.max(1,...this.rows.map(r=>r.length));}
    getRange(r,c,h,w){return new Range(this,r,c,h,w);}
    getDataRange(){return this.getRange(1,1,Math.max(1,this.getLastRow()),this.getLastColumn());}
    appendRow(row){return this.getRange(this.getLastRow()+1,1,1,row.length).setValues([row]);}
    clearContents(){this.rows=[];return this;}
    getMaxRows(){return Math.max(1000,this.rows.length);}
    getMaxColumns(){return Math.max(26,this.getLastColumn());}
    insertRowsAfter(){return this;}
    insertColumnsAfter(){return this;}
    deleteRows(start,n){this.rows.splice(start-1,n);return this;}
    insertRowsBefore(start,n){this.rows.splice(start-1,0,...Array.from({length:n},()=>[]));return this;}
  }
  for(const name of ['setFrozenRows','setFrozenColumns','setColumnWidth','setColumnWidths','autoResizeColumns','setTabColor','hideColumns','hideSheet','showSheet']) Sheet.prototype[name]=function(){return this;};
  class Spreadsheet {
    constructor(id){this.id=id;this.tabs=new Map();this.names=[];state.sheets.set(id,this);}
    getId(){return this.id;}
    getUrl(){return 'https://docs.google.com/spreadsheets/d/'+this.id+'/edit';}
    getSheetByName(n){return this.tabs.get(n)||null;}
    add(n,rows){this.names.push(n);const sh=new Sheet(n,rows,this);this.tabs.set(n,sh);return sh;}
    getSheets(){return [...this.tabs.values()];}
    insertSheet(n){return this.add(n,[]);}
  }
  const master=new Spreadsheet('MASTER_'+ 'M'.repeat(30));
  master.add('Fleet_Registry',[['GRADE','SHEET_ID','SHEET_URL','SEASON','STATUS','ARCHIVE','LAST','DASH','META']]);
  master.add('Global_Rules',[['ID','GROUP','NAME','TYPE','VALUE','UNIT','DEFAULT']]);
  master.add('Global_Content',[['ID','TYPE','GROUP','TITLE','BODY','STATUS']]);
  master.add('Release_Log',[Array(7).fill('')]);
  const cache={
    get(k){const x=state.cache.get(k);if(!x||x.exp<=state.now){state.cache.delete(k);return null;}return x.value;},
    put(k,v,ttl=600){if(String(v).length>100000)throw new Error('Cache oversized');state.cache.set(k,{value:String(v),exp:state.now+ttl*1000});},
    remove(k){state.cache.delete(k);},removeAll(keys){keys.forEach(k=>this.remove(k));},getAll(keys){const o={};keys.forEach(k=>{const v=this.get(k);if(v!==null)o[k]=v;});return o;},putAll(o,ttl){Object.entries(o).forEach(([k,v])=>this.put(k,v,ttl));}
  };
  const props={getProperty:k=>state.values[k]??null,setProperty(k,v){state.values[k]=String(v);return this;},getProperties:()=>({...state.values}),setProperties(o){Object.entries(o).forEach(([k,v])=>this.setProperty(k,v));return this;},deleteProperty(k){delete state.values[k];},deleteAllProperties(){state.values={};}};
  const lock={tryLock(){if(state.lock)return false;state.lock=true;state.locks++;return true;},waitLock(){if(!this.tryLock())throw new Error('Lock busy');},releaseLock(){state.lock=false;state.releases++;},hasLock:()=>state.lock};
  function formatDate(d,tz,fmt){const date=new Date(d);if(!Number.isFinite(date.getTime()))return '';const parts=new Intl.DateTimeFormat('en-GB',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(date);const o=Object.fromEntries(parts.map(p=>[p.type,p.value]));return fmt.replace(/yyyy|MM|dd|HH|mm|ss/g,k=>o[{yyyy:'year',MM:'month',dd:'day',HH:'hour',mm:'minute',ss:'second'}[k]]);}
  const c={console,Date:Clock,Math,JSON,Map,Set,Buffer,URL,PropertiesService:{getScriptProperties:()=>props},CacheService:{getScriptCache:()=>cache,getUserCache:()=>cache},LockService:{getScriptLock:()=>lock},SpreadsheetApp:{getActiveSpreadsheet:()=>master,openById:id=>{if(!state.sheets.has(id))throw new Error('Unknown sheet '+id);return state.sheets.get(id);},flush(){state.flushes++;},getUi(){throw new Error('UI not mocked');}},Utilities:{DigestAlgorithm:{SHA_256:'sha256'},Charset:{UTF_8:'utf8'},computeDigest:(a,s)=>[...crypto.createHash('sha256').update(String(s)).digest()].map(b=>b>127?b-256:b),getUuid:()=>crypto.randomUUID(),formatDate,sleep(){},base64Decode:s=>[...Buffer.from(s,'base64')],base64Encode:s=>Buffer.from(s).toString('base64'),newBlob:(x,m,n)=>({getDataAsString:()=>String(x),getBytes:()=>x,getName:()=>n})},ContentService:{MimeType:{JSON:'application/json',JAVASCRIPT:'application/javascript'},createTextOutput:s=>({text:s,setMimeType(m){this.mime=m;return this;}})},MimeType:{PLAIN_TEXT:'text/plain'},DriveApp:{getFileById(){throw new Error('Drive not mocked');}},UrlFetchApp:{fetch(){throw new Error('External request prohibited in tests');}},ScriptApp:{getService:()=>({getUrl:()=>''})},Session:{getScriptTimeZone:()=> 'Asia/Ho_Chi_Minh'}};
  vm.createContext(c);
  for(const file of fs.readdirSync(path.join(sourceRoot,'backend')).filter(f=>f.endsWith('.gs')).sort()) vm.runInContext(fs.readFileSync(path.join(sourceRoot,'backend',file),'utf8'),c,{filename:file});
  function addGrade(grade){const ss=new Spreadsheet('GRADE_'+grade+'_'+'G'.repeat(30));
    const maps={Students:'STUDENTS',VocabBank:'BANK',Config_LichHoc:'CONFIG',Logs:'LOGS',Ledger:'LEDGER',Events:'EVENTS'};
    for(const [tab,map] of Object.entries(maps)){const columns=Array(Math.max(...Object.values(c.COL_MAP[map]))+1).fill('');for(const [key,index] of Object.entries(c.COL_MAP[map]))columns[index]=key;ss.add(tab,[columns]);}
    const config=ss.getSheetByName('Config_LichHoc');config.appendRow(['SEASON_ID','HK2_2026']);config.appendRow(['SEMESTER_START_UNIT',7]);config.appendRow(['MAX_UNIT',12]);config.appendRow(['VOCAB_VERSION','TEST_V1']);
    master.getSheetByName('Fleet_Registry').appendRow([grade,ss.id,ss.getUrl(),'HK2_2026','LIVE','','','','{}']);c.CoreHub.invalidateFleetCache();return ss;}
  function addStudent(ss,id,gold=0){const row=Array(16).fill('');Object.assign(row,{0:id,1:'Hoc sinh '+id,2:'legacy123',3:'Lop',5:7,6:'ACTIVE',7:gold,11:'{}',12:'{}',13:'{"errors":[],"fixed":[]}',14:'{}',15:'[]'});ss.getSheetByName('Students').appendRow(row);return ss.getSheetByName('Students').getLastRow();}
  const sandbox=addGrade('SANDBOX');addStudent(sandbox,'HS01',0);addStudent(sandbox,'HS02',0);
  sandbox.getSheetByName('VocabBank').appendRow([7,'vocab',1,'mau sac','colour','color','B1','']);sandbox.getSheetByName('VocabBank').appendRow([7,'vocab',1,'nguoi ban','friend','','B1','']);
  c.SchemaManager.readGlobalRules=()=>({ BASE_GOLD_CORRECT:200,FC_MIN_SEC_PER_CARD:2.5,FLASHCARD_REWARD:1000,PENALTY_SPAM_SPEED:1.5,MAX_DAILY_FARM:1000,EARLY_BIRD_GOLD:0,SP_HOA1_COST:2000,SP_HOA1_JOIN:1000,SP_HOA1_PRIZE:4000,PVP_MASTER_ON:1,SP_HOA1_ON:1 });
  return { c,state,props,cache,master,sandbox,addGrade,addStudent,vm,Range,Sheet,Spreadsheet };
}
module.exports={createRuntime};
