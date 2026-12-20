const base='https://api.github.com/repos/Tylerpro09/'
const get=async path=>{
  const res=await fetch(base+path,{headers:{'User-Agent':'Aero-web-sync'}})
  if(!res.ok) throw Error('GitHub '+res.status)
  return res.json()
}
async function pages(path){
  const result=[]
  for(let i=1;i<=20;i++){
    const entries=await get(path+'?per_page=100&page='+i)
    result.push(...entries)
    if(entries.length<100)return result
  }
  throw Error('Pagination limit')
}
const [versions,repo,contributors,latest]=await Promise.all([pages('Aero-Updates/releases'),get('aero-code'),pages('aero-code/contributors'),get('Aero-Updates/releases/latest')])
if(!versions.some(v=>v.id===latest.id))throw Error('Incomplete release data')
const rows=versions.filter(r=>!r.draft).map(({tag_name,published_at,body,prerelease,assets})=>({tag_name,published_at,body,prerelease,assets:assets.map(({name,size,browser_download_url,digest,download_count})=>({name,size,browser_download_url,digest,download_count}))}))
const {writeFileSync}=await import('node:fs')
writeFileSync('data/releases.json',JSON.stringify(rows))
writeFileSync('data/statistics.json',JSON.stringify({stars:repo.stargazers_count,contributors:contributors.length}))
