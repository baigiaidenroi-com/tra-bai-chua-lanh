'use strict';
// In-memory Drive only; no credentials or network calls.
function attachDrive(runtime) {
  const files=new Map(),folders=new Map();let seq=0;const stats={sharing:0};
  function iterator(items){let i=0;return {hasNext:()=>i<items.length,next:()=>items[i++]};}
  class File {
    constructor(name,text,parent){this.id='FILE_'+String(++seq).padStart(30,'0');this.name=name;this.text=text;this.parent=parent;files.set(this.id,this);}
    getId(){return this.id;} getName(){return this.name;} getSize(){return Buffer.byteLength(this.text);}
    getUrl(){return 'https://drive.google.com/file/d/'+this.id+'/view';}
    getBlob(){return {getDataAsString:()=>this.text,getBytes:()=>[...Buffer.from(this.text)]};}
    getParents(){return iterator([this.parent]);} getDateCreated(){return new Date(runtime.state.now);}
    setSharing(){stats.sharing++;return this;} setTrashed(){this.trashed=true;return this;}
    moveTo(parent){this.parent=parent;return this;}
  }
  class Folder {
    constructor(name,parent){this.name=name;this.parent=parent;this.id='DIR_'+String(++seq).padStart(30,'0');folders.set(this.id,this);}
    getId(){return this.id;} getName(){return this.name;} getUrl(){return 'https://drive.google.com/drive/folders/'+this.id;}
    createFolder(name){return new Folder(name,this);}
    getFoldersByName(name){return iterator([...folders.values()].filter(x=>x.parent===this&&x.name===name));}
    getFilesByName(name){return iterator([...files.values()].filter(x=>x.parent===this&&x.name===name&&!x.trashed));}
    getFiles(){return iterator([...files.values()].filter(x=>x.parent===this&&!x.trashed));}
    createFile(name,text){if(typeof name==='object'){text=name.getDataAsString();name=name.getName();}return new File(name,String(text),this);}
  }
  runtime.c.DriveApp={getFileById(id){const f=files.get(id);if(!f)throw Error('Missing Drive file');return f;},getFolderById:id=>folders.get(id),getFoldersByName:name=>iterator([...folders.values()].filter(x=>x.name===name)),createFolder:name=>new Folder(name,null),Access:{ANYONE_WITH_LINK:'PUBLIC'},Permission:{VIEW:'VIEW'}};
  return {files,folders,stats,createFolder:name=>new Folder(name,null)};
}
module.exports={attachDrive};
