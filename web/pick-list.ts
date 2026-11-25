export function savePickList(title:string,groups:readonly {label:string;entries:string[]}[]){
  const lines=[title]
  for(const {label,entries} of groups)if(entries.length)lines.push('',label,...entries.map(s=>'· '+s))
  if(lines.length===1)return
  const file=new Blob(['\ufeff',lines.join('\r\n')+'\r\n'],{type:'text/plain;charset=utf-8'})
  downloadFile(title+'.txt',file)
}
export function downloadFile(name:string,file:Blob){
  const url=URL.createObjectURL(file),link=document.createElement('a')
  link.href=url
  link.download=name
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(()=>URL.revokeObjectURL(url),1500)
}
